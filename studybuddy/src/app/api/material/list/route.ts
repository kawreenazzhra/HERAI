// app/api/material/list/route.ts
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cookies } from "next/headers";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const userIdCookie = cookieStore.get("session_userId");
    const userId = userIdCookie ? parseInt(userIdCookie.value) : null;

    let result;
    if (userId) {
      // Ambil materi global dan materi khusus milik user tersebut
      result = await db.query(
        "SELECT id, title, content, created_at FROM material WHERE user_id IS NULL OR user_id = $1 ORDER BY id DESC",
        [userId]
      );
    } else {
      // Jika belum login, hanya tampilkan materi global bawaan
      result = await db.query(
        "SELECT id, title, content, created_at FROM material WHERE user_id IS NULL ORDER BY id DESC"
      );
    }

    const materials = result.rows.map((m: any) => ({
      id: parseInt(m.id),
      title: m.title,
      content: m.content,
      created_at: m.created_at
    }));

    return NextResponse.json({
      success: true,
      materials
    });
  } catch (error) {
    console.error("Error in listing materials:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar materi" },
      { status: 500 }
    );
  }
}
