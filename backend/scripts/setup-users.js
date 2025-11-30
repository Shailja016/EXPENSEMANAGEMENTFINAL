const bcrypt = require('bcryptjs');
const pool = require('../config/database');
require('dotenv').config();

async function setupUsers() {
  try {
    const defaultPassword = 'password'; // Change this in production!
    const hashedPassword = await bcrypt.hash(defaultPassword, 10);

    const users = [
      { email: 'admin@expense.com', name: 'Admin User', role: 'Admin', password: hashedPassword },
      { email: 'employee@expense.com', name: 'John Employee', role: 'Employee', department: 'Engineering', password: hashedPassword },
      { email: 'manager@expense.com', name: 'Jane Manager', role: 'Manager', department: 'Engineering', password: hashedPassword },
      { email: 'finance@expense.com', name: 'Bob Finance', role: 'Finance', department: 'Finance', password: hashedPassword },
      { email: 'director@expense.com', name: 'Alice Director', role: 'Director', department: 'Executive', password: hashedPassword }
    ];

    console.log('Setting up default users...');

    for (const user of users) {
      // Check if user exists
      const [existing] = await pool.execute('SELECT id FROM users WHERE email = ?', [user.email]);
      
      if (existing.length > 0) {
        // Update password
        await pool.execute('UPDATE users SET password = ? WHERE email = ?', [user.password, user.email]);
        console.log(`✓ Updated password for ${user.email}`);
      } else {
        // Get manager_id for employee
        let managerId = null;
        if (user.role === 'Employee') {
          const [managers] = await pool.execute('SELECT id FROM users WHERE email = ?', ['manager@expense.com']);
          if (managers.length > 0) {
            managerId = managers[0].id;
          }
        }

        await pool.execute(
          'INSERT INTO users (name, email, password, role, department, manager_id) VALUES (?, ?, ?, ?, ?, ?)',
          [user.name, user.email, user.password, user.role, user.department || null, managerId || null]
        );
        console.log(`✓ Created user ${user.email}`);
      }
    }

    // Update manager_id for employee after manager is created
    const [managers] = await pool.execute('SELECT id FROM users WHERE email = ?', ['manager@expense.com']);
    if (managers.length > 0) {
      await pool.execute(
        'UPDATE users SET manager_id = ? WHERE email = ? AND role = ?',
        [managers[0].id, 'employee@expense.com', 'Employee']
      );
    }

    console.log('\n✅ User setup complete!');
    console.log('\nDefault login credentials (password: "password"):');
    console.log('  - Admin: admin@expense.com');
    console.log('  - Employee: employee@expense.com');
    console.log('  - Manager: manager@expense.com');
    console.log('  - Finance: finance@expense.com');
    console.log('  - Director: director@expense.com');
    console.log('\n⚠️  IMPORTANT: Change these passwords in production!');

    process.exit(0);
  } catch (error) {
    console.error('Error setting up users:', error);
    process.exit(1);
  }
}

setupUsers();

