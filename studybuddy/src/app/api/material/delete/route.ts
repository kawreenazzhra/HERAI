// app/api/material/delete/route.ts
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cookies } from "next/headers";

export async function POST(req: Request) {
  try {
    const { id } = await req.json();

    if (!id) {
      return NextResponse.json(
        { error: "ID materi diperlukan" },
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

    // Hapus materi hanya jika materi tersebut milik user yang bersangkutan atau materi umum (user_id IS NULL)
    const result = await db.query(
      "DELETE FROM material WHERE id = $1 AND (user_id = $2 OR user_id IS NULL)", 
      [id, userId]
    );

    return NextResponse.json({
      success: true,
      message: "Materi berhasil dihapus"
    });
  } catch (error) {
    console.error("Error in deleting material:", error);
    return NextResponse.json(
      { error: "Gagal menghapus materi" },
      { status: 500 }
    );
  }
}
