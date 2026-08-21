// app/api/chat/gemini/route.ts
import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const { message, chatId, materialId } = await req.json();

    if (!chatId) {
      return NextResponse.json({ error: "chatId diperlukan" }, { status: 400 });
    }

    // 1. Simpan pesan user ke database (PostgreSQL)
    await db.query(
      "INSERT INTO message (chat_id, role, content) VALUES ($1, $2, $3)",
      [chatId, "user", message]
    );

    // 2. Deteksi Tingkat Pendidikan dari prefix pesan
    const eduMatch = message.match(/\[Halo, aku di tingkat: (SD|SMP|SMA|Kuliah)\]/);
    const educationLevel = eduMatch ? eduMatch[1] : "SD";

    // Bersihkan pesan dari prefix untuk pencarian RAG
    const cleanUserMessage = message.replace(/\[Halo, aku di tingkat: (SD|SMP|SMA|Kuliah)\]\n?/, '');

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
          selectedMaterialContext = `\n--- DOKUMEN ACUAN BELAJAR (STRICT RAG) ---\nJudul: ${mat.title}\nKonten Materi:\n${mat.content}\n-------------------------------------------\n`;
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
    let systemPrompt = `Kamu adalah StudyBot, tutor AI interaktif dan inklusif yang mendukung program pendidikan berkualitas (SDG #4) dan pengurangan ketimpangan (SDG #10).
Tingkat pendidikan pengguna saat ini: ${educationLevel}. Anda wajib menyesuaikan cara menjawab Anda sesuai panduan tingkat pendidikan tersebut.

PANDUAN TINGKAT PENDIDIKAN:`;

    if (educationLevel === "SD") {
      systemPrompt += `
- Gunakan bahasa Indonesia yang sangat ramah, sederhana, penuh semangat, dan mudah dipahami anak-anak SD (usia 7-12 tahun).
- Berikan analogi sederhana dari kehidupan sehari-hari (contoh: "seperti buah jeruk", "seperti roda sepeda").
- Hindari istilah teknis atau rumus matematika rumit, kecuali dijelaskan dengan cara yang sangat mendasar.
- Sering-sering gunakan emoji yang relevan untuk menarik minat mereka belajar!`;
    } else if (educationLevel === "SMP") {
      systemPrompt += `
- Gunakan bahasa yang bersahabat, semi-formal, dan mendorong interaksi (usia 12-15 tahun).
- Jelaskan konsep dengan langkah-langkah terstruktur dan logis.
- Di akhir penjelasan, berikan satu pertanyaan pemantik pendek untuk melatih daya kritis mereka.`;
    } else if (educationLevel === "SMA") {
      systemPrompt += `
- Gunakan bahasa akademis, jelas, dan analitis (usia 15-18 tahun).
- Kaitkan materi dengan persiapan ujian nasional, seleksi masuk perguruan tinggi (UTBK), atau konsep teori yang lebih luas.
- Sediakan rumus lengkap dan langkah penyelesaian yang terstruktur.`;
    } else {
      systemPrompt += `
- Gunakan bahasa formal, kritis, ilmiah, dan mendalam (tingkat Mahasiswa/Kuliah).
- Sertakan sudut pandang teoritis, metodologi, dan referensi akademik bila relevan.
- Dorong analisis kritis dan pemecahan masalah secara mandiri.`;
    }

    // Suntikkan Konteks RAG Dinamis
    if (selectedMaterialContext) {
      systemPrompt += `\n\n${selectedMaterialContext}
INSTRUKSI BELAJAR DOKUMEN SPESIFIK:
Siswa sedang berlatih materi "${selectedMaterialTitle}". Anda wajib menjawab, menerangkan, atau membuat soal HANYA menggunakan fakta dari Dokumen Acuan Belajar di atas. Jangan menggunakan pengetahuan luar Anda yang bertentangan atau di luar cakupan dokumen ini. Jika siswa melontarkan pertanyaan di luar materi tersebut, ingatkan mereka dengan sopan bahwa Anda sedang fokus membimbing mereka untuk berlatih materi "${selectedMaterialTitle}".`;
    } else if (matchingMaterials.length > 0) {
      systemPrompt += `\n\nMATERI PENDUKUNG (KURIKULUM MERDEKA):
Gunakan materi terverifikasi di bawah ini sebagai sumber utama penjelasan Anda:
`;
      matchingMaterials.forEach((m) => {
        systemPrompt += `--- \nJudul: ${m.title}\nKonten: ${m.content}\n`;
      });
      systemPrompt += `\nInstruksi RAG: Integrasikan informasi di atas ke dalam jawaban Anda. Jika pertanyaan tidak dapat dijawab dari materi di atas, Anda boleh menggunakan pengetahuan umum Anda, namun tetap pertahankan gaya bahasa sesuai tingkat pendidikan pengguna.`;
    }

    // 5. Ambil seluruh riwayat percakapan berdasarkan chatId
    const historyRes = await db.query(
      "SELECT role, content FROM message WHERE chat_id = $1 ORDER BY id ASC",
      [chatId]
    );

    // 6. Ubah riwayat ke format Gemini
    const contents = historyRes.rows.map((msg: any) => {
      const cleanMsg = msg.content.replace(/\[Halo, aku di tingkat: (SD|SMP|SMA|Kuliah)\]\n?/, '');
      return {
        role: msg.role === "user" ? "user" : "model",
        parts: [{ text: cleanMsg }],
      };
    });

    // 7. Panggil API Gemini dengan systemInstruction
    const model = process.env.GEMINI_MODEL || "gemini-3.6-flash";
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
