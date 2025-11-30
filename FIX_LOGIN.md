# Fix Login Issue

## Problem
Login is not working because the database connection is failing.

## Solution

### Step 1: Check MySQL Password

The error shows: `Access denied for user 'root'@'localhost' (using password: NO)`

This means MySQL requires a password but `.env` has it empty.

### Step 2: Update .env File

Edit `backend/.env` and add your MySQL password:

```env
DB_PASSWORD=your_mysql_password_here
```

If MySQL has no password, make sure MySQL allows passwordless login.

### Step 3: Verify Database Exists

Make sure the database `expense_workflow` exists:

1. Open MySQL (command line, Workbench, or phpMyAdmin)
2. Run:
   ```sql
   CREATE DATABASE IF NOT EXISTS expense_workflow;
   USE expense_workflow;
   ```

### Step 4: Run Database Schema

Execute the schema file:
```sql
source database/schema.sql;
```

Or copy/paste the contents of `database/schema.sql` into MySQL.

### Step 5: Set Up Users

Run the user setup script:
```bash
cd backend
node scripts/setup-users.js
```

This will create users with password: `password`

### Step 6: Test Login

1. Go to http://localhost:3000
2. Login with:
   - Email: `employee@expense.com`
   - Password: `password`

## Quick Fix Script

If you know your MySQL password, run:

```bash
cd backend
# Edit .env and add DB_PASSWORD=your_password
# Then run:
node scripts/setup-users.js
```

## Common Issues

1. **MySQL not running**: Start MySQL service
2. **Wrong password**: Check MySQL password in .env
3. **Database doesn't exist**: Create it first
4. **Users not created**: Run setup-users.js script




