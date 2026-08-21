// app/api/chat/gemini-quiz/route.ts
import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const { action, educationLevel, topic, question, userAnswer, materialId } = await req.json();
    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL || "gemini-3.6-flash";

    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY belum dikonfigurasi di server." },
        { status: 500 }
      );
    }

    // Load material context if materialId is provided
    let materialContext = "";
    if (materialId) {
      try {
        const materialResult = await db.query(
          "SELECT title, content FROM material WHERE id = $1",
          [materialId]
        );
        if (materialResult.rows.length > 0) {
          const mat = materialResult.rows[0];
          materialContext = `\n--- MATERI ACUAN INTEGRASI RAG ---\nJudul: ${mat.title}\nIsi Dokumen:\n${mat.content}\n-----------------------------------\n`;
        }
      } catch (dbErr) {
        console.error("Failed to fetch material context for quiz:", dbErr);
      }
    }

    let prompt = "";

    if (action === "generate") {
      prompt = `Buatlah 1 pertanyaan kuis interaktif dan konseptual untuk siswa tingkat pendidikan ${educationLevel || "SD"} mengenai topik "${topic || "Pelajaran Umum"}".
Aturan pertanyaan:
1. Pertanyaan harus mendidik, menantang, namun sesuai dengan kapasitas belajar anak tingkat ${educationLevel || "SD"}.
2. Buat pertanyaan pendek (maksimal 2 kalimat) agar mudah didengarkan lewat suara.
3. Jawab HANYA dengan teks pertanyaan tersebut saja. Jangan gunakan tanda petik atau kalimat pembuka/penutup tambahan.
4. Gunakan Bahasa Indonesia yang baik dan benar.`;

      if (materialContext) {
        prompt += `\n\nPERINTAH KRITIS RAG: Anda wajib membuat pertanyaan yang hanya diambil dari isi materi berikut:\n${materialContext}`;
      }

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            systemInstruction: {
              parts: [{ text: "Anda adalah pembuat soal kuis sekolah Kurikulum Merdeka yang ramah dan interaktif." }]
            }
          }),
        }
      );

      const data = await response.json();
      const generatedQuestion = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "Sebutkan organ tubuh manusia yang berfungsi untuk memompa darah?";

      return NextResponse.json({ question: generatedQuestion });

    } else if (action === "evaluate") {
      prompt = `Evaluasi jawaban lisan siswa berikut untuk pertanyaan kuis yang diberikan.
Tingkat Pendidikan Siswa: ${educationLevel || "SD"}
Pertanyaan Kuis: "${question}"
Jawaban Siswa: "${userAnswer}"

Harap lakukan evaluasi yang toleran terhadap kesalahan pengucapan/ejaan kecil (Speech-to-Text hasil ucapan lisan mungkin ada typo kecil). Menilai kelurusan konsep materi.
`;

      if (materialContext) {
        prompt += `\nCocokkan jawaban siswa dengan fakta pada materi acuan berikut:\n${materialContext}\n`;
      }

      prompt += `\nKembalikan jawaban HANYA dalam format JSON seperti ini (jangan gunakan markdown codeblock):
{
  "isCorrect": true atau false,
  "score": nilai dari 0 sampai 100,
  "feedback": "Penjelasan evaluasi dalam Bahasa Indonesia yang sangat bersahabat, memotivasi, dan menjelaskan konsep benarnya sesuai kapasitas anak tingkat ${educationLevel}."
}`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json"
            }
          }),
        }
      );

      const data = await response.json();
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
      
      try {
        const evaluation = JSON.parse(rawText.trim());
        return NextResponse.json(evaluation);
      } catch (parseErr) {
        console.error("Failed to parse Gemini JSON output:", rawText, parseErr);
        const isCorrect = rawText.toLowerCase().includes("true") || rawText.toLowerCase().includes("benar");
        return NextResponse.json({
          isCorrect,
          score: isCorrect ? 85 : 40,
          feedback: rawText || "Evaluasi gagal diproses namun konsep jawaban Anda sudah diterima."
        });
      }
    }

    return NextResponse.json({ error: "Action tidak dikenal" }, { status: 400 });
  } catch (error) {
    console.error("Error in Gemini Quiz API:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan server saat memproses kuis." },
      { status: 500 }
    );
  }
}
