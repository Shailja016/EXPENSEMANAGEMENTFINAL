// Comprehensive database connection fix script
require('dotenv').config();
const mysql = require('mysql2/promise');

async function fixDatabase() {
  console.log('=== Database Connection Fix Tool ===\n');
  
  // Step 1: Check environment variables
  console.log('[1/4] Checking environment variables...');
  const config = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    port: process.env.DB_PORT || 3306,
    database: process.env.DB_NAME || 'expense_workflow'
  };
  
  console.log(`  Host: ${config.host}`);
  console.log(`  User: ${config.user}`);
  console.log(`  Password: ${config.password ? 'SET (' + config.password.length + ' chars)' : '❌ NOT SET'}`);
  console.log(`  Port: ${config.port}`);
  console.log(`  Database: ${config.database}`);
  
  if (!config.password) {
    console.error('\n❌ ERROR: DB_PASSWORD is not set in .env!');
    console.error('Fix: Add DB_PASSWORD=your_password to backend/.env');
    process.exit(1);
  }
  
  // Step 2: Test MySQL server connection
  console.log('\n[2/4] Testing MySQL server connection...');
  try {
    const connection = await mysql.createConnection({
      host: config.host,
      user: config.user,
      password: config.password,
      port: config.port
    });
    await connection.end();
    console.log('✓ MySQL server is running and accessible');
  } catch (err) {
    console.error('❌ MySQL server connection failed:', err.message);
    if (err.code === 'ECONNREFUSED') {
      console.error('   → MySQL server is not running!');
      console.error('   → Start MySQL service in Windows Services');
    } else if (err.message.includes('password') || err.message.includes('Access denied')) {
      console.error('   → Password is incorrect or user does not have access');
      console.error('   → Verify password with: mysql -u root -p');
    } else {
      console.error('   → Error:', err.message);
    }
    process.exit(1);
  }
  
  // Step 3: Check if database exists
  console.log('\n[3/4] Checking if database exists...');
  try {
    const pool = mysql.createPool({
      host: config.host,
      user: config.user,
      password: config.password,
      port: config.port,
      database: config.database
    });
    await pool.execute('SELECT 1');
    console.log(`✓ Database '${config.database}' exists`);
    pool.end();
  } catch (err) {
    if (err.message.includes('Unknown database')) {
      console.error(`❌ Database '${config.database}' does not exist!`);
      console.error('\nTo create it:');
      console.error('1. Open MySQL (command line, Workbench, or phpMyAdmin)');
      console.error('2. Run: CREATE DATABASE expense_workflow;');
      console.error('3. Run: USE expense_workflow;');
      console.error('4. Execute the contents of database/schema.sql');
    } else {
      console.error('❌ Error:', err.message);
    }
    process.exit(1);
  }
  
  // Step 4: Check if users exist
  console.log('\n[4/4] Checking if users exist...');
  try {
    const pool = mysql.createPool({
      host: config.host,
      user: config.user,
      password: config.password,
      port: config.port,
      database: config.database
    });
    const [rows] = await pool.execute('SELECT COUNT(*) as count FROM users');
    const userCount = rows[0].count;
    console.log(`✓ Found ${userCount} users in database`);
    
    if (userCount === 0) {
      console.log('\n⚠ No users found. Creating users...');
      pool.end();
      // Run setup script
      require('./scripts/setup-users.js');
    } else {
      console.log('✓ Users exist in database');
      pool.end();
    }
  } catch (err) {
    if (err.message.includes("doesn't exist")) {
      console.error('❌ Users table does not exist!');
      console.error('   → Run database/schema.sql to create tables');
    } else {
      console.error('❌ Error:', err.message);
    }
    process.exit(1);
  }
  
  console.log('\n✅ Database connection is working!');
  console.log('\nNext step: Restart your backend server');
  console.log('  cd backend');
  console.log('  npm run dev');
  console.log('\nYou should see: ✅ Database connected successfully');
}

fixDatabase().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});




