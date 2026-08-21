// app/api/auth/login/route.ts
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cookies } from "next/headers";
import crypto from "crypto";

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email dan Password wajib diisi" },
        { status: 400 }
      );
    }

    // Cari user berdasarkan email
    const userRes = await db.query(
      "SELECT id, name, email, password, education_level FROM users WHERE email = $1",
      [email.toLowerCase().trim()]
    );

    if (userRes.rows.length === 0) {
      return NextResponse.json(
        { error: "Email atau Password salah" },
        { status: 400 }
      );
    }

    const user = userRes.rows[0];

    // Verifikasi password (SHA-256)
    const hashed = crypto.createHash("sha256").update(password).digest("hex");
    if (hashed !== user.password) {
      return NextResponse.json(
        { error: "Email atau Password salah" },
        { status: 400 }
      );
    }

    // Set cookie session (HTTP-only)
    const cookieStore = await cookies();
    cookieStore.set("session_userId", user.id.toString(), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 60 * 60 * 24 * 7, // 1 minggu
      path: "/"
    });

    return NextResponse.json({
      success: true,
      user: {
        id: parseInt(user.id),
        name: user.name,
        email: user.email,
        educationLevel: user.education_level
      }
    });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan server saat login" },
      { status: 500 }
    );
  }
}
