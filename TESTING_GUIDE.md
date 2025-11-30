# 🧪 Testing Guide - Complete Expense Workflow

## Prerequisites

1. ✅ Database is set up with password: `shubhushubhi@100`
2. ✅ Backend server is running on port 5000
3. ✅ Frontend server is running on port 3000
4. ✅ Users are created (run `node backend/scripts/setup-users.js` if needed)

## Test Flow

### Step 1: Submit Expense as Employee

1. **Login**: http://localhost:3000
   - Email: `employee@expense.com`
   - Password: `password`

2. **Submit Expense**:
   - Click "New Expense"
   - Fill in:
     - Category: Meals
     - Amount: 350
     - Currency: INR
     - Description: Client meeting lunch
     - Date: Today's date
   - (Optional) Upload receipt image
   - Click "Submit Expense"

3. **Expected Result**:
   - ✅ Success message: "Expense submitted successfully! Status: Pending_Manager"
   - ✅ Redirects to Dashboard
   - ✅ Expense appears in:
     - Dashboard "Recent Expenses"
     - Dashboard "Pending Approvals" (if logged in as Manager)
     - Kanban Board "Pending" column
     - Manager Approval list

### Step 2: Approve as Manager

1. **Login as Manager**:
   - Logout current user
   - Login: `manager@expense.com` / `password`

2. **View Approvals**:
   - Go to "Approvals" page
   - Should see the expense submitted by employee
   - Click on the expense to view details

3. **Approve**:
   - Review expense details
   - (Optional) Add comments
   - Click "Approve"

4. **Expected Result**:
   - ✅ Success message: "Expense approved successfully. Status: Pending_Finance"
   - ✅ Expense moves to:
     - Kanban "Pending" column (still pending finance)
     - Finance page (Pending_Finance filter)
   - ✅ Approval record created
   - ✅ Notification sent to Finance

### Step 3: Process as Finance

1. **Login as Finance**:
   - Logout manager
   - Login: `finance@expense.com` / `password`

2. **View Pending Expenses**:
   - Go to "Finance" page
   - Should see expense with status "Pending_Finance"
   - Filter: "Pending Finance Approval"

3. **Approve**:
   - Click "Approve" button
   - Status changes to "Finance_Approved"

4. **Reimburse**:
   - Change filter to "Finance Approved (Ready for Reimbursement)"
   - Click "Reimburse" button
   - Status changes to "Reimbursed"

5. **Expected Result**:
   - ✅ Expense moves to Kanban "Approved" column
   - ✅ Notification sent to employee
   - ✅ Analytics charts update

### Step 4: Test High-Value Expense (Director Review)

1. **Submit High-Value Expense** (as Employee):
   - Amount: 60000 INR
   - Submit expense

2. **Expected Flow**:
   - Status: `Pending_Manager` (initially)
   - Manager approves → Status: `Pending_Director`
   - Director approves → Status: `Pending_Finance`
   - Finance approves → Status: `Finance_Approved`

3. **Test Director Approval**:
   - Login as `director@expense.com` / `password`
   - Go to "Director" page
   - Should see high-value expense (≥ ₹50,000)
   - Approve it
   - Should move to Finance

### Step 5: Test Auto-Approval Rule

1. **Submit Low-Value Expense** (as Employee):
   - Amount: 500 INR (≤ ₹1,000)
   - Submit expense

2. **Expected Result**:
   - ✅ Status: `Finance_Approved` (auto-approved)
   - ✅ Skips Manager approval
   - ✅ Auto-approval record created
   - ✅ Appears directly in Finance page (Finance_Approved filter)

### Step 6: Verify Real-Time Updates

1. **Open Multiple Tabs**:
   - Tab 1: Dashboard (as Manager)
   - Tab 2: Kanban Board (as Manager)
   - Tab 3: Approval Page (as Manager)

2. **Submit Expense** (in another browser/incognito as Employee):
   - Submit a new expense

3. **Watch Updates**:
   - Within 5-10 seconds, expense should appear in all tabs
   - Dashboard pending count increases
   - Kanban shows new card in "Pending"
   - Approval list shows new expense

### Step 7: Test Analytics

1. **View Analytics** (as Manager/Finance/Director/Admin):
   - Go to "Analytics" page
   - Should see:
     - Pie chart: Expense by Category
     - Line chart: Approval rate over time
     - Bar chart: Approved vs Rejected
     - Summary stats

2. **Submit More Expenses**:
   - Submit expenses in different categories
   - Approve/reject some

3. **Verify Charts Update**:
   - Charts should update within 10 seconds
   - Category distribution changes
   - Approval rates update

## API Testing (Optional)

### Using curl or Postman

**Submit Expense:**
```bash
curl -X POST http://localhost:5000/api/expenses \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "category=Meals" \
  -F "amount=350" \
  -F "currency=INR" \
  -F "description=Test expense" \
  -F "expense_date=2024-01-15"
```

**Get Pending Expenses:**
```bash
curl http://localhost:5000/api/expenses?status=Pending_Manager \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Approve Expense:**
```bash
curl -X PUT http://localhost:5000/api/expenses/1/approve \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"action":"Approve","comments":"Looks good"}'
```

**Get Kanban Data:**
```bash
curl http://localhost:5000/api/expenses/kanban \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Expected Status Flow

```
Employee Submits
    ↓
[Rule Evaluation]
    ↓
├─ Amount ≤ ₹1,000 → Finance_Approved (auto)
├─ Amount ≥ ₹50,000 → Pending_Director (after manager)
└─ Default → Pending_Manager
    ↓
Manager Approves
    ↓
├─ Amount ≥ ₹50,000 → Pending_Director
└─ Normal → Pending_Finance
    ↓
Director Approves (if required)
    ↓
Pending_Finance
    ↓
Finance Approves
    ↓
Finance_Approved
    ↓
Finance Reimburses
    ↓
Reimbursed
```

## Troubleshooting

### Expense doesn't appear in Manager Approval
- Check expense status is `Pending_Manager`
- Verify manager_id is set for employee
- Check browser console for errors
- Verify backend is running

### Approval doesn't work
- Check user role matches `current_approver_role`
- Verify expense status
- Check backend logs for errors
- Ensure database connection is working

### Real-time updates not working
- Check polling intervals (5-10 seconds)
- Verify API endpoints are responding
- Check browser console for errors
- Ensure backend is running

### Analytics not updating
- Check analytics endpoint permissions
- Verify role-based filtering
- Check browser console
- Refresh page if needed

---

**All features are implemented and ready to test!** 🎉




