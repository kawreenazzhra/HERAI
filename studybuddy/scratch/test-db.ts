import { Pool } from 'pg';

const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('localhost') && !process.env.DATABASE_URL.includes('127.0.0.1')
    ? { rejectUnauthorized: false }
    : false
});

async function testConnection() {
  console.log("Testing DB connection...");
  console.log("DATABASE_URL present:", !!process.env.DATABASE_URL);
  
  try {
    const res = await db.query("SELECT NOW()");
    console.log("Database connection SUCCESS! Time from DB:", res.rows[0].now);
    
    // Check tables
    const tables = await db.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `);
    console.log("Tables in public schema:");
    tables.rows.forEach(r => console.log(` - ${r.table_name}`));
    
  } catch (err) {
    console.error("Database connection FAILED:", err);
  } finally {
    await db.end();
  }
}

testConnection();
