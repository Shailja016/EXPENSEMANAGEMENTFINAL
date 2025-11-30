import { useState, useEffect } from 'react'
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd'
import axios from 'axios'

const KanbanBoard = () => {
  const [expenses, setExpenses] = useState({
    Pending: [],
    Manager_Approved: [],
    Finance_Approved: [],
    Director_Approved: [],
    Rejected: [],
    Reimbursed: []
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchExpenses()
  }, [])

  const fetchExpenses = async () => {
    try {
      // Use kanban endpoint for better performance
      const response = await axios.get('http://localhost:5000/api/expenses/kanban')
      const kanbanData = response.data.kanban || {}
      
      // Map to our state structure
      setExpenses({
        Pending: kanbanData.Pending || [],
        Approved: kanbanData.Approved || [],
        Rejected: kanbanData.Rejected || []
      })
    } catch (error) {
      console.error('Error fetching kanban data:', error)
      // Fallback to regular expenses endpoint
      try {
        const fallback = await axios.get('http://localhost:5000/api/expenses')
        const allExpenses = fallback.data.expenses || []
        
        const grouped = {
          Pending: [],
          Approved: [],
          Rejected: []
        }

        allExpenses.forEach(expense => {
          if (expense.status === 'Rejected') {
            grouped.Rejected.push(expense)
          } else if (['Finance_Approved', 'Reimbursed', 'Manager_Approved', 'Director_Approved'].includes(expense.status)) {
            grouped.Approved.push(expense)
          } else {
            grouped.Pending.push(expense)
          }
        })

        setExpenses(grouped)
      } catch (fallbackError) {
        console.error('Fallback fetch also failed:', fallbackError)
      }
    } finally {
      setLoading(false)
    }
  }

  // Poll for updates every 5 seconds
  useEffect(() => {
    const interval = setInterval(fetchExpenses, 5000)
    return () => clearInterval(interval)
  }, [])

  const onDragEnd = (result) => {
    const { destination, source, draggableId } = result

    if (!destination) return

    if (destination.droppableId === source.droppableId) return

    // Note: In a real app, you'd update the status via API
    // For now, we'll just update the UI
    const expense = expenses[source.droppableId].find(e => e.id.toString() === draggableId)
    if (!expense) return

    const newExpenses = { ...expenses }
    newExpenses[source.droppableId] = newExpenses[source.droppableId].filter(e => e.id.toString() !== draggableId)
    newExpenses[destination.droppableId] = [...newExpenses[destination.droppableId], expense]

    setExpenses(newExpenses)
  }

  const getStatusColor = (status) => {
    const colors = {
      Pending: 'bg-yellow-100 border-yellow-300 text-yellow-800',
      Manager_Approved: 'bg-blue-100 border-blue-300 text-blue-800',
      Finance_Approved: 'bg-green-100 border-green-300 text-green-800',
      Director_Approved: 'bg-purple-100 border-purple-300 text-purple-800',
      Rejected: 'bg-red-100 border-red-300 text-red-800',
      Reimbursed: 'bg-emerald-100 border-emerald-300 text-emerald-800'
    }
    return colors[status] || 'bg-coastal-100 border-coastal-300 text-coastal-800'
  }

  const getStatusLabel = (status) => {
    const labels = {
      Pending: 'Pending',
      Manager_Approved: 'Manager Approved',
      Finance_Approved: 'Finance Approved',
      Director_Approved: 'Director Approved',
      Rejected: 'Rejected',
      Reimbursed: 'Reimbursed'
    }
    return labels[status] || status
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
      <h1 className="text-3xl font-bold text-coastal-800 mb-6">Expense Kanban Board</h1>

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.entries(expenses).map(([status, statusExpenses]) => (
            <Droppable key={status} droppableId={status}>
              {(provided, snapshot) => (
                <div
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  className={`bg-white/80 backdrop-blur-sm rounded-xl p-4 border-2 ${
                    snapshot.isDraggingOver ? 'border-coastal-400' : 'border-coastal-200'
                  } min-h-[500px]`}
                >
                  <div className={`mb-4 p-2 rounded-lg text-center font-semibold text-sm ${getStatusColor(status)}`}>
                    {getStatusLabel(status)}
                    <span className="ml-2 text-xs">({statusExpenses.length})</span>
                  </div>

                  <div className="space-y-3">
                    {statusExpenses.map((expense, index) => (
                      <Draggable
                        key={expense.id}
                        draggableId={expense.id.toString()}
                        index={index}
                      >
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            className={`bg-white rounded-lg p-4 border border-coastal-200 shadow-sm ${
                              snapshot.isDragging ? 'shadow-lg' : ''
                            }`}
                          >
                            <div className="mb-2">
                              <h3 className="font-semibold text-coastal-800 text-sm">{expense.category}</h3>
                              <p className="text-xs text-coastal-600 mt-1">{expense.employee_name}</p>
                            </div>
                            <p className="text-xs text-coastal-700 mb-2 line-clamp-2">
                              {expense.description || 'No description'}
                            </p>
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-coastal-800 text-sm">
                                {expense.amount} {expense.currency}
                              </span>
                              <span className="text-xs text-coastal-500">
                                ₹{parseFloat(expense.converted_amount).toLocaleString()}
                              </span>
                            </div>
                            <p className="text-xs text-coastal-500 mt-2">{expense.expense_date}</p>
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                </div>
              )}
            </Droppable>
          ))}
        </div>
      </DragDropContext>
    </div>
  )
}

export default KanbanBoard

