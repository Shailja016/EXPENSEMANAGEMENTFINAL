-- Expense Workflow Automation System Database Schema

CREATE DATABASE IF NOT EXISTS expense_workflow;
USE expense_workflow;

-- Users Table
CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('Employee', 'Manager', 'Finance', 'Director', 'Admin') NOT NULL DEFAULT 'Employee',
    department VARCHAR(100),
    manager_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (manager_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_email (email),
    INDEX idx_role (role)
);

-- Expenses Table
CREATE TABLE IF NOT EXISTS expenses (
    id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT NOT NULL,
    category VARCHAR(100) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(10) NOT NULL DEFAULT 'INR',
    converted_amount DECIMAL(10, 2) NOT NULL,
    receipt_url VARCHAR(500),
    description TEXT,
    merchant VARCHAR(255),
    expense_date DATE NOT NULL,
    status ENUM('Pending', 'Manager_Approved', 'Finance_Approved', 'Director_Approved', 'Rejected', 'Reimbursed') DEFAULT 'Pending',
    current_approver_role VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (employee_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_employee (employee_id),
    INDEX idx_status (status),
    INDEX idx_category (category)
);

-- Approvals Table (Tracks each approval stage)
CREATE TABLE IF NOT EXISTS approvals (
    id INT PRIMARY KEY AUTO_INCREMENT,
    expense_id INT NOT NULL,
    approver_id INT NOT NULL,
    role VARCHAR(50) NOT NULL,
    action ENUM('Approve', 'Reject') NOT NULL,
    comments TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (expense_id) REFERENCES expenses(id) ON DELETE CASCADE,
    FOREIGN KEY (approver_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_expense (expense_id),
    INDEX idx_approver (approver_id)
);

-- Logs Table (Audit trail)
CREATE TABLE IF NOT EXISTS logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    activity VARCHAR(255) NOT NULL,
    user_id INT,
    expense_id INT,
    details JSON,
    ip_address VARCHAR(45),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (expense_id) REFERENCES expenses(id) ON DELETE SET NULL,
    INDEX idx_user (user_id),
    INDEX idx_expense (expense_id),
    INDEX idx_timestamp (timestamp)
);

-- Rules Table (Configurable approval rules)
CREATE TABLE IF NOT EXISTS approval_rules (
    id INT PRIMARY KEY AUTO_INCREMENT,
    rule_name VARCHAR(255) NOT NULL,
    rule_type ENUM('amount_threshold', 'auto_approval', 'department_routing', 'category_routing') NOT NULL,
    condition JSON NOT NULL,
    action JSON NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_rule_type (rule_type),
    INDEX idx_active (is_active)
);

-- Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    expense_id INT,
    type VARCHAR(100) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (expense_id) REFERENCES expenses(id) ON DELETE CASCADE,
    INDEX idx_user (user_id),
    INDEX idx_read (is_read)
);

-- Insert default admin user (password: admin123 - should be hashed in production)
-- Password hash for 'admin123' using bcrypt (rounds: 10)
INSERT INTO users (name, email, password, role) VALUES 
('Admin User', 'admin@expense.com', '$2b$10$rOzJqZqZqZqZqZqZqZqZqOqZqZqZqZqZqZqZqZqZqZqZqZqZqZq', 'Admin');

-- Insert sample users for testing
INSERT INTO users (name, email, password, role, department, manager_id) VALUES 
('John Employee', 'employee@expense.com', '$2b$10$rOzJqZqZqZqZqZqZqZqZqOqZqZqZqZqZqZqZqZqZqZqZqZqZqZqZq', 'Employee', 'Engineering', NULL),
('Jane Manager', 'manager@expense.com', '$2b$10$rOzJqZqZqZqZqZqZqZqZqOqZqZqZqZqZqZqZqZqZqZqZqZqZqZqZq', 'Manager', 'Engineering', NULL),
('Bob Finance', 'finance@expense.com', '$2b$10$rOzJqZqZqZqZqZqZqZqZqOqZqZqZqZqZqZqZqZqZqZqZqZqZqZqZq', 'Finance', 'Finance', NULL),
('Alice Director', 'director@expense.com', '$2b$10$rOzJqZqZqZqZqZqZqZqZqOqZqZqZqZqZqZqZqZqZqZqZqZqZqZqZq', 'Director', 'Executive', NULL);

-- Update manager_id for employee
UPDATE users SET manager_id = (SELECT id FROM users WHERE email = 'manager@expense.com' LIMIT 1) WHERE email = 'employee@expense.com';

-- Insert default approval rules
INSERT INTO approval_rules (rule_name, rule_type, condition, action) VALUES 
('Auto Approve Low Amount', 'auto_approval', '{"max_amount": 1000, "currency": "INR"}', '{"auto_approve": true, "skip_to": "Finance"}'),
('High Value Director Review', 'amount_threshold', '{"min_amount": 50000, "currency": "INR"}', '{"require_director": true}'),
('Department Routing', 'department_routing', '{"department": "Engineering"}', '{"manager_role": "Manager"}');

