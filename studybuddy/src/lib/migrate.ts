// src/lib/migrate.ts
import { Pool } from 'pg';

// Kita tidak membutuhkan library 'dotenv' lagi.
// Jalankan script ini dengan command: npx tsx --env-file=.env.local src/lib/migrate.ts

const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('localhost') && !process.env.DATABASE_URL.includes('127.0.0.1')
    ? { rejectUnauthorized: false }
    : false
});

async function runMigration() {
  console.log("Starting database migration...");
  console.log("Connection URL exists:", !!process.env.DATABASE_URL);
  
  try {
    // 1. Buat tabel users
    await db.query(`
      CREATE TABLE IF NOT EXISTS users (
        id BIGSERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        education_level VARCHAR(50) DEFAULT 'SD',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log("Tabel users berhasil diverifikasi.");

    // 2. Buat tabel user_preferences
    await db.query(`
      CREATE TABLE IF NOT EXISTS user_preferences (
        user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        text_size VARCHAR(20) DEFAULT 'normal',
        high_contrast BOOLEAN DEFAULT FALSE,
        reduced_motion BOOLEAN DEFAULT FALSE,
        audio_learning BOOLEAN DEFAULT TRUE,
        auto_read BOOLEAN DEFAULT FALSE,
        speech_rate VARCHAR(10) DEFAULT '1x',
        learning_style VARCHAR(20) DEFAULT 'kombinasi',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log("Tabel user_preferences berhasil diverifikasi.");

    // 3. Tambahkan kolom user_id ke tabel chat
    await db.query(`
      ALTER TABLE chat ADD COLUMN IF NOT EXISTS user_id BIGINT REFERENCES users(id) ON DELETE CASCADE;
    `);
    console.log("Kolom user_id di tabel chat berhasil diverifikasi.");

    // 4. Tambahkan kolom user_id ke tabel material
    await db.query(`
      ALTER TABLE material ADD COLUMN IF NOT EXISTS user_id BIGINT REFERENCES users(id) ON DELETE CASCADE;
    `);
    console.log("Kolom user_id di tabel material berhasil diverifikasi.");

    // 5. Buat tabel user_material_progress
    await db.query(`
      CREATE TABLE IF NOT EXISTS user_material_progress (
        id BIGSERIAL PRIMARY KEY,
        user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
        material_id BIGINT REFERENCES material(id) ON DELETE CASCADE,
        progress INTEGER DEFAULT 0,
        score INTEGER DEFAULT 0,
        feedback TEXT,
        last_studied TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, material_id)
      );
    `);
    console.log("Tabel user_material_progress berhasil diverifikasi.");

    console.log("Database migration completed successfully!");
  } catch (err) {
    console.error("Migration failed:", err);
  } finally {
    await db.end();
    process.exit(0);
  }
}

runMigration();
