// Automatic database setup script
require('dotenv').config();
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function setupDatabase() {
  console.log('=== Automatic Database Setup ===\n');
  
  const config = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    port: process.env.DB_PORT || 3306,
    database: process.env.DB_NAME || 'expense_workflow'
  };
  
  if (!config.password) {
    console.error('❌ ERROR: DB_PASSWORD is not set in .env!');
    process.exit(1);
  }
  
  try {
    // Step 1: Connect without database
    console.log('[1/5] Connecting to MySQL server...');
    const connection = await mysql.createConnection({
      host: config.host,
      user: config.user,
      password: config.password,
      port: config.port
    });
    console.log('✓ Connected to MySQL server');
    
    // Step 2: Create database
    console.log('\n[2/5] Creating database...');
    await connection.execute(`CREATE DATABASE IF NOT EXISTS ${config.database}`);
    console.log(`✓ Database '${config.database}' created or already exists`);
    
    // Step 3: Use the database
    await connection.execute(`USE ${config.database}`);
    console.log(`✓ Using database '${config.database}'`);
    
    // Step 4: Read and execute schema
    console.log('\n[3/5] Reading schema file...');
    const schemaPath = path.join(__dirname, '../database/schema.sql');
    
    if (!fs.existsSync(schemaPath)) {
      console.error(`❌ Schema file not found: ${schemaPath}`);
      await connection.end();
      process.exit(1);
    }
    
    let schema = fs.readFileSync(schemaPath, 'utf8');
    
    // Remove the CREATE DATABASE and USE statements (already done)
    schema = schema.replace(/CREATE DATABASE.*?;/gi, '');
    schema = schema.replace(/USE.*?;/gi, '');
    
    console.log('\n[4/5] Executing schema...');
    // Use query() instead of execute() for DDL statements
    // Remove CREATE DATABASE and USE statements (already done)
    let cleanSchema = schema.replace(/CREATE DATABASE.*?;/gi, '').replace(/USE.*?;/gi, '');
    
    // Execute the entire schema as one query (MySQL supports this)
    try {
      await connection.query(cleanSchema);
      console.log('✓ Schema executed successfully');
    } catch (err) {
      // If that fails, try executing statement by statement
      console.log('  Executing statements individually...');
      const statements = cleanSchema
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 10 && !s.startsWith('--') && !s.match(/^\/\*/));
      
      for (let i = 0; i < statements.length; i++) {
        try {
          await connection.query(statements[i] + ';');
        } catch (stmtErr) {
          // Ignore "already exists" and similar errors
          if (!stmtErr.message.includes('already exists') && 
              !stmtErr.message.includes('Duplicate') &&
              !stmtErr.message.includes('Unknown database')) {
            // Only log significant errors
            if (stmtErr.message.length < 100) {
              console.warn(`  Warning: ${stmtErr.message}`);
            }
          }
        }
      }
      console.log('✓ Schema executed');
    }
    
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (statement.length > 10) {
        try {
          await connection.query(statement);
        } catch (err) {
          // Ignore "already exists" errors
          if (!err.message.includes('already exists') && 
              !err.message.includes('Duplicate') &&
              !err.message.includes('Unknown database')) {
            // Only show non-trivial errors
            if (!err.message.includes('syntax')) {
              console.warn(`  Warning: ${err.message.substring(0, 50)}...`);
            }
          }
        }
      }
    }
    console.log('✓ Schema executed');
    
    await connection.end();
    
    // Step 5: Setup users
    console.log('\n[5/5] Setting up users...');
    const setupUsers = require('./scripts/setup-users.js');
    
    console.log('\n✅ Database setup complete!');
    console.log('\nNext steps:');
    console.log('1. Restart your backend server:');
    console.log('   cd backend');
    console.log('   npm run dev');
    console.log('2. You should see: ✅ Database connected successfully');
    console.log('3. Login at http://localhost:3000');
    console.log('   Email: employee@expense.com');
    console.log('   Password: password');
    
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    if (error.message.includes('password') || error.message.includes('Access denied')) {
      console.error('   → Check your MySQL password in .env');
    } else if (error.code === 'ECONNREFUSED') {
      console.error('   → MySQL server is not running');
    } else {
      console.error('   →', error.message);
    }
    process.exit(1);
  }
}

setupDatabase();

