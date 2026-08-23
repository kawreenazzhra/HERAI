// app/api/material/flashcards/route.ts
import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const { materialId, lang } = await req.json();
    const isEnglish = lang === "en";

    if (!materialId) {
      return NextResponse.json({ error: "materialId diperlukan" }, { status: 400 });
    }

    const materialRes = await db.query(
      "SELECT title, content FROM material WHERE id = $1",
      [materialId]
    );

    if (materialRes.rows.length === 0) {
      return NextResponse.json({ error: "Materi tidak ditemukan" }, { status: 404 });
    }

    const mat = materialRes.rows[0];
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json({ error: "GEMINI_API_KEY belum dikonfigurasi" }, { status: 500 });
    }

    const systemPrompt = `You are a strict JSON output generator. Your task is to extract key concepts, terms, vocabulary, or important dates from the provided educational material and create flashcards.
    
Output Format: You MUST return a pure JSON array containing exactly 5 to 10 objects. Do NOT include markdown code blocks like \`\`\`json. Just the raw array.
Format:
[
  { "term": "Keyword or Term", "definition": "Brief, clear explanation of the term" }
]

Language Rule: Extract and write the 'definition' strictly in ${isEnglish ? "English" : "Indonesian"}. The 'term' itself should be in its original academic language (usually English).`;

    const userPrompt = `Material Title: ${mat.title}\nMaterial Content: ${mat.content}\n\nGenerate the flashcards JSON array now.`;

    const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          systemInstruction: { parts: [{ text: systemPrompt }] }
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini API Error (Flashcards):", data);
      return NextResponse.json({ error: "Gagal menghubungi AI" }, { status: response.status });
    }

    let rawOutput = data.candidates?.[0]?.content?.parts?.[0]?.text || "[]";
    // Clean markdown if AI accidentally includes it
    rawOutput = rawOutput.replace(/```json/g, "").replace(/```/g, "").trim();

    try {
      const flashcards = JSON.parse(rawOutput);
      return NextResponse.json({ flashcards });
    } catch (parseError) {
      console.error("Failed to parse JSON flashcards:", rawOutput);
      return NextResponse.json({ error: "AI menghasilkan format yang tidak valid" }, { status: 500 });
    }

  } catch (error) {
    console.error("Error in flashcards generation:", error);
    return NextResponse.json({ error: "Terjadi kesalahan internal" }, { status: 500 });
  }
}
