// app/api/chat/[chatId]/messages/route.ts
import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(
  req: Request,
  context: { params: Promise<{ chatId: string }> }
) {
  try {
    const { chatId } = await context.params;
    const chatIdNum = parseInt(chatId);

    if (isNaN(chatIdNum)) {
      return NextResponse.json(
        { error: "Chat ID tidak valid" },
        { status: 400 }
      );
    }

    // Ambil semua pesan dari chat tertentu dengan Postgres query ($1)
    const result = await db.query(
      `SELECT id, role, content, created_at 
       FROM message 
       WHERE chat_id = $1 
       ORDER BY created_at ASC`,
      [chatIdNum]
    );

    // Ubah id ke number agar sesuai frontend
    const messages = result.rows.map((msg: any) => ({
      id: parseInt(msg.id),
      role: msg.role,
      content: msg.content,
      created_at: msg.created_at,
    }));

    return NextResponse.json({ messages });
  } catch (error) {
    console.error('Error fetching messages:', error);
    return NextResponse.json(
      { error: "Gagal mengambil pesan" },
      { status: 500 }
    );
  }
}
