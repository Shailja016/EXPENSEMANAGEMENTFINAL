const express = require('express');
const pool = require('../config/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// GET /analytics/dashboard - Get dashboard analytics
router.get('/dashboard', authenticate, async (req, res) => {
  try {
    let baseQuery = 'FROM expenses e';
    let whereClause = '';
    const params = [];

    // Role-based filtering
    if (req.user.role === 'Employee') {
      whereClause = 'WHERE e.employee_id = ?';
      params.push(req.user.id);
    } else if (req.user.role === 'Manager') {
      baseQuery = 'FROM expenses e JOIN users u ON e.employee_id = u.id';
      whereClause = 'WHERE u.manager_id = ?';
      params.push(req.user.id);
    }

    // Expense by category (Pie chart data)
    const categoryWhere = whereClause ? `${whereClause} AND` : 'WHERE';
    const [categoryData] = await pool.execute(
      `SELECT category, SUM(converted_amount) as total, COUNT(*) as count
       ${baseQuery}
       ${categoryWhere} e.status != 'Rejected'
       GROUP BY category`,
      params
    );

    // Approval rate over time (Line chart data)
    const dateFilter = whereClause ? `${whereClause} AND` : 'WHERE';
    const [approvalRateData] = await pool.execute(
      `SELECT 
        DATE(e.created_at) as date,
        COUNT(*) as total,
        SUM(CASE WHEN e.status IN ('Finance_Approved', 'Reimbursed', 'Manager_Approved', 'Director_Approved') THEN 1 ELSE 0 END) as approved,
        SUM(CASE WHEN e.status = 'Rejected' THEN 1 ELSE 0 END) as rejected
       ${baseQuery}
       ${dateFilter} e.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
       GROUP BY DATE(e.created_at)
       ORDER BY date ASC`,
      params
    );

    // Approved vs Rejected (Bar chart data)
    const [statusData] = await pool.execute(
      `SELECT 
        e.status,
        COUNT(*) as count,
        SUM(e.converted_amount) as total_amount
       ${baseQuery}
       ${whereClause}
       GROUP BY e.status`,
      params
    );

    // Pending approvals count (all pending statuses)
    const pendingWhere = whereClause ? `${whereClause} AND` : 'WHERE';
    const [pendingCount] = await pool.execute(
      `SELECT COUNT(*) as count 
       ${baseQuery}
       ${pendingWhere} e.status IN ('Pending', 'Pending_Manager', 'Pending_Finance', 'Pending_Director')`,
      params
    );

    // Total expenses this month
    const monthlyWhere = whereClause ? `${whereClause} AND` : 'WHERE';
    const [monthlyTotal] = await pool.execute(
      `SELECT SUM(e.converted_amount) as total 
       ${baseQuery}
       ${monthlyWhere} MONTH(e.created_at) = MONTH(NOW()) AND YEAR(e.created_at) = YEAR(NOW())`,
      params
    );

    // Recent expenses
    const [recentExpenses] = await pool.execute(
      `SELECT e.*, u.name as employee_name
       FROM expenses e
       JOIN users u ON e.employee_id = u.id
       ${whereClause}
       ORDER BY e.created_at DESC
       LIMIT 10`,
      params
    );

    // Summary stats
    const [summary] = await pool.execute(
      `SELECT 
        COUNT(*) as total_expenses,
        SUM(CASE WHEN e.status IN ('Finance_Approved', 'Reimbursed') THEN 1 ELSE 0 END) as approved_count,
        SUM(CASE WHEN e.status = 'Rejected' THEN 1 ELSE 0 END) as rejected_count,
        SUM(CASE WHEN e.status IN ('Pending', 'Pending_Manager', 'Pending_Finance', 'Pending_Director') THEN 1 ELSE 0 END) as pending_count,
        SUM(e.converted_amount) as total_amount
       ${baseQuery}
       ${whereClause}`,
      params
    );

    res.json({
      categoryData,
      approvalRateData,
      statusData,
      pendingCount: pendingCount[0].count,
      monthlyTotal: monthlyTotal[0].total || 0,
      recentExpenses,
      summary: summary[0] || {}
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

// GET /analytics/summary - Quick summary endpoint
router.get('/summary', authenticate, async (req, res) => {
  try {
    let whereClause = '';
    const params = [];

    if (req.user.role === 'Employee') {
      whereClause = 'WHERE employee_id = ?';
      params.push(req.user.id);
    } else if (req.user.role === 'Manager') {
      whereClause = 'WHERE employee_id IN (SELECT id FROM users WHERE manager_id = ?)';
      params.push(req.user.id);
    }

    const [summary] = await pool.execute(
      `SELECT 
        COUNT(*) as total_expenses,
        SUM(CASE WHEN status IN ('Pending', 'Pending_Manager', 'Pending_Finance', 'Pending_Director') THEN 1 ELSE 0 END) as pending_count,
        SUM(CASE WHEN status IN ('Finance_Approved', 'Reimbursed') THEN 1 ELSE 0 END) as approved_count,
        SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) as rejected_count,
        SUM(converted_amount) as total_amount
       FROM expenses
       ${whereClause}`,
      params
    );

    res.json(summary[0] || {});
  } catch (error) {
    console.error('Summary error:', error);
    res.status(500).json({ error: 'Failed to fetch summary' });
  }
});

module.exports = router;
