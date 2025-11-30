import { Outlet, Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  HomeIcon,
  PlusCircleIcon,
  CheckCircleIcon,
  CurrencyDollarIcon,
  UserIcon,
  ChartBarIcon,
  ViewColumnsIcon,
  ArrowRightOnRectangleIcon
} from '@heroicons/react/24/outline'

const Layout = () => {
  const { user, logout } = useAuth()
  const location = useLocation()

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: HomeIcon },
    { name: 'New Expense', href: '/expense/new', icon: PlusCircleIcon },
    { name: 'Approvals', href: '/approvals', icon: CheckCircleIcon },
    { name: 'Finance', href: '/finance', icon: CurrencyDollarIcon, roles: ['Finance', 'Admin'] },
    { name: 'Director', href: '/director', icon: UserIcon, roles: ['Director', 'Admin'] },
    { name: 'Kanban', href: '/kanban', icon: ViewColumnsIcon },
    { name: 'Analytics', href: '/analytics', icon: ChartBarIcon, roles: ['Manager', 'Finance', 'Director', 'Admin'] }
  ]

  const filteredNav = navigation.filter(item => {
    if (!item.roles) return true
    return item.roles.includes(user?.role)
  })

  return (
    <div className="min-h-screen bg-gradient-to-br from-coastal-50 via-shell-50 to-ocean-50">
      <div className="flex">
        {/* Sidebar */}
        <div className="w-64 bg-white/80 backdrop-blur-sm border-r border-coastal-200 min-h-screen">
          <div className="p-6">
            <h1 className="text-2xl font-bold text-coastal-800 mb-8">ExpenseFlow</h1>
            <nav className="space-y-2">
              {filteredNav.map((item) => {
                const Icon = item.icon
                const isActive = location.pathname === item.href
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                      isActive
                        ? 'bg-coastal-100 text-coastal-700 font-medium'
                        : 'text-coastal-600 hover:bg-coastal-50'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{item.name}</span>
                  </Link>
                )
              })}
            </nav>
          </div>
          <div className="absolute bottom-0 w-64 p-6 border-t border-coastal-200">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm font-medium text-coastal-800">{user?.name}</p>
                <p className="text-xs text-coastal-500">{user?.role}</p>
              </div>
            </div>
            <button
              onClick={logout}
              className="flex items-center space-x-2 w-full px-4 py-2 text-sm text-coastal-600 hover:bg-coastal-50 rounded-lg transition-colors"
            >
              <ArrowRightOnRectangleIcon className="w-5 h-5" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1">
          <Outlet />
        </div>
      </div>
    </div>
  )
}

export default Layout


