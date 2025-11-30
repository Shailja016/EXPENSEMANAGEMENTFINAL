import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import PrivateRoute from './components/PrivateRoute'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import ExpenseSubmission from './pages/ExpenseSubmission'
import ApprovalPage from './pages/ApprovalPage'
import FinancePage from './pages/FinancePage'
import DirectorPage from './pages/DirectorPage'
import KanbanBoard from './pages/KanbanBoard'
import AnalyticsDashboard from './pages/AnalyticsDashboard'
import Layout from './components/Layout'

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <PrivateRoute>
                <Layout />
              </PrivateRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="expense/new" element={<ExpenseSubmission />} />
            <Route path="approvals" element={<ApprovalPage />} />
            <Route path="finance" element={<FinancePage />} />
            <Route path="director" element={<DirectorPage />} />
            <Route path="kanban" element={<KanbanBoard />} />
            <Route path="analytics" element={<AnalyticsDashboard />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  )
}

export default App

