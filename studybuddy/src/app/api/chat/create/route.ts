// app/api/chat/create/route.ts
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cookies } from "next/headers";

export async function POST(req: Request) {
  try {
    const { title } = await req.json();

    const cookieStore = await cookies();
    const userIdCookie = cookieStore.get("session_userId");

    if (!userIdCookie || !userIdCookie.value) {
      return NextResponse.json(
        { error: "Akses ditolak. Silakan login terlebih dahulu." },
        { status: 401 }
      );
    }

    const userId = parseInt(userIdCookie.value);

    // Buat chat baru yang terhubung ke user_id
    const result = await db.query(
      'INSERT INTO chat (title, user_id) VALUES ($1, $2) RETURNING id',
      [title || 'Chat Baru', userId]
    );

    const chatId = parseInt(result.rows[0].id);

    return NextResponse.json({ 
      chatId,
      message: "Chat berhasil dibuat" 
    });
  } catch (error) {
    console.error('Error creating chat:', error);
    return NextResponse.json(
      { error: "Gagal membuat chat baru" },
      { status: 500 }
    );
  }
}