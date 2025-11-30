# Expense Workflow Automation System

A comprehensive, centralized platform designed to streamline employee expense management—from submission to final approval and reimbursement. This system automates expense processing with intelligent routing, real-time tracking, and multi-level approvals.

## 🌟 Features

### Core Functionality
- **End-to-End Digital Submission**: Submit expenses with receipt uploads
- **Automated & Rule-Based Approvals**: Configurable approval rules and workflows
- **Real-Time Analytics**: Comprehensive dashboards with visualizations
- **Multi-Level Evaluation**: Employee → Manager → Finance → Director workflow

### Key Capabilities
- **Role-Based Access Control (RBAC)**: Employee, Manager, Finance, Director, Admin roles
- **OCR Receipt Reading**: Automatic extraction of amount, date, and merchant from receipts
- **Multi-Currency Support**: Automatic conversion to base currency (INR)
- **Email Notifications**: Automated alerts for approvals and status changes
- **Kanban Board**: Visual workflow management
- **Analytics Dashboard**: Charts and metrics for expense tracking

## 🏗️ Architecture

### Frontend
- **React.js** with Vite
- **Tailwind CSS** for styling (coastal-inspired color palette)
- **React Router** for navigation
- **Recharts** for data visualization
- **React Beautiful DnD** for Kanban board

### Backend
- **Node.js** + **Express.js**
- **MySQL** database
- **JWT** authentication
- **Multer** for file uploads
- **Bcrypt** for password hashing

### External Integrations
- **OCR API**: Receipt data extraction (OCR.space)
- **Currency Conversion API**: Multi-currency support (exchangerate-api.com)
- **Email Service**: Nodemailer for notifications

## 📋 Prerequisites

- Node.js (v16 or higher)
- MySQL (v8.0 or higher)
- npm or yarn

## 🚀 Installation

### 1. Clone the Repository
```bash
git clone <repository-url>
cd ExpenseManagementfinal
```

### 2. Database Setup

Create a MySQL database and run the schema:

```bash
mysql -u root -p < database/schema.sql
```

Or manually:
```sql
mysql -u root -p
CREATE DATABASE expense_workflow;
USE expense_workflow;
SOURCE database/schema.sql;
```

### 3. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env` file with your configuration:
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=expense_workflow
DB_PORT=3306

JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=7d

PORT=5000
NODE_ENV=development

# Optional: Configure OCR and Currency APIs
OCR_API_KEY=your_ocr_api_key
CURRENCY_API_KEY=your_currency_api_key

# Optional: Configure Email
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
```

Start the backend server:
```bash
npm run dev
# or
npm start
```

### 4. Frontend Setup

```bash
cd frontend
npm install
```

Start the development server:
```bash
npm run dev
```

The application will be available at `http://localhost:3000`

## 👥 Default Test Accounts

The database schema includes sample users. Default password for all accounts is `password` (you'll need to update the hashed passwords in the database).

**Note**: In production, make sure to:
1. Change all default passwords
2. Use strong password hashing
3. Secure your JWT secret
4. Configure proper email service

## 📁 Project Structure

```
ExpenseManagementfinal/
├── backend/
│   ├── config/
│   │   └── database.js
│   ├── middleware/
│   │   └── auth.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── expenses.js
│   │   ├── analytics.js
│   │   └── notifications.js
│   ├── services/
│   │   ├── ocrService.js
│   │   ├── currencyService.js
│   │   └── workflowEngine.js
│   ├── utils/
│   │   ├── logger.js
│   │   └── notifications.js
│   ├── uploads/
│   │   └── receipts/
│   ├── server.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   └── package.json
├── database/
│   └── schema.sql
└── README.md
```

## 🔄 Workflow

### Expense Submission Flow

1. **Employee** submits expense with receipt
2. **OCR** extracts data (amount, date, merchant)
3. **Currency** conversion to base currency (INR)
4. **Manager** reviews and approves/rejects
5. **Finance** verifies and processes (or **Director** for high-value)
6. **Reimbursement** is marked as complete

### Approval Rules

- **Auto-approval**: Expenses ≤ ₹1,000 skip to Finance
- **High-value review**: Expenses ≥ ₹50,000 require Director approval
- **Department routing**: Configurable based on department

## 📊 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - Register new user (Admin only)
- `GET /api/auth/me` - Get current user

### Expenses
- `POST /api/expenses` - Submit new expense
- `GET /api/expenses` - Get all expenses (role-based filtering)
- `GET /api/expenses/:id` - Get expense details
- `PUT /api/expenses/:id/approve` - Approve/reject expense
- `PUT /api/expenses/:id/reimburse` - Mark as reimbursed (Finance)
- `POST /api/expenses/ocr` - Extract data from receipt

### Analytics
- `GET /api/analytics/dashboard` - Get dashboard analytics

### Notifications
- `GET /api/notifications` - Get user notifications
- `PUT /api/notifications/:id/read` - Mark notification as read

## 🎨 UI Pages

- **Dashboard**: Overview with stats and recent expenses
- **New Expense**: Submit expense with receipt upload
- **Approvals**: Manager approval interface
- **Finance**: Finance team reimbursement page
- **Director**: High-value expense audit page
- **Kanban Board**: Visual workflow management
- **Analytics**: Charts and metrics dashboard

## 🔒 Security Features

- JWT-based authentication
- Role-based access control
- Password hashing with bcrypt
- Input validation
- File upload restrictions
- SQL injection protection (parameterized queries)

## 🧪 Testing

To test the system:

1. Login as an Employee
2. Submit a new expense with a receipt
3. Login as Manager to approve
4. Login as Finance to process reimbursement
5. Check Analytics dashboard for insights

## 📝 Notes

- OCR API requires internet connection (uses OCR.space free tier)
- Currency conversion uses exchangerate-api.com (free tier)
- Email notifications require SMTP configuration
- Receipts are stored in `backend/uploads/receipts/`
- All amounts are converted to INR for consistency

## 🛠️ Development

### Backend Development
```bash
cd backend
npm run dev  # Uses nodemon for auto-reload
```

### Frontend Development
```bash
cd frontend
npm run dev  # Vite dev server with hot reload
```

## 📄 License

This project is created for educational/demonstration purposes.

## 🤝 Contributing

Feel free to submit issues and enhancement requests!

---

**Built with ❤️ for efficient expense management**




