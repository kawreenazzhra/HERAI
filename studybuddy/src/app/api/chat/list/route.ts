// app/api/chat/list/route.ts
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cookies } from "next/headers";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const userIdCookie = cookieStore.get("session_userId");

    if (!userIdCookie || !userIdCookie.value) {
      return NextResponse.json({ chats: [] });
    }

    const userId = parseInt(userIdCookie.value);

    // Ambil chat session milik user bersangkutan beserta pesan terakhirnya
    const result = await db.query(`
      SELECT 
        c.id,
        c.title,
        c.created_at,
        m.content AS last_message,
        m.created_at AS last_message_time
      FROM chat c 
      LEFT JOIN (
        SELECT mm.* FROM message mm 
        INNER JOIN (
          SELECT chat_id, MAX(created_at) AS max_created 
          FROM message 
          GROUP BY chat_id 
        ) AS x 
        ON mm.chat_id = x.chat_id AND mm.created_at = x.max_created 
      ) AS m 
      ON c.id = m.chat_id 
      WHERE c.user_id = $1
      ORDER BY COALESCE(m.created_at, c.created_at) DESC
    `, [userId]);

    const chats = result.rows.map((chat: any) => ({
      id: parseInt(chat.id),
      title: chat.title,
      created_at: chat.created_at,
      last_message: chat.last_message,
      last_message_time: chat.last_message_time
    }));

    return NextResponse.json({ chats });
  } catch (error) {
    console.error('Error fetching chats:', error);
    return NextResponse.json(
      { error: "Gagal mengambil daftar chat" },
      { status: 500 }
    );
  }
}