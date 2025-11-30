import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import {
  PlusCircleIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  CurrencyDollarIcon
} from '@heroicons/react/24/outline'

const Dashboard = () => {
  const { user } = useAuth()
  const [stats, setStats] = useState({
    pending: 0,
    approved: 0,
    rejected: 0,
    totalAmount: 0
  })
  const [recentExpenses, setRecentExpenses] = useState([])
  const [pendingApprovals, setPendingApprovals] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      // Use analytics summary for better performance
      const [expensesRes, summaryRes, approvalsRes] = await Promise.all([
        axios.get('http://localhost:5000/api/expenses?limit=10'),
        axios.get('http://localhost:5000/api/analytics/summary').catch(() => ({ data: {} })),
        user?.role !== 'Employee' 
          ? axios.get('http://localhost:5000/api/expenses?status_alias=pending').catch(() => ({ data: { expenses: [] } }))
          : Promise.resolve({ data: { expenses: [] } })
      ])

      const expenses = expensesRes.data.expenses || []
      const summary = summaryRes.data || {}
      
      // Calculate stats from summary or expenses
      const pending = summary.pending_count || expenses.filter(e => 
        ['Pending', 'Pending_Manager', 'Pending_Finance', 'Pending_Director'].includes(e.status)
      ).length
      const approved = summary.approved_count || expenses.filter(e => 
        ['Finance_Approved', 'Reimbursed', 'Manager_Approved', 'Director_Approved'].includes(e.status)
      ).length
      const rejected = summary.rejected_count || expenses.filter(e => e.status === 'Rejected').length
      const totalAmount = summary.total_amount || expenses
        .filter(e => e.status !== 'Rejected')
        .reduce((sum, e) => sum + parseFloat(e.converted_amount || 0), 0)

      setStats({ pending, approved, rejected, totalAmount })
      setRecentExpenses(expenses.slice(0, 5))
      setPendingApprovals(approvalsRes.data.expenses?.slice(0, 5) || [])
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  // Poll for updates every 10 seconds
  useEffect(() => {
    fetchDashboardData()
    const interval = setInterval(fetchDashboardData, 10000)
    return () => clearInterval(interval)
  }, [user])

  if (loading) {
    return (
      <div className="p-8">
        <div className="text-coastal-600">Loading...</div>
      </div>
    )
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-coastal-800 mb-2">Welcome back, {user?.name}!</h1>
        <p className="text-coastal-600">Here's what's happening with your expenses</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-coastal-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-coastal-600 mb-1">Pending</p>
              <p className="text-2xl font-bold text-coastal-800">{stats.pending}</p>
            </div>
            <ClockIcon className="w-10 h-10 text-coastal-400" />
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-coastal-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-coastal-600 mb-1">Approved</p>
              <p className="text-2xl font-bold text-green-600">{stats.approved}</p>
            </div>
            <CheckCircleIcon className="w-10 h-10 text-green-400" />
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-coastal-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-coastal-600 mb-1">Rejected</p>
              <p className="text-2xl font-bold text-red-600">{stats.rejected}</p>
            </div>
            <XCircleIcon className="w-10 h-10 text-red-400" />
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-coastal-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-coastal-600 mb-1">Total Amount</p>
              <p className="text-2xl font-bold text-coastal-800">₹{stats.totalAmount.toLocaleString()}</p>
            </div>
            <CurrencyDollarIcon className="w-10 h-10 text-coastal-400" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Expenses */}
        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-coastal-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-coastal-800">Recent Expenses</h2>
            <Link
              to="/expense/new"
              className="flex items-center space-x-2 text-coastal-600 hover:text-coastal-700 text-sm"
            >
              <PlusCircleIcon className="w-5 h-5" />
              <span>New Expense</span>
            </Link>
          </div>
          <div className="space-y-3">
            {recentExpenses.length === 0 ? (
              <p className="text-coastal-500 text-center py-4">No expenses yet</p>
            ) : (
              recentExpenses.map((expense) => (
                <div
                  key={expense.id}
                  className="flex items-center justify-between p-3 bg-coastal-50 rounded-lg"
                >
                  <div>
                    <p className="font-medium text-coastal-800">{expense.category}</p>
                    <p className="text-sm text-coastal-600">{expense.description || 'No description'}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-coastal-800">
                      {expense.amount} {expense.currency}
                    </p>
                    <span className={`text-xs px-2 py-1 rounded ${
                      expense.status === 'Pending' ? 'bg-yellow-100 text-yellow-700' :
                      expense.status === 'Rejected' ? 'bg-red-100 text-red-700' :
                      'bg-green-100 text-green-700'
                    }`}>
                      {expense.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Pending Approvals */}
        {user?.role !== 'Employee' && (
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-coastal-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-coastal-800">Pending Approvals</h2>
              <Link
                to="/approvals"
                className="text-coastal-600 hover:text-coastal-700 text-sm"
              >
                View all
              </Link>
            </div>
            <div className="space-y-3">
              {pendingApprovals.length === 0 ? (
                <p className="text-coastal-500 text-center py-4">No pending approvals</p>
              ) : (
                pendingApprovals.map((expense) => (
                  <div
                    key={expense.id}
                    className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg"
                  >
                    <div>
                      <p className="font-medium text-coastal-800">{expense.employee_name}</p>
                      <p className="text-sm text-coastal-600">{expense.category}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-coastal-800">
                        {expense.amount} {expense.currency}
                      </p>
                      <Link
                        to={`/approvals?expense=${expense.id}`}
                        className="text-xs text-coastal-600 hover:text-coastal-700"
                      >
                        Review →
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default Dashboard

