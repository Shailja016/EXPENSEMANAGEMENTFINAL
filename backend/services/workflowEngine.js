const pool = require('../config/database');
const { notifyUser } = require('../utils/notifications');
const ApprovalRulesEngine = require('./approvalRulesEngine');

const evaluateRules = async (expense) => {
  try {
    const [rules] = await pool.execute(
      'SELECT * FROM approval_rules WHERE is_active = TRUE'
    );

    let autoApprove = false;
    let skipToRole = null;
    let requireDirector = false;

    for (const rule of rules) {
      const condition = rule.condition;
      const action = rule.action;

      switch (rule.rule_type) {
        case 'auto_approval':
          if (condition.max_amount && expense.converted_amount <= condition.max_amount) {
            autoApprove = true;
            skipToRole = action.skip_to || null;
          }
          break;

        case 'amount_threshold':
          if (condition.min_amount && expense.converted_amount >= condition.min_amount) {
            requireDirector = true;
          }
          break;

        case 'department_routing':
          // Department-based routing logic
          break;
      }
    }

    return { autoApprove, skipToRole, requireDirector };
  } catch (error) {
    console.error('Error evaluating rules:', error);
    return { autoApprove: false, skipToRole: null, requireDirector: false };
  }
};

const getNextApprover = async (expense, currentStatus) => {
  try {
    const [expenseData] = await pool.execute(
      'SELECT e.*, u.department, u.manager_id FROM expenses e JOIN users u ON e.employee_id = u.id WHERE e.id = ?',
      [expense.id]
    );

    if (expenseData.length === 0) return null;

    const expenseInfo = expenseData[0];

    // Evaluate rules
    const rules = await evaluateRules(expenseInfo);

    if (rules.autoApprove && rules.skipToRole) {
      // Skip to Finance if auto-approved
      const [approvers] = await pool.execute(
        'SELECT id FROM users WHERE role = ? LIMIT 1',
        [rules.skipToRole]
      );
      return approvers.length > 0 ? approvers[0].id : null;
    }

    // Standard workflow: Employee -> Manager -> Finance -> Director
    if (currentStatus === 'Pending') {
      // Get employee's manager
      if (expenseInfo.manager_id) {
        return expenseInfo.manager_id;
      }
      // If no manager, get any manager
      const [managers] = await pool.execute(
        'SELECT id FROM users WHERE role = "Manager" LIMIT 1'
      );
      return managers.length > 0 ? managers[0].id : null;
    }

    if (currentStatus === 'Manager_Approved') {
      // Check if director approval is required
      if (rules.requireDirector && expenseInfo.converted_amount >= 50000) {
        const [directors] = await pool.execute(
          'SELECT id FROM users WHERE role = "Director" LIMIT 1'
        );
        return directors.length > 0 ? directors[0].id : null;
      }
      // Otherwise go to Finance
      const [finance] = await pool.execute(
        'SELECT id FROM users WHERE role = "Finance" LIMIT 1'
      );
      return finance.length > 0 ? finance[0].id : null;
    }

    if (currentStatus === 'Director_Approved') {
      const [finance] = await pool.execute(
        'SELECT id FROM users WHERE role = "Finance" LIMIT 1'
      );
      return finance.length > 0 ? finance[0].id : null;
    }

    return null;
  } catch (error) {
    console.error('Error getting next approver:', error);
    return null;
  }
};

