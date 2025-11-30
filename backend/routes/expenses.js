const express = require('express');
const multer = require('multer');
const path = require('path');
const pool = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { logActivity } = require('../utils/logger');
const { extractReceiptData } = require('../services/ocrService');
const { convertCurrency } = require('../services/currencyService');
const { getNextApprover, processApproval } = require('../services/workflowEngine');

// GET /api/expenses/kanban - Get expenses grouped by status for Kanban board
router.get('/kanban', authenticate, async (req, res) => {
  try {
    let query = `
      SELECT e.*, u.name as employee_name, u.email as employee_email
      FROM expenses e
      JOIN users u ON e.employee_id = u.id
    `;
    const params = [];

    // Role-based filtering
    if (req.user.role === 'Employee') {
      query += ' WHERE e.employee_id = ?';
      params.push(req.user.id);
    } else if (req.user.role === 'Manager') {
      query += ' WHERE u.manager_id = ? OR e.employee_id = ?';
      params.push(req.user.id, req.user.id);
    } else if (req.user.role === 'Finance' || req.user.role === 'Director' || req.user.role === 'Admin') {
      // Can see all expenses
    } else {
      query += ' WHERE e.employee_id = ?';
      params.push(req.user.id);
    }

    query += ' ORDER BY e.created_at DESC';

    const [expenses] = await pool.execute(query, params);

    // Group by status for Kanban columns
    const kanbanData = {
      Pending: [],
      Approved: [],
      Rejected: []
    };

    expenses.forEach(expense => {
      // Map database statuses to Kanban columns
      if (expense.status === 'Rejected') {
        kanbanData.Rejected.push(expense);
      } else if (['Finance_Approved', 'Reimbursed', 'Manager_Approved', 'Director_Approved'].includes(expense.status)) {
        kanbanData.Approved.push(expense);
      } else {
        // Pending_Manager, Pending_Finance, Pending_Director, Pending
        kanbanData.Pending.push(expense);
      }
    });

    res.json({ kanban: kanbanData, total: expenses.length });
  } catch (error) {
    console.error('Error fetching kanban data:', error);
    res.status(500).json({ error: 'Failed to fetch kanban data' });
  }
});
const { notifyUser } = require('../utils/notifications');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads/receipts/'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'receipt-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error('Only image and PDF files are allowed'));
    }
  }
});

