// app/api/auth/me/route.ts
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cookies } from "next/headers";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const userIdCookie = cookieStore.get("session_userId");

    if (!userIdCookie || !userIdCookie.value) {
      return NextResponse.json({ loggedIn: false });
    }

    const userId = parseInt(userIdCookie.value);

    // Ambil data user beserta preferensi aksesibilitas
    const userRes = await db.query(
      `SELECT u.id, u.name, u.email, u.education_level, 
              p.text_size, p.high_contrast, p.reduced_motion, 
              p.audio_learning, p.auto_read, p.speech_rate, p.learning_style 
       FROM users u 
       LEFT JOIN user_preferences p ON u.id = p.user_id 
       WHERE u.id = $1`,
      [userId]
    );

    if (userRes.rows.length === 0) {
      return NextResponse.json({ loggedIn: false });
    }

    const row = userRes.rows[0];

    return NextResponse.json({
      loggedIn: true,
      user: {
        id: parseInt(row.id),
        name: row.name,
        email: row.email,
        educationLevel: row.education_level
      },
      preferences: {
        textSize: row.text_size,
        highContrast: row.high_contrast,
        reducedMotion: row.reduced_motion,
        audioLearning: row.audio_learning,
        autoRead: row.auto_read,
        speechRate: row.speech_rate,
        learningStyle: row.learning_style
      }
    });
  } catch (error) {
    console.error("Auth status error:", error);
    return NextResponse.json(
      { error: "Gagal memeriksa status login" },
      { status: 500 }
    );
  }
}
