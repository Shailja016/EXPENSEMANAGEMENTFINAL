import { useState, useEffect } from 'react'
import axios from 'axios'
import { CurrencyDollarIcon, CheckCircleIcon } from '@heroicons/react/24/outline'

const FinancePage = () => {
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('Pending_Finance')

  useEffect(() => {
    fetchExpenses()
  }, [filter])

  const fetchExpenses = async () => {
    try {
      const response = await axios.get(`http://localhost:5000/api/expenses?status=${filter}`)
      setExpenses(response.data.expenses || [])
    } catch (error) {
      console.error('Error fetching expenses:', error)
    } finally {
      setLoading(false)
    }
  }

  // Poll for updates
  useEffect(() => {
    const interval = setInterval(fetchExpenses, 5000)
    return () => clearInterval(interval)
  }, [filter])

  const handleApprove = async (id, action) => {
    try {
      await axios.put(`http://localhost:5000/api/expenses/${id}/approve`, {
        action,
        comments: ''
      })
      alert(`Expense ${action.toLowerCase()}d successfully`)
      await fetchExpenses()
    } catch (error) {
      alert(error.response?.data?.error || `Failed to ${action.toLowerCase()} expense`)
    }
  }

  const handleReimburse = async (id) => {
    try {
      await axios.put(`http://localhost:5000/api/expenses/${id}/reimburse`)
      alert('Expense marked as reimbursed')
      await fetchExpenses()
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to mark as reimbursed')
    }
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="text-coastal-600">Loading...</div>
      </div>
    )
  }

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-bold text-coastal-800">Finance & Reimbursement</h1>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="px-4 py-2 border border-coastal-300 rounded-lg focus:ring-2 focus:ring-coastal-500 outline-none"
        >
          <option value="Pending_Finance">Pending Finance Approval</option>
          <option value="Finance_Approved">Finance Approved (Ready for Reimbursement)</option>
          <option value="Reimbursed">Reimbursed</option>
        </select>
      </div>

      <div className="bg-white/80 backdrop-blur-sm rounded-xl border border-coastal-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-coastal-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-coastal-700 uppercase tracking-wider">
                  Employee
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-coastal-700 uppercase tracking-wider">
                  Category
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-coastal-700 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-coastal-700 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-coastal-700 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-coastal-700 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-coastal-200">
              {expenses.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-coastal-600">
                    No expenses found
                  </td>
                </tr>
              ) : (
                expenses.map((expense) => (
                  <tr key={expense.id} className="hover:bg-coastal-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <p className="text-sm font-medium text-coastal-800">{expense.employee_name}</p>
                        <p className="text-xs text-coastal-600">{expense.employee_email}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-coastal-700">{expense.category}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <p className="text-sm font-medium text-coastal-800">
                          {expense.amount} {expense.currency}
                        </p>
                        <p className="text-xs text-coastal-600">
                          ₹{parseFloat(expense.converted_amount).toLocaleString()}
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-coastal-600">
                      {expense.expense_date}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs rounded ${
                        expense.status === 'Reimbursed' ? 'bg-green-100 text-green-700' :
                        expense.status === 'Finance_Approved' ? 'bg-blue-100 text-blue-700' :
                        'bg-yellow-100 text-yellow-700'
                      }`}>
                        {expense.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {expense.status === 'Finance_Approved' && (
                        <button
                          onClick={() => handleReimburse(expense.id)}
                          className="flex items-center space-x-1 px-3 py-1 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                        >
                          <CurrencyDollarIcon className="w-4 h-4" />
                          <span>Reimburse</span>
                        </button>
                      )}
                      {expense.status === 'Reimbursed' && (
                        <span className="flex items-center space-x-1 text-green-600">
                          <CheckCircleIcon className="w-4 h-4" />
                          <span>Reimbursed</span>
                        </span>
                      )}
                      {expense.status === 'Pending_Finance' && (
                        <button
                          onClick={() => handleApprove(expense.id, 'Approve')}
                          className="flex items-center space-x-1 px-3 py-1 bg-coastal-600 text-white rounded-lg hover:bg-coastal-700 transition-colors"
                        >
                          <CheckCircleIcon className="w-4 h-4" />
                          <span>Approve</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Summary */}
      {expenses.length > 0 && (
        <div className="mt-6 bg-coastal-50 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-coastal-800 mb-4">Summary</h2>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="text-sm text-coastal-600">Total Expenses</p>
              <p className="text-2xl font-bold text-coastal-800">{expenses.length}</p>
            </div>
            <div>
              <p className="text-sm text-coastal-600">Total Amount</p>
              <p className="text-2xl font-bold text-coastal-800">
                ₹{expenses.reduce((sum, e) => sum + parseFloat(e.converted_amount || 0), 0).toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-sm text-coastal-600">Average Amount</p>
              <p className="text-2xl font-bold text-coastal-800">
                ₹{Math.round(expenses.reduce((sum, e) => sum + parseFloat(e.converted_amount || 0), 0) / expenses.length).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default FinancePage

