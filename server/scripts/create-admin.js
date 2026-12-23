import bcrypt from 'bcryptjs';
import pool from '../db.js';

const [email, password, ...nameParts] = process.argv.slice(2);
const fullName = nameParts.join(' ') || 'Portal Admin';

if (!email || !password || password.length < 8) {
  console.error('Usage: node scripts/create-admin.js admin@example.com StrongPassword123 "Portal Admin"');
  process.exit(1);
}

try {
  const hash = await bcrypt.hash(password, 12);
  await pool.execute(
    'INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, "admin")',
    [fullName, email.toLowerCase(), hash]
  );
  console.log(`Admin created: ${email}`);
} catch (error) {
  console.error('Could not create admin:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
