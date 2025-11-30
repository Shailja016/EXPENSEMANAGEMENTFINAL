import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import axios from 'axios'
import { CheckCircleIcon, XCircleIcon, EyeIcon } from '@heroicons/react/24/outline'

const ApprovalPage = () => {
  const [searchParams] = useSearchParams()
  const expenseId = searchParams.get('expense')
  const [expenses, setExpenses] = useState([])
  const [selectedExpense, setSelectedExpense] = useState(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(null)
  const [comments, setComments] = useState('')

  useEffect(() => {
    fetchExpenses()
    if (expenseId) {
      fetchExpenseDetails(expenseId)
    }
  }, [expenseId])

  const fetchExpenses = async () => {
    try {
      // Fetch expenses pending manager approval
      const response = await axios.get('http://localhost:5000/api/expenses?status=Pending_Manager')
      setExpenses(response.data.expenses || [])
    } catch (error) {
      console.error('Error fetching expenses:', error)
    } finally {
      setLoading(false)
    }
  }

  // Poll for updates every 5 seconds
  useEffect(() => {
    const interval = setInterval(fetchExpenses, 5000)
    return () => clearInterval(interval)
  }, [])

  const fetchExpenseDetails = async (id) => {
    try {
      const response = await axios.get(`http://localhost:5000/api/expenses/${id}`)
      setSelectedExpense(response.data)
    } catch (error) {
      console.error('Error fetching expense details:', error)
    }
  }

  const handleApprove = async (id, action) => {
    setActionLoading(id)
    try {
      const response = await axios.put(`http://localhost:5000/api/expenses/${id}/approve`, {
        action,
        comments
      })
      setComments('')
      await fetchExpenses()
      if (selectedExpense?.expense.id === id) {
        await fetchExpenseDetails(id)
      }
      alert(`Expense ${action.toLowerCase()}d successfully. Status: ${response.data.status}`)
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to process approval')
    } finally {
      setActionLoading(null)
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
      <h1 className="text-3xl font-bold text-coastal-800 mb-6">Pending Approvals</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Expenses List */}
        <div className="lg:col-span-2 space-y-4">
          {expenses.length === 0 ? (
            <div className="bg-white/80 backdrop-blur-sm rounded-xl p-8 border border-coastal-200 text-center">
              <p className="text-coastal-600">No pending approvals</p>
            </div>
          ) : (
            expenses.map((expense) => (
              <div
                key={expense.id}
                className={`bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-coastal-200 shadow-sm cursor-pointer transition-all ${
                  selectedExpense?.expense.id === expense.id ? 'ring-2 ring-coastal-500' : 'hover:shadow-md'
                }`}
                onClick={() => fetchExpenseDetails(expense.id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-coastal-800">{expense.category}</h3>
                      <span className="px-2 py-1 bg-yellow-100 text-yellow-700 text-xs rounded">
                        {expense.status}
                      </span>
                    </div>
                    <p className="text-sm text-coastal-600 mb-2">{expense.employee_name}</p>
                    <p className="text-coastal-700 mb-2">{expense.description || 'No description'}</p>
                    <div className="flex items-center space-x-4 text-sm">
                      <span className="font-semibold text-coastal-800">
                        {expense.amount} {expense.currency}
                      </span>
                      <span className="text-coastal-600">
                        (₹{parseFloat(expense.converted_amount).toLocaleString()})
                      </span>
                      <span className="text-coastal-500">{expense.expense_date}</span>
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      fetchExpenseDetails(expense.id)
                    }}
                    className="ml-4 p-2 text-coastal-600 hover:bg-coastal-50 rounded-lg"
                  >
                    <EyeIcon className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Approval Panel */}
        <div className="lg:col-span-1">
          {selectedExpense ? (
            <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-coastal-200 shadow-sm sticky top-8">
              <h2 className="text-xl font-semibold text-coastal-800 mb-4">Review Expense</h2>
              
              <div className="space-y-4 mb-6">
                <div>
                  <p className="text-sm text-coastal-600">Employee</p>
                  <p className="font-medium text-coastal-800">{selectedExpense.expense.employee_name}</p>
                </div>
                <div>
                  <p className="text-sm text-coastal-600">Category</p>
                  <p className="font-medium text-coastal-800">{selectedExpense.expense.category}</p>
                </div>
                <div>
                  <p className="text-sm text-coastal-600">Amount</p>
                  <p className="font-medium text-coastal-800">
                    {selectedExpense.expense.amount} {selectedExpense.expense.currency}
                    <span className="text-coastal-600 ml-2">
                      (₹{parseFloat(selectedExpense.expense.converted_amount).toLocaleString()})
                    </span>
                  </p>
                </div>
                <div>
                  <p className="text-sm text-coastal-600">Merchant</p>
                  <p className="font-medium text-coastal-800">{selectedExpense.expense.merchant || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm text-coastal-600">Date</p>
                  <p className="font-medium text-coastal-800">{selectedExpense.expense.expense_date}</p>
                </div>
                <div>
                  <p className="text-sm text-coastal-600">Description</p>
                  <p className="font-medium text-coastal-800">{selectedExpense.expense.description || 'No description'}</p>
                </div>
                {selectedExpense.expense.receipt_url && (
                  <div>
                    <p className="text-sm text-coastal-600 mb-2">Receipt</p>
                    <img
                      src={`http://localhost:5000/uploads/${selectedExpense.expense.receipt_url}`}
                      alt="Receipt"
                      className="w-full rounded-lg border border-coastal-200"
                    />
                  </div>
                )}

                {/* Approval History */}
                {selectedExpense.approvals && selectedExpense.approvals.length > 0 && (
                  <div>
                    <p className="text-sm text-coastal-600 mb-2">Approval History</p>
                    <div className="space-y-2">
                      {selectedExpense.approvals.map((approval) => (
                        <div key={approval.id} className="p-2 bg-coastal-50 rounded text-xs">
                          <p className="font-medium">{approval.approver_name} ({approval.approver_role})</p>
                          <p className={approval.action === 'Approve' ? 'text-green-600' : 'text-red-600'}>
                            {approval.action} - {new Date(approval.timestamp).toLocaleString()}
                          </p>
                          {approval.comments && <p className="text-coastal-600 mt-1">{approval.comments}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-coastal-700 mb-2">
                  Comments (Optional)
                </label>
                <textarea
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-coastal-300 rounded-lg focus:ring-2 focus:ring-coastal-500 focus:border-transparent outline-none text-sm"
                  placeholder="Add comments..."
                />
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={() => handleApprove(selectedExpense.expense.id, 'Approve')}
                  disabled={actionLoading === selectedExpense.expense.id}
                  className="flex-1 flex items-center justify-center space-x-2 bg-green-600 text-white py-3 rounded-lg font-medium hover:bg-green-700 transition-colors disabled:opacity-50"
                >
                  <CheckCircleIcon className="w-5 h-5" />
                  <span>Approve</span>
                </button>
                <button
                  onClick={() => handleApprove(selectedExpense.expense.id, 'Reject')}
                  disabled={actionLoading === selectedExpense.expense.id}
                  className="flex-1 flex items-center justify-center space-x-2 bg-red-600 text-white py-3 rounded-lg font-medium hover:bg-red-700 transition-colors disabled:opacity-50"
                >
                  <XCircleIcon className="w-5 h-5" />
                  <span>Reject</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-coastal-200 text-center">
              <p className="text-coastal-600">Select an expense to review</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default ApprovalPage

