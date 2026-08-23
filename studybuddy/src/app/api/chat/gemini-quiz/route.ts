// app/api/chat/gemini-quiz/route.ts
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { GoogleAuth } from "google-auth-library";

async function getVertexAccessToken(): Promise<string> {
  const auth = new GoogleAuth({
    credentials: {
      client_email: process.env.GCP_CLIENT_EMAIL,
      private_key: process.env.GCP_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    },
    scopes: ["https://www.googleapis.com/auth/cloud-platform"],
  });
  const client = await auth.getClient();
  const tokenResponse = await client.getAccessToken();
  if (!tokenResponse.token) throw new Error("Failed to get Vertex AI access token");
  return tokenResponse.token;
}
import { GoogleAuth } from "google-auth-library";

async function getVertexAccessToken(): Promise<string> {
  const auth = new GoogleAuth({
    credentials: {
      client_email: process.env.GCP_CLIENT_EMAIL,
      private_key: process.env.GCP_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    },
    scopes: ["https://www.googleapis.com/auth/cloud-platform"],
  });
  const client = await auth.getClient();
  const tokenResponse = await client.getAccessToken();
  if (!tokenResponse.token) throw new Error("Failed to get Vertex AI access token");
  return tokenResponse.token;
}

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const { action, educationLevel, topic, question, userAnswer, materialId, mode } = await req.json();
    const apiKey = process.env.GEMINI_API_KEY;
    const apiKeyTunedModel = process.env.GEMINI_TUNED_MODEL_API_KEY;
    const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
    const tunedModel = process.env.GEMINI_TUNED_MODEL || model;
    const apiKeyTunedModel = process.env.GEMINI_TUNED_MODEL_API_KEY;
    const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
    const tunedModel = process.env.GEMINI_TUNED_MODEL || model;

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
          materialContext = `\n--- INTEGRATION STUDY MATERIAL (RAG) ---\nTitle: ${mat.title}\nContent:\n${mat.content}\n-----------------------------------\n`;
        }
      } catch (dbErr) {
        console.error("Failed to fetch material context for quiz:", dbErr);
      }
    }

    let prompt = "";

    if (action === "generate") {
      if (mode === "mcq") {
        prompt = `Generate exactly 1 gamified multiple-choice question (MCQ) in English for a student targeting the ${educationLevel || "IGCSE"} level on the topic/material "${topic || "General Study"}".
Rules:
1. Provide exactly 4 options: A, B, C, D.
2. The question must be written in English.
3. Return the response strictly as a JSON object with this exact structure:
{
  "question": "The question text",
  "options": [
    "A) Option text...",
    "B) Option text...",
    "C) Option text...",
    "D) Option text..."
  ],
  "answerKey": "A", // Must be A, B, C, or D
  "explanation": "Bilingual explanation (English and Indonesian) of why this is correct."
}`;

        if (materialContext) {
          prompt += `\n\nCRITICAL CONTEXT REQUIREMENT: You MUST base the question ONLY on the facts present in the following study material context:\n${materialContext}`;
        }

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: prompt }] }],
              systemInstruction: {
                parts: [{ text: "You are a fun, gamified international quiz creator like Quizizz, providing bilingual SAT & Cambridge practice." }]
              },
              generationConfig: {
                responseMimeType: "application/json"
              }
            }),
          }
        );

        const data = await response.json();
        const rawJson = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
        try {
          const parsed = JSON.parse(rawJson);
          return NextResponse.json(parsed);
        } catch (err) {
          console.error("Failed to parse generated MCQ JSON:", rawJson, err);
          return NextResponse.json({
            question: "Which of the following is Newton's Second Law formula?",
            options: [
              "A) F = ma",
              "B) E = mc^2",
              "C) v = u + at",
              "D) PV = nRT"
            ],
            answerKey: "A",
            explanation: "Newton's Second Law is represented by F = ma (Gaya sama dengan massa dikali percepatan)."
          });
        }
      } else {
        prompt = `Generate exactly 1 interactive and conceptual oral quiz question in English for a student targeting the ${educationLevel || "IGCSE"} level on the topic/material "${topic || "General Study"}".
Rules:
1. The question must be written in English. It should be challenging but appropriate for a student studying ${educationLevel || "IGCSE"}.
2. Keep the question short (max 2 sentences) so it is easy to listen to and answer verbally.
3. Output ONLY the raw question text. Do not include quotes, greetings, or explanations.`;

        if (materialContext) {
          prompt += `\n\nCRITICAL CONTEXT REQUIREMENT: You MUST base the question ONLY on the facts present in the following study material context:\n${materialContext}`;
        }

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: prompt }] }],
              systemInstruction: {
                parts: [{ text: "You are a friendly, bilingual international school quiz creator for Cambridge/IB and SAT Prep." }]
              }
            }),
          }
        );

        const data = await response.json();
        const generatedQuestion = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "What is the formula to calculate the acceleration of an object given force and mass?";

        return NextResponse.json({ question: generatedQuestion });
      }

    } else if (action === "evaluate") {
      prompt = `Evaluate the student's spoken answer to the following quiz question.
Student target level: ${educationLevel || "IGCSE"}
Quiz Question: "${question}"
Student's Spoken Answer: "${userAnswer}"

Guidelines:
1. Be tolerant of minor Speech-to-Text typos (e.g. homophones or minor grammar errors caused by transcribing audio). Focus on conceptual correctness.
2. The student may answer in English, Indonesian, or a mix of both (bilingually). Assess if their conceptual understanding is correct.
`;

      if (materialContext) {
        prompt += `\nMatch the student's answer with facts from this study reference:\n${materialContext}\n`;
      }

      prompt += `\nReturn the evaluation strictly in JSON format as follows (no markdown blocks, just raw JSON):
{
  "isCorrect": true or false,
  "score": score from 0 to 100,
  "feedback": "Friendly feedback explaining the correct concept. The feedback must be in a bilingual format: use English for the formal concept definitions but explain or clarify in both English and Indonesian so the student can easily understand."
}`;

      const isVertexModel = tunedModel.startsWith("projects/");
      const isTunedModel = tunedModel.startsWith("tunedModels/");

      let evaluateUrl: string;
      const evaluateHeaders: Record<string, string> = { "Content-Type": "application/json" };

      if (isVertexModel) {
        const location = process.env.GCP_LOCATION || "us-central1";
        evaluateUrl = `https://${location}-aiplatform.googleapis.com/v1/${tunedModel}:generateContent`;
        const accessToken = await getVertexAccessToken();
        evaluateHeaders["Authorization"] = `Bearer ${accessToken}`;
      } else if (isTunedModel) {
        evaluateUrl = `https://generativelanguage.googleapis.com/v1beta/${tunedModel}:generateContent?key=${apiKeyTunedModel || apiKey}`;
      } else {
        evaluateUrl = `https://generativelanguage.googleapis.com/v1beta/models/${tunedModel}:generateContent?key=${apiKeyTunedModel || apiKey}`;
      }

      const response = await fetch(evaluateUrl, {
          method: "POST",
          headers: evaluateHeaders,
          headers: evaluateHeaders,
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json"
            }
          }),
        }
      );

      const responseText = await response.text();
      console.log("Gemini evaluate raw response:", response.status, responseText.slice(0, 500));
      if (!responseText || !response.ok) throw new Error(`Vertex AI error. Status: ${response.status}. Body: ${responseText.slice(0, 200)}`);
      
      const data = JSON.parse(responseText);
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
    console.error("Error in Gemini Quiz API:", JSON.stringify(error, Object.getOwnPropertyNames(error)));
    console.error("Error in Gemini Quiz API:", JSON.stringify(error, Object.getOwnPropertyNames(error)));
    return NextResponse.json(
      { error: "Terjadi kesalahan server saat memproses kuis." },
      { status: 500 }
    );
  }
}