const processApproval = async (expenseId, approverId, action, comments) => {
  try {
    // Get expense and approver info
    const [expenses] = await pool.execute(
      `SELECT e.*, u.department, u.manager_id 
       FROM expenses e 
       JOIN users u ON e.employee_id = u.id 
       WHERE e.id = ?`,
      [expenseId]
    );
    const [approvers] = await pool.execute('SELECT * FROM users WHERE id = ?', [approverId]);
    
    if (expenses.length === 0 || approvers.length === 0) {
      throw new Error('Expense or approver not found');
    }

    const expense = expenses[0];
    const approver = approvers[0];

    // Validate approver has permission
    if (expense.current_approver_role !== approver.role && approver.role !== 'Admin') {
      throw new Error(`Only ${expense.current_approver_role} can approve this expense`);
    }

    // Check for duplicate approval
    const [existingApprovals] = await pool.execute(
      'SELECT * FROM approvals WHERE expense_id = ? AND approver_id = ? AND action = ?',
      [expenseId, approverId, 'Approve']
    );
    if (existingApprovals.length > 0 && action === 'Approve') {
      throw new Error('You have already approved this expense');
    }

    // Record approval
    await pool.execute(
      'INSERT INTO approvals (expense_id, approver_id, role, action, comments) VALUES (?, ?, ?, ?, ?)',
      [expenseId, approverId, approver.role, action, comments || null]
    );

    let newStatus = expense.status;
    let newApproverRole = null;
    let nextApproverId = null;

    if (action === 'Reject') {
      newStatus = 'Rejected';
      newApproverRole = null;
      
      await pool.execute(
        'UPDATE expenses SET status = ?, current_approver_role = ? WHERE id = ?',
        [newStatus, newApproverRole, expenseId]
      );
      
      // Notify employee
      await notifyUser(
        expense.employee_id,
        'expense_rejected',
        'Expense Rejected',
        `Your expense of ${expense.amount} ${expense.currency} has been rejected by ${approver.name} (${approver.role}). Comments: ${comments || 'None'}`,
        expenseId
      );

      await pool.execute(
        'INSERT INTO logs (activity, user_id, expense_id, details) VALUES (?, ?, ?, ?)',
        ['expense_rejected', approverId, expenseId, JSON.stringify({ comments, approver_role: approver.role })]
      );

    } else {
      // Evaluate rules to determine next step
      const ruleResult = await ApprovalRulesEngine.evaluateAfterApproval(expense, approver.role);
      
      if (ruleResult) {
        newStatus = ruleResult.next_status;
        newApproverRole = ruleResult.next_approver_role;
      } else {
        // Default flow based on current approver role
        if (approver.role === 'Manager') {
          // Check if needs director (high-value)
          const needsDirector = parseFloat(expense.converted_amount) >= 50000;
          if (needsDirector) {
            newStatus = 'Pending_Director';
            newApproverRole = 'Director';
          } else {
            newStatus = 'Pending_Finance';
            newApproverRole = 'Finance';
          }
        } else if (approver.role === 'Director') {
          newStatus = 'Pending_Finance';
          newApproverRole = 'Finance';
        } else if (approver.role === 'Finance') {
          newStatus = 'Finance_Approved';
          newApproverRole = null;
        }
      }

      await pool.execute(
        'UPDATE expenses SET status = ?, current_approver_role = ? WHERE id = ?',
        [newStatus, newApproverRole, expenseId]
      );

      // Get next approver if not final
      if (newApproverRole) {
        if (newApproverRole === 'Manager') {
          const [employees] = await pool.execute('SELECT manager_id FROM users WHERE id = ?', [expense.employee_id]);
          if (employees.length > 0 && employees[0].manager_id) {
            nextApproverId = employees[0].manager_id;
          }
        } else {
          const [nextApprovers] = await pool.execute(
            'SELECT id FROM users WHERE role = ? LIMIT 1',
            [newApproverRole]
          );
          if (nextApprovers.length > 0) {
            nextApproverId = nextApprovers[0].id;
          }
        }

        if (nextApproverId) {
          await notifyUser(
            nextApproverId,
            'expense_pending_approval',
            'Expense Pending Approval',
            `A new expense of ${expense.amount} ${expense.currency} (${expense.category}) requires your approval.`,
            expenseId
          );
        }
      } else {
        // Final approval - notify employee
        await notifyUser(
          expense.employee_id,
          'expense_approved',
          'Expense Approved',
          `Your expense of ${expense.amount} ${expense.currency} has been approved and will be reimbursed soon.`,
          expenseId
        );
      }

      // Log approval with rule info
      await pool.execute(
        'INSERT INTO logs (activity, user_id, expense_id, details) VALUES (?, ?, ?, ?)',
        [
          'expense_approved',
          approverId,
          expenseId,
          JSON.stringify({
            approver_role: approver.role,
            new_status: newStatus,
            rule_triggered: ruleResult?.rule_triggered || null,
            comments
          })
        ]
      );
    }

    return { status: newStatus, current_approver_role: newApproverRole };
  } catch (error) {
    console.error('Error processing approval:', error);
    throw error;
  }
};

module.exports = { evaluateRules, getNextApprover, processApproval };

