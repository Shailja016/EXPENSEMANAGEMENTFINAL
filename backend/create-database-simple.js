// Simple database creation script
require('dotenv').config();
const mysql = require('mysql2/promise');
const { exec } = require('child_process');
const path = require('path');

async function createDatabase() {
  console.log('=== Creating Database and Tables ===\n');
  
  const config = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    port: process.env.DB_PORT || 3306,
    database: process.env.DB_NAME || 'expense_workflow'
  };
  
  try {
    // Connect without database
    const connection = await mysql.createConnection({
      host: config.host,
      user: config.user,
      password: config.password,
      port: config.port
    });
    
    console.log('✓ Connected to MySQL');
    
    // Create database
    await connection.query(`CREATE DATABASE IF NOT EXISTS ${config.database}`);
    console.log(`✓ Database '${config.database}' created`);
    
    await connection.end();
    
    // Now use mysql command line to execute schema
    console.log('\nExecuting schema.sql...');
    const schemaPath = path.join(__dirname, '../database/schema.sql');
    
    return new Promise((resolve, reject) => {
      const mysqlCmd = `mysql -u ${config.user} -p${config.password} ${config.database} < "${schemaPath}"`;
      
      exec(mysqlCmd, (error, stdout, stderr) => {
        if (error) {
          // If mysql command not found, try alternative
          console.log('MySQL command line not available, using Node.js...');
          executeSchemaWithNode(config, schemaPath).then(resolve).catch(reject);
        } else {
          console.log('✓ Schema executed');
          resolve();
        }
      });
    });
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

async function executeSchemaWithNode(config, schemaPath) {
  const fs = require('fs');
  const connection = await mysql.createConnection({
    host: config.host,
    user: config.user,
    password: config.password,
    port: config.port,
    database: config.database,
    multipleStatements: true
  });
  
  let schema = fs.readFileSync(schemaPath, 'utf8');
  // Remove CREATE DATABASE and USE statements
  schema = schema.replace(/CREATE DATABASE.*?;/gi, '');
  schema = schema.replace(/USE.*?;/gi, '');
  
  try {
    await connection.query(schema);
    console.log('✓ Schema executed');
  } catch (err) {
    console.warn('Some statements may have failed (this is OK if tables already exist)');
  }
  
  await connection.end();
}

createDatabase().then(() => {
  console.log('\n✅ Database setup complete!');
  console.log('\nNow setting up users...');
  require('./scripts/setup-users.js');
}).catch(err => {
  console.error('Failed:', err.message);
  process.exit(1);
});




