# Quick Start Guide

## Prerequisites
- Node.js installed (v16+)
- MySQL installed and running
- npm or yarn

## Step 1: Set Up Database

**Option A: Using the setup script (if MySQL is in PATH)**
```bash
setup-database.bat
```

**Option B: Manual Setup**
1. Open MySQL command line or MySQL Workbench
2. Run the schema file:
   ```sql
   source database/schema.sql;
   ```
   Or copy and paste the contents of `database/schema.sql` into MySQL

3. Set up users:
   ```bash
   cd backend
   node scripts/setup-users.js
   ```

## Step 2: Configure Database (if needed)

Edit `backend/.env` and update MySQL credentials:
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=expense_workflow
```

## Step 3: Start the Application

**Option A: Using the start script**
```bash
start.bat
```

**Option B: Manual start**

Terminal 1 (Backend):
```bash
cd backend
npm run dev
```

Terminal 2 (Frontend):
```bash
cd frontend
npm run dev
```

## Step 4: Access the Application

Open your browser and go to: **http://localhost:3000**

## Default Login Credentials

All users have password: `password`

- **Admin**: admin@expense.com
- **Employee**: employee@expense.com
- **Manager**: manager@expense.com
- **Finance**: finance@expense.com
- **Director**: director@expense.com

## Troubleshooting

### Database Connection Error
- Make sure MySQL is running
- Check credentials in `backend/.env`
- Verify database `expense_workflow` exists

### Port Already in Use
- Backend: Change `PORT` in `backend/.env`
- Frontend: Vite will automatically use next available port

### Module Not Found
- Run `npm install` in both `backend` and `frontend` directories

## What's Next?

1. Login as an Employee and submit an expense
2. Login as a Manager to approve expenses
3. Login as Finance to process reimbursements
4. Check the Analytics dashboard for insights

Enjoy using the Expense Workflow Automation System! 🚀




