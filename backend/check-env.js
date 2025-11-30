// Quick script to check .env configuration
require('dotenv').config();

console.log('=== Environment Configuration Check ===\n');
console.log('DB_HOST:', process.env.DB_HOST || 'NOT SET (default: localhost)');
console.log('DB_USER:', process.env.DB_USER || 'NOT SET (default: root)');
console.log('DB_PASSWORD:', process.env.DB_PASSWORD ? `SET (${process.env.DB_PASSWORD.length} characters)` : '❌ NOT SET - THIS IS THE PROBLEM!');
console.log('DB_NAME:', process.env.DB_NAME || 'NOT SET (default: expense_workflow)');
console.log('DB_PORT:', process.env.DB_PORT || 'NOT SET (default: 3306)');
console.log('JWT_SECRET:', process.env.JWT_SECRET ? 'SET' : 'NOT SET');

if (!process.env.DB_PASSWORD) {
  console.log('\n❌ ERROR: DB_PASSWORD is not set!');
  console.log('\nTo fix:');
  console.log('1. Open backend/.env');
  console.log('2. Find: DB_PASSWORD=');
  console.log('3. Change to: DB_PASSWORD=your_mysql_password');
  console.log('4. Save and restart backend server');
  process.exit(1);
} else {
  console.log('\n✓ DB_PASSWORD is set');
  
  // Test connection
  const mysql = require('mysql2/promise');
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || 'expense_workflow',
    port: process.env.DB_PORT || 3306
  });
  
  pool.execute('SELECT COUNT(*) as count FROM users')
    .then(([rows]) => {
      console.log(`✓ Database connected! Users: ${rows[0].count}`);
      if (rows[0].count === 0) {
        console.log('\n⚠ No users found. Run: node scripts/setup-users.js');
      }
      process.exit(0);
    })
    .catch(err => {
      console.error('\n❌ Database connection failed:', err.message);
      if (err.message.includes('password')) {
        console.error('   → Password might be incorrect');
      } else if (err.message.includes('Unknown database')) {
        console.error('   → Database does not exist. Create it first!');
      }
      process.exit(1);
    });
}




