import { Pool } from 'pg';
import * as fs from 'fs';
import * as path from 'path';

const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('localhost') && !process.env.DATABASE_URL.includes('127.0.0.1')
    ? { rejectUnauthorized: false }
    : false
});

async function runSeed() {
  console.log("Starting database seeding for international curriculum materials...");
  console.log("DATABASE_URL present:", !!process.env.DATABASE_URL);
  
  try {
    const sqlFilePath = path.join(__dirname, '..', '..', 'SQLcode', 'seed_international.sql');
    const sqlContent = fs.readFileSync(sqlFilePath, 'utf-8');
    
    // Clean comments line by line first, then split by semicolon
    const cleanSql = sqlContent
      .split('\n')
      .filter(line => !line.trim().startsWith('--'))
      .join('\n');

    const queries = cleanSql
      .split(';')
      .map(q => q.trim())
      .filter(q => q.length > 0);
      
    console.log(`Found ${queries.length} queries to execute.`);
    
    for (let i = 0; i < queries.length; i++) {
      console.log(`Executing query ${i + 1}...`);
      await db.query(queries[i]);
    }
    
    console.log("✅ Database successfully seeded with Cambridge/IB/SAT materials!");
    
  } catch (err) {
    console.error("❌ Seeding failed:", err);
  } finally {
    await db.end();
  }
}

runSeed();
