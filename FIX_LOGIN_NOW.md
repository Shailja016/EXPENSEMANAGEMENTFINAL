# 🔴 URGENT: Fix Login Issue

## The Problem
Login is failing because the database connection is not working. The error is:
```
Access denied for user 'root'@'localhost' (using password: NO)
```

## ✅ Solution (3 Steps)

### Step 1: Add MySQL Password to .env

1. Open `backend/.env` file in a text editor
2. Find this line:
   ```
   DB_PASSWORD=
   ```
3. Change it to your MySQL password:
   ```
   DB_PASSWORD=your_mysql_password_here
   ```
   (Replace `your_mysql_password_here` with your actual MySQL root password)

4. Save the file

### Step 2: Create Database and Tables

Open MySQL (command line, Workbench, or phpMyAdmin) and run:

```sql
CREATE DATABASE IF NOT EXISTS expense_workflow;
USE expense_workflow;
```

Then copy and paste the entire contents of `database/schema.sql` and execute it.

### Step 3: Create Users and Restart

Open a terminal and run:

```bash
cd backend
node scripts/setup-users.js
```

Then **RESTART your backend server**:
1. Stop the current backend (press Ctrl+C in the backend terminal)
2. Start it again: `npm run dev`

### Step 4: Test Login

Go to http://localhost:3000 and login with:
- Email: `employee@expense.com`
- Password: `password`

---

## 🚀 Quick Script (Alternative)

If you prefer, run this PowerShell script:
```powershell
.\setup-database-now.ps1
```

This will guide you through the setup interactively.

---

## Still Not Working?

1. **Check MySQL is running**
   - Open Services and verify MySQL is running
   - Or try: `mysql -u root -p`

2. **Verify database exists**
   ```sql
   SHOW DATABASES;
   ```
   You should see `expense_workflow` in the list

3. **Check users exist**
   ```sql
   USE expense_workflow;
   SELECT email FROM users;
   ```
   You should see the test user emails

4. **Check backend logs**
   - Look at the backend terminal window
   - You should see: `✅ Database connected successfully`
   - If you see errors, fix them first




