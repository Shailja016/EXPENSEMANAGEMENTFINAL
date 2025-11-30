import { useState, useEffect } from 'react'
import axios from 'axios'
import {
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts'

const AnalyticsDashboard = () => {
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAnalytics()
    // Poll for updates every 10 seconds
    const interval = setInterval(fetchAnalytics, 10000)
    return () => clearInterval(interval)
  }, [])

  const fetchAnalytics = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/analytics/dashboard')
      setAnalytics(response.data)
    } catch (error) {
      console.error('Error fetching analytics:', error)
    } finally {
      setLoading(false)
    }
  }

  const COLORS = ['#528a8a', '#6ba5a5', '#8fbfbf', '#b8d8d8', '#d9eaea', '#f0f7f7']

  if (loading) {
    return (
      <div className="p-8">
        <div className="text-coastal-600">Loading analytics...</div>
      </div>
    )
  }

  if (!analytics) {
    return (
      <div className="p-8">
        <div className="text-coastal-600">No analytics data available</div>
      </div>
    )
  }

  // Prepare line chart data
  const lineChartData = analytics.approvalRateData.map(item => ({
    date: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    approved: item.approved,
    rejected: item.rejected,
    total: item.total,
    approvalRate: item.total > 0 ? ((item.approved / item.total) * 100).toFixed(1) : 0
  }))

  // Prepare bar chart data
  const barChartData = analytics.statusData.map(item => ({
    status: item.status.replace('_', ' '),
    count: item.count,
    amount: parseFloat(item.total_amount || 0)
  }))

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-coastal-800 mb-6">Analytics Dashboard</h1>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-coastal-200">
          <p className="text-sm text-coastal-600 mb-2">Pending Approvals</p>
          <p className="text-3xl font-bold text-coastal-800">{analytics.pendingCount}</p>
        </div>
        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-coastal-200">
          <p className="text-sm text-coastal-600 mb-2">Monthly Total</p>
          <p className="text-3xl font-bold text-coastal-800">
            ₹{parseFloat(analytics.monthlyTotal || 0).toLocaleString()}
          </p>
        </div>
        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-coastal-200">
          <p className="text-sm text-coastal-600 mb-2">Total Expenses</p>
          <p className="text-3xl font-bold text-coastal-800">
            {analytics.statusData.reduce((sum, s) => sum + s.count, 0)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Pie Chart - Expense by Category */}
        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-coastal-200">
          <h2 className="text-xl font-semibold text-coastal-800 mb-4">Expense by Category</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={analytics.categoryData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="total"
              >
                {analytics.categoryData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => `₹${parseFloat(value).toLocaleString()}`} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Bar Chart - Approved vs Rejected */}
        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-coastal-200">
          <h2 className="text-xl font-semibold text-coastal-800 mb-4">Approved vs Rejected</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={barChartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="status" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="count" fill="#528a8a" name="Count" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Line Chart - Approval Rate Over Time */}
      <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-coastal-200 mb-6">
        <h2 className="text-xl font-semibold text-coastal-800 mb-4">Approval Rate Over Time</h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={lineChartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line
              type="monotone"
              dataKey="approvalRate"
              stroke="#528a8a"
              strokeWidth={2}
              name="Approval Rate (%)"
            />
            <Line
              type="monotone"
              dataKey="approved"
              stroke="#10b981"
              strokeWidth={2}
              name="Approved"
            />
            <Line
              type="monotone"
              dataKey="rejected"
              stroke="#ef4444"
              strokeWidth={2}
              name="Rejected"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Recent Expenses Table */}
      <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-coastal-200">
        <h2 className="text-xl font-semibold text-coastal-800 mb-4">Recent Expenses</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-coastal-50">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium text-coastal-700 uppercase">Employee</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-coastal-700 uppercase">Category</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-coastal-700 uppercase">Amount</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-coastal-700 uppercase">Status</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-coastal-700 uppercase">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-coastal-200">
              {analytics.recentExpenses.map((expense) => (
                <tr key={expense.id} className="hover:bg-coastal-50">
                  <td className="px-4 py-2 text-sm text-coastal-800">{expense.employee_name}</td>
                  <td className="px-4 py-2 text-sm text-coastal-700">{expense.category}</td>
                  <td className="px-4 py-2 text-sm font-medium text-coastal-800">
                    {expense.amount} {expense.currency}
                  </td>
                  <td className="px-4 py-2">
                    <span className={`px-2 py-1 text-xs rounded ${
                      expense.status === 'Rejected' ? 'bg-red-100 text-red-700' :
                      expense.status === 'Reimbursed' ? 'bg-green-100 text-green-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>
                      {expense.status}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-sm text-coastal-600">{expense.expense_date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default AnalyticsDashboard

