// app/api/chat/gemini/route.ts
import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const { message, chatId, materialId, lang } = await req.json();
    const isEnglish = lang === 'en';

    if (!chatId) {
      return NextResponse.json({ error: "chatId diperlukan" }, { status: 400 });
    }

    // 1. Simpan pesan user ke database (PostgreSQL)
    await db.query(
      "INSERT INTO message (chat_id, role, content) VALUES ($1, $2, $3)",
      [chatId, "user", message]
    );

    // 2. Deteksi Tingkat Pendidikan dari prefix pesan
    const eduMatch = message.match(/\[Halo, aku di tingkat: (IGCSE|A-Levels|IB Diploma|SAT Prep)\]/);
    const educationLevel = eduMatch ? eduMatch[1] : "IGCSE";

    // Bersihkan pesan dari prefix untuk pencarian RAG
    const cleanUserMessage = message.replace(/\[Halo, aku di tingkat: (IGCSE|A-Levels|IB Diploma|SAT Prep)\]\n?/, '');

    // 3. Muat materi pilihan khusus (STRICT CONTEXT) atau jalankan RAG Ringan
    let selectedMaterialContext = "";
    let selectedMaterialTitle = "";
    let matchingMaterials: any[] = [];

    if (materialId) {
      try {
        const selectedMaterialRes = await db.query(
          "SELECT title, content FROM material WHERE id = $1",
          [materialId]
        );
        if (selectedMaterialRes.rows.length > 0) {
          const mat = selectedMaterialRes.rows[0];
          selectedMaterialTitle = mat.title;
          selectedMaterialContext = `\n--- STUDY MATERIAL REFERENCE (STRICT RAG) ---\nTitle: ${mat.title}\nMaterial Content:\n${mat.content}\n-------------------------------------------\n`;
        }
      } catch (dbErr) {
        console.error("Failed to fetch selected material:", dbErr);
      }
    } else {
      // Jalankan RAG Ringan biasa jika tidak ada materi kustom terpilih
      try {
        const materialRes = await db.query("SELECT title, content FROM material");
        const cleanMsgLower = cleanUserMessage.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g,"");
        const userWords = cleanMsgLower.split(/\s+/).filter((w: string) => w.length > 3);

        matchingMaterials = materialRes.rows.filter((m: any) => {
          const titleLower = m.title.toLowerCase();
          return userWords.some((word: string) => titleLower.includes(word));
        });
      } catch (dbErr) {
        console.error("RAG database query failed, proceeding without local context:", dbErr);
      }
    }

    // 4. Susun System Prompt berdasarkan Tingkat Pendidikan & RAG
    let systemPrompt = `You are StudyBot, an interactive AI tutor helping students prepare for international examinations (Cambridge IGCSE/A-Levels, IB Diploma, and SAT Prep).
Current student target level: ${educationLevel}. 
System Language Preference: ${isEnglish ? "ENGLISH" : "INDONESIAN"}.

CRITICAL LANGUAGE RULE: 
You MUST respond entirely in ${isEnglish ? "English" : "Indonesian"}, because the user's system interface is currently set to this language. Even if the user asks a question in ${isEnglish ? "Indonesian" : "English"}, you must translate your explanation and reply back in ${isEnglish ? "English" : "Indonesian"}.
${!isEnglish ? "You may keep specific academic terms in English, but the explanation and sentences must be in Indonesian." : ""}

EDUCATION LEVEL SPECIFIC INSTRUCTIONS:`;

    if (educationLevel === "IGCSE") {
      systemPrompt += `
- Target: High school students (approx. 14-16 years old) taking Cambridge IGCSE / O-Levels.
- Explanation style: Use friendly, clear, and encouraging bilingual explanations. Use simplified analogies.
- Break down scientific and mathematical concepts into step-by-step building blocks.
- Highlight key academic terms in English and provide the Indonesian translation.`;
    } else if (educationLevel === "A-Levels") {
      systemPrompt += `
- Target: Pre-university students (approx. 16-18 years old) taking Cambridge AS & A-Levels.
- Explanation style: Academic, detailed, and highly structured.
- Focus on showing full derivations, proofs, structured calculations, and step-by-step problem-solving.
- Direct explanations toward A-Level marking schemes and typical exam questions.`;
    } else if (educationLevel === "IB Diploma") {
      systemPrompt += `
- Target: International Baccalaureate (IB) Diploma students.
- Explanation style: Deep, conceptual, and critical. Encourage connections across topics.
- Prompt critical thinking questions rather than just giving direct answers.
- Where relevant, relate the discussion to Theory of Knowledge (TOK) and conceptual understandings.`;
    } else if (educationLevel === "SAT Prep") {
      systemPrompt += `
- Target: College-bound students preparing for the SAT (Digital SAT).
- Explanation style: Highly strategic, analytical, and drill-oriented.
- Focus on teaching specific test-taking strategies (e.g., process of elimination, scanning reading passages, active reading).
- For Math: Always explain the quick algebraic shortcuts (e.g., sum of roots = -b/a, plugging in values, checking boundaries) alongside the standard formula.
- Give short practice drills or SAT-style vocabulary context questions to practice.`;
    }

    // Suntikkan Konteks RAG Dinamis
    if (selectedMaterialContext) {
      systemPrompt += `\n\n${selectedMaterialContext}
STRICT MATERIAL DRILL INSTRUCTIONS:
The student is practicing the specific material titled "${selectedMaterialTitle}". You MUST answer, explain, and generate questions ONLY using facts from the STUDY MATERIAL REFERENCE above. Do not use outside knowledge that contradicts or goes beyond the scope of this material. If the student asks anything outside this topic, politely guide them back to practicing "${selectedMaterialTitle}".`;
    } else if (matchingMaterials.length > 0) {
      systemPrompt += `\n\nSUPPORTING BILINGUAL MATERIALS:
Use the verified resources below to guide your explanation:
`;
      matchingMaterials.forEach((m) => {
        systemPrompt += `--- \nTitle: ${m.title}\nContent: ${m.content}\n`;
      });
      systemPrompt += `\nIntegrate this information into your bilingual explanation. Keep explanations aligned with the student's study target level.`;
    }

    // 5. Ambil seluruh riwayat percakapan berdasarkan chatId
    const historyRes = await db.query(
      "SELECT role, content FROM message WHERE chat_id = $1 ORDER BY id ASC",
      [chatId]
    );

    // 6. Ubah riwayat ke format Gemini
    const contents = historyRes.rows.map((msg: any) => {
      const cleanMsg = msg.content.replace(/\[Halo, aku di tingkat: (IGCSE|A-Levels|IB Diploma|SAT Prep)\]\n?/, '');
      return {
        role: msg.role === "user" ? "user" : "model",
        parts: [{ text: cleanMsg }],
      };
    });

    // 7. Panggil API Gemini dengan systemInstruction
    const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { reply: "Konfigurasi API Key Gemini belum lengkap. Silakan tambahkan GEMINI_API_KEY ke file .env.local Anda." },
        { status: 500 }
      );
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents,
          systemInstruction: {
            parts: [{ text: systemPrompt }]
          }
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini API Error:", data);
      return NextResponse.json(
        { reply: `Gagal menghubungi AI: ${data.error?.message || "Unknown Error"}` },
        { status: response.status }
      );
    }

    const aiMessage =
      data.candidates?.[0]?.content?.parts?.[0]?.text ||
      "Maaf, saya tidak bisa menjawab sekarang.";

    // 8. Simpan response AI ke database (PostgreSQL)
    await db.query(
      "INSERT INTO message (chat_id, role, content) VALUES ($1, $2, $3)",
      [chatId, "ai", aiMessage]
    );

    return NextResponse.json({ reply: aiMessage });
  } catch (error) {
    console.error("Error in Gemini chat:", error);
    return NextResponse.json(
      { reply: "Terjadi kesalahan dalam memproses permintaan." },
      { status: 500 }
    );
  }
}
