# Setup Instructions

## Quick Start Guide

### 1. Database Setup

```bash
# Create database and tables
mysql -u root -p < database/schema.sql

# Or manually:
mysql -u root -p
CREATE DATABASE expense_workflow;
USE expense_workflow;
SOURCE database/schema.sql;
```

### 2. Configure Environment Variables

Create `backend/.env` file (copy from `.env.example` if available, or create manually):

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=expense_workflow
DB_PORT=3306

JWT_SECRET=your_super_secret_jwt_key_change_this
JWT_EXPIRES_IN=7d

PORT=5000
NODE_ENV=development

# Optional APIs (work without these, but with limited functionality)
OCR_API_KEY=your_ocr_api_key
CURRENCY_API_KEY=your_currency_api_key

# Optional Email (work without this, but no email notifications)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
EMAIL_FROM=noreply@expenseworkflow.com

FRONTEND_URL=http://localhost:3000
```

### 3. Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend (in a new terminal)
cd frontend
npm install
```

### 4. Setup Default Users

```bash
cd backend
node scripts/setup-users.js
```

This will create default users with password: `password`

**Default Users:**
- Admin: admin@expense.com
- Employee: employee@expense.com
- Manager: manager@expense.com
- Finance: finance@expense.com
- Director: director@expense.com

**⚠️ IMPORTANT: Change passwords in production!**

### 5. Start Servers

**Backend:**
```bash
cd backend
npm run dev
# Server runs on http://localhost:5000
```

**Frontend:**
```bash
cd frontend
npm run dev
# App runs on http://localhost:3000
```

### 6. Access the Application

Open your browser and navigate to: `http://localhost:3000`

Login with any of the default accounts (password: `password`)

## Optional: API Keys Setup

### OCR API (OCR.space)
1. Sign up at https://ocr.space/ocrapi
2. Get your API key
3. Add to `.env`: `OCR_API_KEY=your_key`

### Currency Conversion API
1. The system uses exchangerate-api.com (free tier, no key required)
2. For production, consider getting an API key

### Email Notifications
1. For Gmail: Create an App Password
2. Add to `.env`:
   - `EMAIL_USER=your_email@gmail.com`
   - `EMAIL_PASS=your_app_password`

## Troubleshooting

### Database Connection Issues
- Verify MySQL is running
- Check credentials in `.env`
- Ensure database `expense_workflow` exists

### Port Already in Use
- Change `PORT` in backend `.env`
- Update `FRONTEND_URL` if changed

### CORS Errors
- Ensure `FRONTEND_URL` in backend `.env` matches your frontend URL

### File Upload Issues
- Ensure `backend/uploads/receipts/` directory exists
- Check file permissions

## Production Deployment

1. Change all default passwords
2. Use strong JWT secret
3. Configure proper email service
4. Set up SSL/HTTPS
5. Configure proper file storage (consider cloud storage)
6. Set `NODE_ENV=production`
7. Use environment-specific database
8. Enable proper logging and monitoring




