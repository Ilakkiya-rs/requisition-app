import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const createPool = () => {
  const isProd = process.env.NODE_ENV === 'production';
  const password = process.env.DB_PASSWORD;
  if (isProd && (password === undefined || password === '')) {
    throw new Error('DB_PASSWORD must be set in production. Do not use default credentials.');
  }
  return new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'PTF_Requisition',
    password: password ?? 'postgres',
    port: parseInt(process.env.DB_PORT || '55433', 10),
  });
};

const globalKey = '__requisitionPool__';
const pool = globalThis[globalKey] || createPool();

if (!globalThis[globalKey]) {
  console.log('Initializing database pool...');
  
  pool.on('error', (err) => {
    console.error('Unexpected error on idle client', err);
  });

  // Test the connection on startup (no per-connection log to avoid spam)
  pool.query('SELECT NOW()', (err, result) => {
    if (err) {
      console.error('❌ Database connection test failed:');
      console.error(`   Error: ${err.message}`);
      console.error(`   Code: ${err.code}`);
      console.error('   Trying to connect to:', {
        user: process.env.DB_USER || 'postgres',
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 55433,
        database: process.env.DB_NAME || 'PTF_Requisition'
      });
      console.error('\n   💡 Ensure PostgreSQL is running on port 55433');
      console.error('   💡 App will still work with mock authentication\n');
    } else {
      console.log('✓ Database connection successful');
    }
  });

  let poolEnded = false;
  const shutdown = async () => {
    if (poolEnded) return;
    poolEnded = true;
    try {
      await pool.end();
      console.log('Database pool closed');
    } catch (err) {
      console.error('Failed to close DB pool', err);
    }
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
  process.once('beforeExit', shutdown);

  globalThis[globalKey] = pool;
}

export const query = (text, params) => pool.query(text, params);
