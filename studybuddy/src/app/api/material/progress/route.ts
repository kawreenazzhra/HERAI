// app/api/material/progress/route.ts
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cookies } from "next/headers";

// GET: Fetch all progress records for the current logged-in user
export async function GET() {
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

    const result = await db.query(
      `SELECT material_id as "materialId", progress, score, feedback, last_studied as "lastStudied"
       FROM user_material_progress 
       WHERE user_id = $1`,
      [userId]
    );

    return NextResponse.json({
      success: true,
      progressList: result.rows
    });
  } catch (error) {
    console.error("Error in fetching material progress:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data progress" },
      { status: 500 }
    );
  }
}

// POST: Save or update progress for a specific material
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
    const { materialId, progress, score, feedback } = await req.json();

    if (!materialId) {
      return NextResponse.json(
        { error: "materialId diperlukan" },
        { status: 400 }
      );
    }

    // Insert or update on conflict
    await db.query(
      `INSERT INTO user_material_progress (user_id, material_id, progress, score, feedback, last_studied)
       VALUES ($1, $2, $3, $4, $5, NOW())
       ON CONFLICT (user_id, material_id)
       DO UPDATE SET 
         progress = COALESCE(EXCLUDED.progress, user_material_progress.progress),
         score = COALESCE(EXCLUDED.score, user_material_progress.score),
         feedback = COALESCE(EXCLUDED.feedback, user_material_progress.feedback),
         last_studied = NOW()`,
      [userId, materialId, progress, score, feedback]
    );

    return NextResponse.json({
      success: true,
      message: "Progres belajar berhasil disimpan"
    });
  } catch (error) {
    console.error("Error in saving material progress:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan progres belajar" },
      { status: 500 }
    );
  }
}
