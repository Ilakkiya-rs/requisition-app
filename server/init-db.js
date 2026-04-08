import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();
const { Pool } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function initializeDatabase() {
  const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
  });

  try {
    // Test connection first
    console.log('Testing database connection...');
    const result = await pool.query('SELECT NOW()');
    console.log('✓ Connected to database:', result.rows[0]);
    
    // Read the schema file
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf-8');
    
    // Execute the entire schema as a single transaction
    console.log('Initializing schema...');
    await pool.query(schema);
    console.log('✓ Schema initialized successfully!');
    
    // Verify users exist
    const usersResult = await pool.query('SELECT * FROM users');
    console.log(`✓ Found ${usersResult.rows.length} users in database`);
    usersResult.rows.forEach(user => {
      console.log(`  - ${user.email} (${user.role})`);
    });
    
  } catch (err) {
    console.error('✗ Database initialization failed:');
    console.error('Error:', err.message);
    console.error('Code:', err.code);
  } finally {
    await pool.end();
  }
}

initializeDatabase();
