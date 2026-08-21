// app/api/auth/preferences/route.ts
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cookies } from "next/headers";

export async function POST(req: Request) {
  try {
    const cookieStore = await cookies();
    const userIdCookie = cookieStore.get("session_userId");

    if (!userIdCookie || !userIdCookie.value) {
      return NextResponse.json(
        { error: "Akses ditolak. Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const userId = parseInt(userIdCookie.value);
    const { 
      textSize, 
      highContrast, 
      reducedMotion, 
      audioLearning, 
      autoRead, 
      speechRate, 
      learningStyle,
      educationLevel 
    } = await req.json();

    // Mulai transaksi database
    await db.query("BEGIN");

    // 1. Update user_preferences
    await db.query(
      `UPDATE user_preferences 
       SET text_size = COALESCE($1, text_size), 
           high_contrast = COALESCE($2, high_contrast), 
           reduced_motion = COALESCE($3, reduced_motion), 
           audio_learning = COALESCE($4, audio_learning), 
           auto_read = COALESCE($5, auto_read), 
           speech_rate = COALESCE($6, speech_rate), 
           learning_style = COALESCE($7, learning_style) 
       WHERE user_id = $8`,
      [
        textSize, 
        highContrast, 
        reducedMotion, 
        audioLearning, 
        autoRead, 
        speechRate, 
        learningStyle, 
        userId
      ]
    );

    // 2. Update education_level di users jika dikirim
    if (educationLevel) {
      await db.query(
        "UPDATE users SET education_level = $1 WHERE id = $2",
        [educationLevel, userId]
      );
    }

    await db.query("COMMIT");

    return NextResponse.json({
      success: true,
      message: "Preferensi belajar berhasil diperbarui"
    });
  } catch (error) {
    try {
      await db.query("ROLLBACK");
    } catch (_) {}
    
    console.error("Preferences save error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan preferensi" },
      { status: 500 }
    );
  }
}
