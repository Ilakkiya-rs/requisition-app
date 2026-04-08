import { query } from '../db.js';
import { hashPassword } from '../auth.js';

const SEED_USERS = [
  { name: 'Team Admin', email: 'admin@test.com', password: 'admin123', role: 'admin' },
  { name: 'Outreach Team', email: 'team@test.com', password: 'team123', role: 'team' }
];

async function seed() {
  for (const u of SEED_USERS) {
    const hashed = await hashPassword(u.password);
    await query(
      `INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, password = EXCLUDED.password, role = EXCLUDED.role`,
      [u.name, u.email, hashed, u.role]
    );
  }
  console.log('Seed users done.');
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
