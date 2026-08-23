// app/api/material/add/route.ts
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cookies } from "next/headers";
import JSZip from "jszip";

// Dependencies will be required dynamically to avoid DOMMatrix ReferenceError on startup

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
    const contentType = req.headers.get("content-type") || "";

    let title = "";
    let content = "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file") as File | null;

      if (!file) {
        return NextResponse.json(
          { error: "File tidak ditemukan dalam upload form" },
          { status: 400 }
        );
      }

      title = file.name.replace(/\.[^/.]+$/, ""); // Strip file extension
      const fileExt = file.name.split(".").pop()?.toLowerCase();

      if (fileExt === "pdf") {
        const buffer = Buffer.from(await file.arrayBuffer());
        
        // Polyfill untuk menghindari error 'DOMMatrix is not defined' di pdf-parse
        if (typeof (global as any).DOMMatrix === 'undefined') {
          (global as any).DOMMatrix = class DOMMatrix {};
        }
        if (typeof (global as any).Path2D === 'undefined') {
          (global as any).Path2D = class Path2D {};
        }
        if (typeof (global as any).ImageData === 'undefined') {
          (global as any).ImageData = class ImageData {};
        }

        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const pdf = require("pdf-parse/lib/pdf-parse.js");
        const parsed = await pdf(buffer);
        content = parsed.text || "";
      } else if (fileExt === "docx") {
        const buffer = Buffer.from(await file.arrayBuffer());
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const mammoth = require("mammoth");
        const parsed = await mammoth.extractRawText({ buffer });
        content = parsed.value || "";
      } else if (fileExt === "pptx") {
        const buffer = Buffer.from(await file.arrayBuffer());
        const zip = await JSZip.loadAsync(buffer);
        let pptxText = "";
        
        // Extract slide files ppt/slides/slide*.xml
        const slideFiles = Object.keys(zip.files).filter(
          name => name.startsWith("ppt/slides/slide") && name.endsWith(".xml")
        );
        
        // Sort slides numerically
        slideFiles.sort((a, b) => {
          const numA = parseInt(a.replace(/[^\d]/g, "") || "0");
          const numB = parseInt(b.replace(/[^\d]/g, "") || "0");
          return numA - numB;
        });

        for (const slide of slideFiles) {
          const xml = await zip.files[slide].async("text");
          const matches = xml.match(/<a:t>([^<]*)<\/a:t>/g) || [];
          const slideText = matches.map(m => m.replace(/<\/?a:t>/g, "")).join(" ");
          if (slideText.trim()) {
            pptxText += `\n[Slide ${slide.replace(/[^\d]/g, "")}]\n${slideText}\n`;
          }
        }
        content = pptxText;
      } else {
        // Fallback for .txt or other text files
        content = await file.text();
      }
    } else {
      // JSON format fallback
      const body = await req.json();
      title = body.title;
      content = body.content;
    }

    if (!title || !content.trim()) {
      return NextResponse.json(
        { error: "Judul dan konten materi tidak boleh kosong" },
        { status: 400 }
      );
    }

    // Save new material connected to the user_id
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
      { error: "Gagal memproses dan menyimpan file materi" },
      { status: 500 }
    );
  }
}
