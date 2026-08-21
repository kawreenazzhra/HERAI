// app/api/material/add/route.ts
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cookies } from "next/headers";

export async function POST(req: Request) {
  try {
    const { title, content } = await req.json();

    if (!title || !content) {
      return NextResponse.json(
        { error: "Judul (title) dan Konten (content) diperlukan" },
        { status: 400 }
      );
    }

    const cookieStore = await cookies();
    const userIdCookie = cookieStore.get("session_userId");

    if (!userIdCookie || !userIdCookie.value) {
      return NextResponse.json(
        { error: "Akses ditolak. Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const userId = parseInt(userIdCookie.value);

    // Simpan materi baru ke PostgreSQL terhubung ke user_id
    const result = await db.query(
      "INSERT INTO material (title, content, user_id) VALUES ($1, $2, $3) RETURNING id",
      [title, content, userId]
    );

    const materialId = parseInt(result.rows[0].id);

    return NextResponse.json({
      success: true,
      materialId,
      message: "Materi berhasil disimpan ke Pustaka"
    });
  } catch (error) {
    console.error("Error in adding material:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan materi ke database" },
      { status: 500 }
    );
  }
}
