// app/api/auth/register/route.ts
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cookies } from "next/headers";
import crypto from "crypto";

export async function POST(req: Request) {
  try {
    const { name, email, password, educationLevel } = await req.json();

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: "Nama, Email, dan Password wajib diisi" },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();

    // Cek apakah email sudah terdaftar
    const existingUser = await db.query(
      "SELECT id FROM users WHERE email = $1",
      [cleanEmail]
    );

    if (existingUser.rows.length > 0) {
      return NextResponse.json(
        { error: "Email sudah terdaftar" },
        { status: 400 }
      );
    }

    // Hash password (SHA-256)
    const hashedPassword = crypto.createHash("sha256").update(password).digest("hex");

    // Mulai transaksi database
    await db.query("BEGIN");

    // 1. Simpan user ke tabel users
    const userRes = await db.query(
      "INSERT INTO users (name, email, password, education_level) VALUES ($1, $2, $3, $4) RETURNING id, name, email, education_level",
      [name.trim(), cleanEmail, hashedPassword, educationLevel || "SD"]
    );

    const newUser = userRes.rows[0];
    const userId = newUser.id;

    // 2. Buat preferensi aksesibilitas bawaan untuk user tersebut
    await db.query(
      "INSERT INTO user_preferences (user_id) VALUES ($1)",
      [userId]
    );

    await db.query("COMMIT");

    // Set cookie session (HTTP-only)
    const cookieStore = await cookies();
    cookieStore.set("session_userId", userId.toString(), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 60 * 60 * 24 * 7, // 1 minggu
      path: "/"
    });

    return NextResponse.json({
      success: true,
      user: {
        id: parseInt(userId),
        name: newUser.name,
        email: newUser.email,
        educationLevel: newUser.education_level
      }
    });
  } catch (error) {
    // Rollback jika ada error
    try {
      await db.query("ROLLBACK");
    } catch (_) {}
    
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan server saat mendaftar" },
      { status: 500 }
    );
  }
}
