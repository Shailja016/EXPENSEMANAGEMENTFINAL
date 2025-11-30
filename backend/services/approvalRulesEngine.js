const pool = require('../config/database');
const { logActivity } = require('../utils/logger');

/**
 * Comprehensive Approval Rules Engine
 * Evaluates rules in order: auto_approval → department/category routing → amount_threshold
 */
class ApprovalRulesEngine {
  /**
   * Evaluate all active rules for an expense
   * @param {Object} expense - Expense object with converted_amount, category, etc.
   * @param {Object} employee - Employee user object with department, manager_id
   * @returns {Object} { status, current_approver_role, rule_triggered, skip_roles }
   */
  static async evaluateRules(expense, employee) {
    try {
      const [rules] = await pool.execute(
        'SELECT * FROM approval_rules WHERE is_active = TRUE ORDER BY id ASC'
      );

      let result = {
        status: 'Pending',
        current_approver_role: 'Manager',
        rule_triggered: null,
        skip_roles: [],
        auto_approve: false
      };

      for (const rule of rules) {
        const condition = typeof rule.condition === 'string' 
          ? JSON.parse(rule.condition) 
          : rule.condition;
        const action = typeof rule.action === 'string' 
          ? JSON.parse(rule.action) 
          : rule.action;

        // 1. Auto-approval rules (highest priority)
        if (rule.rule_type === 'auto_approval') {
          if (this.checkAutoApprovalCondition(condition, expense)) {
            result.auto_approve = true;
            result.rule_triggered = rule.rule_name;
            
            if (action.skip_to) {
              result.skip_roles = ['Manager'];
              if (action.skip_to === 'Finance') {
                result.status = 'Pending_Finance';
                result.current_approver_role = 'Finance';
              } else if (action.skip_to === 'Director') {
                result.status = 'Pending_Director';
                result.current_approver_role = 'Director';
              }
            } else {
              result.status = 'Finance_Approved';
              result.current_approver_role = null;
            }
            
            // Log rule trigger
            await logActivity(
              'rule_triggered',
              employee.id,
              expense.id,
              { rule_name: rule.rule_name, rule_type: 'auto_approval' },
              null
            );
            
            return result; // Auto-approval stops further evaluation
          }
        }

        // 2. Department routing
        if (rule.rule_type === 'department_routing') {
          if (this.checkDepartmentRouting(condition, employee)) {
            if (action.manager_role) {
              result.current_approver_role = action.manager_role;
              result.rule_triggered = rule.rule_name;
            }
          }
        }

        // 3. Category routing
        if (rule.rule_type === 'category_routing') {
          if (this.checkCategoryRouting(condition, expense)) {
            if (action.manager_role) {
              result.current_approver_role = action.manager_role;
              result.rule_triggered = rule.rule_name;
            }
          }
        }

        // 4. Amount threshold (requires director)
        if (rule.rule_type === 'amount_threshold') {
          if (this.checkAmountThreshold(condition, expense)) {
            if (action.require_director) {
              result.rule_triggered = rule.rule_name;
              // This will be checked after manager approval
              result.requires_director = true;
            }
          }
        }
      }

      // Default: Pending_Manager
      if (result.status === 'Pending') {
        result.status = 'Pending_Manager';
      }

      return result;
    } catch (error) {
      console.error('Error evaluating rules:', error);
      // Default fallback
      return {
        status: 'Pending_Manager',
        current_approver_role: 'Manager',
        rule_triggered: null,
        skip_roles: [],
        auto_approve: false
      };
    }
  }

  static checkAutoApprovalCondition(condition, expense) {
    if (condition.max_amount && expense.converted_amount <= condition.max_amount) {
      if (condition.currency) {
        // Check currency match if specified
        return expense.currency === condition.currency || 
               (condition.currency === 'INR' && !expense.currency);
      }
      return true;
    }
    return false;
  }

  static checkDepartmentRouting(condition, employee) {
    if (condition.department && employee.department) {
      return employee.department === condition.department;
    }
    return false;
  }

  static checkCategoryRouting(condition, expense) {
    if (condition.category && expense.category) {
      return expense.category === condition.category;
    }
    return false;
  }

  static checkAmountThreshold(condition, expense) {
    if (condition.min_amount && expense.converted_amount >= condition.min_amount) {
      if (condition.currency) {
        return expense.currency === condition.currency || 
               (condition.currency === 'INR' && !expense.currency);
      }
      return true;
    }
    return false;
  }

  /**
   * Evaluate rules after an approval to determine next step
   */
  static async evaluateAfterApproval(expense, approverRole) {
    try {
      const [rules] = await pool.execute(
        'SELECT * FROM approval_rules WHERE is_active = TRUE AND rule_type = ?',
        ['amount_threshold']
      );

      for (const rule of rules) {
        const condition = typeof rule.condition === 'string' 
          ? JSON.parse(rule.condition) 
          : rule.condition;
        const action = typeof rule.action === 'string' 
          ? JSON.parse(rule.action) 
          : rule.action;

        if (this.checkAmountThreshold(condition, expense) && action.require_director) {
          // Manager approved, but needs director review
          if (approverRole === 'Manager' && expense.status === 'Manager_Approved') {
            return {
              next_status: 'Pending_Director',
              next_approver_role: 'Director',
              rule_triggered: rule.rule_name
            };
          }
        }
      }

      // Default flow after manager approval
      if (approverRole === 'Manager') {
        return {
          next_status: 'Pending_Finance',
          next_approver_role: 'Finance',
          rule_triggered: null
        };
      }

      // After director approval
      if (approverRole === 'Director') {
        return {
          next_status: 'Pending_Finance',
          next_approver_role: 'Finance',
          rule_triggered: null
        };
      }

      // After finance approval
      if (approverRole === 'Finance') {
        return {
          next_status: 'Finance_Approved',
          next_approver_role: null,
          rule_triggered: null
        };
      }

      return null;
    } catch (error) {
      console.error('Error evaluating after approval:', error);
      return null;
    }
  }
}

module.exports = ApprovalRulesEngine;




