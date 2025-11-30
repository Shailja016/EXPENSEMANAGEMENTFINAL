# 🚀 START HERE - Expense Workflow System

## Quick Setup & Run

### Step 1: Set Up Database (IMPORTANT!)

**You need MySQL running first!**

1. Open MySQL (command line, Workbench, or phpMyAdmin)
2. Create the database:
   ```sql
   CREATE DATABASE expense_workflow;
   USE expense_workflow;
   ```
3. Run the schema:
   - Copy contents of `database/schema.sql`
   - Paste and execute in MySQL
   
4. Set up users:
   ```bash
   cd backend
   node scripts/setup-users.js
   ```

### Step 2: Configure Database Password (if needed)

Edit `backend/.env` and add your MySQL password:
```
DB_PASSWORD=your_mysql_password
```

### Step 3: Start the Servers

**Open TWO terminal windows:**

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```
You should see: `🚀 Server running on port 5000`

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```
You should see: `Local: http://localhost:3000/`

### Step 4: Access the Application

Open your browser: **http://localhost:3000**

## Login Credentials

**Email:** employee@expense.com  
**Password:** password

Other test accounts:
- manager@expense.com
- finance@expense.com
- director@expense.com
- admin@expense.com

All use password: `password`

## Troubleshooting

### Database Connection Error
- Make sure MySQL is running
- Check `backend/.env` has correct password
- Verify database `expense_workflow` exists

### Port Already in Use
- Backend: Change `PORT` in `backend/.env`
- Frontend: Vite will auto-use next port

### Can't Connect to Backend
- Check backend is running on port 5000
- Check `FRONTEND_URL` in `backend/.env` matches frontend URL

## What to Do Next

1. ✅ Login as Employee
2. ✅ Submit a new expense
3. ✅ Login as Manager to approve
4. ✅ Login as Finance to reimburse
5. ✅ Check Analytics dashboard

Enjoy! 🎉