// Create uploads directory if it doesn't exist
const fs = require('fs');
const uploadsDir = path.join(__dirname, '../uploads/receipts');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// POST /expenses - Submit new expense
router.post('/', authenticate, upload.single('receipt'), async (req, res) => {
  try {
    // Allow Employees and Admins to submit expenses
    if (req.user.role !== 'Employee' && req.user.role !== 'Admin') {
      return res.status(403).json({ error: 'Only employees can submit expenses' });
    }

    const { category, amount, currency, description, merchant, expense_date } = req.body;
    const receiptPath = req.file ? req.file.path : null;

    let extractedData = null;
    if (receiptPath) {
      // Extract data from receipt using OCR
      extractedData = await extractReceiptData(receiptPath);
    }

    // Use extracted data or provided data
    const finalAmount = extractedData?.amount || parseFloat(amount);
    const finalCurrency = currency || 'INR';
    const finalMerchant = extractedData?.merchant || merchant;
    const finalDate = extractedData?.date || expense_date || new Date().toISOString().split('T')[0];

    if (!category || !finalAmount || !finalDate) {
      return res.status(400).json({ error: 'Category, amount, and date are required' });
    }

    // Convert currency to INR
    const convertedAmount = await convertCurrency(finalAmount, finalCurrency, 'INR');

    // Get employee details for rule evaluation
    const [employees] = await pool.execute(
      'SELECT * FROM users WHERE id = ?',
      [req.user.id]
    );
    const employee = employees[0];

    // Evaluate approval rules
    const ApprovalRulesEngine = require('../services/approvalRulesEngine');
    const expenseData = {
      converted_amount: convertedAmount,
      currency: finalCurrency,
      amount: finalAmount,
      category: category
    };
    
    const ruleResult = await ApprovalRulesEngine.evaluateRules(expenseData, employee);

    // Store relative path for receipt
    const receiptUrl = receiptPath ? receiptPath.replace(/\\/g, '/').replace('backend/', '') : null;
    
    // Insert expense with rule-determined status
    const [result] = await pool.execute(
      `INSERT INTO expenses 
       (employee_id, category, amount, currency, converted_amount, receipt_url, description, merchant, expense_date, status, current_approver_role) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id, 
        category, 
        finalAmount, 
        finalCurrency, 
        convertedAmount, 
        receiptUrl, 
        description, 
        finalMerchant, 
        finalDate,
        ruleResult.status,
        ruleResult.current_approver_role
      ]
    );

    const expenseId = result.insertId;

    // Create initial approval record (Submitted)
    await pool.execute(
      'INSERT INTO approvals (expense_id, approver_id, role, action, comments) VALUES (?, ?, ?, ?, ?)',
      [expenseId, req.user.id, 'Employee', 'Submitted', 'Expense submitted by employee']
    );

    // If auto-approved, create auto-approval records for skipped roles
    if (ruleResult.auto_approve && ruleResult.skip_roles.length > 0) {
      for (const role of ruleResult.skip_roles) {
        const [skippedUsers] = await pool.execute('SELECT id FROM users WHERE role = ? LIMIT 1', [role]);
        if (skippedUsers.length > 0) {
          await pool.execute(
            'INSERT INTO approvals (expense_id, approver_id, role, action, comments) VALUES (?, ?, ?, ?, ?)',
            [expenseId, skippedUsers[0].id, role, 'Auto-Approved', `Auto-approved by rule: ${ruleResult.rule_triggered}`]
          );
        }
      }
    }

    // Get next approver and notify
    let nextApproverId = null;
    if (ruleResult.current_approver_role) {
      const [approvers] = await pool.execute(
        'SELECT id FROM users WHERE role = ? LIMIT 1',
        [ruleResult.current_approver_role]
      );
      if (approvers.length > 0) {
        nextApproverId = approvers[0].id;
      } else if (ruleResult.current_approver_role === 'Manager' && employee.manager_id) {
        nextApproverId = employee.manager_id;
      }
    }

    if (nextApproverId) {
      await notifyUser(
        nextApproverId,
        'expense_submitted',
        'New Expense Submitted',
        `A new expense of ${finalAmount} ${finalCurrency} (${category}) has been submitted and requires your approval.`,
        expenseId
      );
    }

    // Log activity
    await logActivity(
      'expense_submitted',
      req.user.id,
      expenseId,
      {
        amount: finalAmount,
        currency: finalCurrency,
        status: ruleResult.status,
        rule_triggered: ruleResult.rule_triggered
      },
      req.ip
    );

    // Get full expense details for response
    const [expenses] = await pool.execute(
      `SELECT e.*, u.name as employee_name, u.email as employee_email
       FROM expenses e
       JOIN users u ON e.employee_id = u.id
       WHERE e.id = ?`,
      [expenseId]
    );

    res.status(201).json({
      message: 'Expense submitted successfully',
      expense: expenses[0],
      extracted_data: extractedData,
      rule_applied: ruleResult.rule_triggered
    });
  } catch (error) {
    console.error('Expense submission error:', error);
    res.status(500).json({ error: 'Failed to submit expense', details: error.message });
  }
});

// GET /expenses - Get all expenses (with filters based on role)
router.get('/', authenticate, async (req, res) => {
  try {
    let query = `
      SELECT e.*, u.name as employee_name, u.email as employee_email
      FROM expenses e
      JOIN users u ON e.employee_id = u.id
    `;
    const params = [];

    // Role-based filtering
    if (req.user.role === 'Employee') {
      query += ' WHERE e.employee_id = ?';
      params.push(req.user.id);
    } else if (req.user.role === 'Manager') {
      query += ' WHERE u.manager_id = ? OR e.employee_id = ?';
      params.push(req.user.id, req.user.id);
    } else if (req.user.role === 'Finance' || req.user.role === 'Director' || req.user.role === 'Admin') {
      // Can see all expenses
    } else {
      query += ' WHERE e.employee_id = ?';
      params.push(req.user.id);
    }

    // Status filter - support multiple status values
    if (req.query.status) {
      query += params.length > 0 ? ' AND' : ' WHERE';
      
      // Support comma-separated statuses or single status
      const statuses = req.query.status.split(',').map(s => s.trim());
      if (statuses.length === 1) {
        query += ' e.status = ?';
        params.push(statuses[0]);
      } else {
        query += ` e.status IN (${statuses.map(() => '?').join(',')})`;
        params.push(...statuses);
      }
    }
    
    // Support status aliases for convenience
    if (req.query.status_alias) {
      query += params.length > 0 ? ' AND' : ' WHERE';
      const alias = req.query.status_alias;
      if (alias === 'pending_manager') {
        query += ' e.status = ?';
        params.push('Pending_Manager');
      } else if (alias === 'pending_finance') {
        query += ' e.status = ?';
        params.push('Pending_Finance');
      } else if (alias === 'pending_director') {
        query += ' e.status = ?';
        params.push('Pending_Director');
      } else if (alias === 'pending') {
        query += ' e.status IN (?, ?, ?)';
        params.push('Pending_Manager', 'Pending_Finance', 'Pending_Director');
      }
    }

    query += ' ORDER BY e.created_at DESC';

    // Add limit if specified
    if (req.query.limit) {
      const limit = parseInt(req.query.limit);
      if (!isNaN(limit) && limit > 0) {
        query += ` LIMIT ${limit}`;
      }
    }

    const [expenses] = await pool.execute(query, params);

    res.json({ expenses });
  } catch (error) {
    console.error('Error fetching expenses:', error);
    res.status(500).json({ error: 'Failed to fetch expenses' });
  }
});

// GET /expenses/:id - Get single expense
router.get('/:id', authenticate, async (req, res) => {
  try {
    const [expenses] = await pool.execute(
      `SELECT e.*, u.name as employee_name, u.email as employee_email, u.department
       FROM expenses e
       JOIN users u ON e.employee_id = u.id
       WHERE e.id = ?`,
      [req.params.id]
    );

    if (expenses.length === 0) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    const expense = expenses[0];

    // Check permissions
    if (req.user.role === 'Employee' && expense.employee_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Get approval history
    const [approvals] = await pool.execute(
      `SELECT a.*, u.name as approver_name, u.role as approver_role
       FROM approvals a
       JOIN users u ON a.approver_id = u.id
       WHERE a.expense_id = ?
       ORDER BY a.timestamp ASC`,
      [req.params.id]
    );

    res.json({ expense, approvals });
  } catch (error) {
    console.error('Error fetching expense:', error);
    res.status(500).json({ error: 'Failed to fetch expense' });
  }
});

// PUT /expenses/:id/approve - Approve or reject expense
router.put('/:id/approve', authenticate, async (req, res) => {
  try {
    const { action, comments } = req.body;
    const expenseId = req.params.id;

    if (!['Approve', 'Reject'].includes(action)) {
      return res.status(400).json({ error: 'Invalid action. Must be Approve or Reject' });
    }

    // Get expense with employee details
    const [expenses] = await pool.execute(
      `SELECT e.*, u.department, u.manager_id 
       FROM expenses e 
       JOIN users u ON e.employee_id = u.id 
       WHERE e.id = ?`,
      [expenseId]
    );
    
    if (expenses.length === 0) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    const expense = expenses[0];

    // Check permissions based on current_approver_role
    if (expense.current_approver_role !== req.user.role && req.user.role !== 'Admin') {
      return res.status(403).json({ 
        error: `Only ${expense.current_approver_role} can ${action.toLowerCase()} this expense` 
      });
    }

    // Additional role-based checks
    if (req.user.role === 'Manager') {
      // Manager can only approve expenses from their direct reports
      if (expense.manager_id !== req.user.id && req.user.role !== 'Admin') {
        return res.status(403).json({ error: 'You can only approve expenses from your direct reports' });
      }
    }

    const result = await processApproval(expenseId, req.user.id, action, comments);

    // Get updated expense with approvals
    const [updatedExpenses] = await pool.execute(
      `SELECT e.*, u.name as employee_name, u.email as employee_email
       FROM expenses e
       JOIN users u ON e.employee_id = u.id
       WHERE e.id = ?`,
      [expenseId]
    );

    const [approvals] = await pool.execute(
      `SELECT a.*, u.name as approver_name, u.role as approver_role
       FROM approvals a
       JOIN users u ON a.approver_id = u.id
       WHERE a.expense_id = ?
       ORDER BY a.timestamp ASC`,
      [expenseId]
    );

    res.json({ 
      message: `Expense ${action.toLowerCase()}d successfully`,
      expense: updatedExpenses[0],
      approvals: approvals,
      status: result.status,
      current_approver_role: result.current_approver_role
    });
  } catch (error) {
    console.error('Approval error:', error);
    res.status(500).json({ error: error.message || 'Failed to process approval' });
  }
});

// PUT /expenses/:id/reimburse - Mark expense as reimbursed (Finance only)
router.put('/:id/reimburse', authenticate, async (req, res) => {
  // Check if user is Finance or Admin
  if (req.user.role !== 'Finance' && req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Only Finance can reimburse expenses' });
  }
  try {
    const expenseId = req.params.id;

    const [expenses] = await pool.execute('SELECT * FROM expenses WHERE id = ?', [expenseId]);
    if (expenses.length === 0) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    if (expenses[0].status !== 'Finance_Approved') {
      return res.status(400).json({ error: 'Expense must be approved by finance before reimbursement' });
    }

    await pool.execute('UPDATE expenses SET status = ? WHERE id = ?', ['Reimbursed', expenseId]);

    await notifyUser(
      expenses[0].employee_id,
      'expense_reimbursed',
      'Expense Reimbursed',
      `Your expense of ${expenses[0].amount} ${expenses[0].currency} has been reimbursed.`,
      expenseId
    );

    await logActivity('expense_reimbursed', req.user.id, expenseId, null, req.ip);

    res.json({ message: 'Expense marked as reimbursed' });
  } catch (error) {
    console.error('Reimbursement error:', error);
    res.status(500).json({ error: 'Failed to mark expense as reimbursed' });
  }
});

// POST /expenses/ocr - OCR endpoint for receipt processing
router.post('/ocr', authenticate, upload.single('receipt'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No receipt file provided' });
    }

    const extractedData = await extractReceiptData(req.file.path);

    // Clean up file
    fs.unlinkSync(req.file.path);

    res.json({ extracted_data: extractedData });
  } catch (error) {
    console.error('OCR error:', error);
    res.status(500).json({ error: 'Failed to process receipt' });
  }
});

module.exports = router;

