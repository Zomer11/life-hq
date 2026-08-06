import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { AppProvider } from './context/AppContext'
import ProtectedRoute from './components/auth/ProtectedRoute'
import Layout from './components/layout/Layout'
import Login from './pages/Login'
import Register from './pages/Register'
import CommandCenter from './pages/CommandCenter'
import HQ from './pages/HQ'
import Today from './pages/Today'
import Body from './pages/Body'
import School from './pages/School'
import Log from './pages/Log'
import Insights from './pages/Insights'
import Dashboard from './pages/Dashboard'
import Transactions from './pages/Transactions'
import Goals from './pages/Goals'
import Budgets from './pages/Budgets'
import Analytics from './pages/Analytics'
import SettingsPage from './pages/SettingsPage'
import Work from './pages/Work'
import CalendarPage from './pages/Calendar'
import WealthLayout from './components/wealth/WealthLayout'

export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<CommandCenter />} />
              <Route path="/hq-classic" element={<HQ />} />
              <Route path="/today" element={<Today />} />
              <Route path="/work" element={<Work />} />
              <Route path="/calendar" element={<CalendarPage />} />
              <Route path="/body" element={<Body />} />
              <Route path="/school" element={<School />} />
              <Route path="/log" element={<Log />} />
              <Route path="/insights" element={<Insights />} />
              <Route path="/wealth" element={<WealthLayout />}>
                <Route index element={<Dashboard />} />
                <Route path="transactions" element={<Transactions />} />
                <Route path="goals" element={<Goals />} />
                <Route path="budgets" element={<Budgets />} />
                <Route path="analytics" element={<Analytics />} />
              </Route>
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/transactions" element={<Navigate to="/wealth/transactions" replace />} />
              <Route path="/goals" element={<Navigate to="/wealth/goals" replace />} />
              <Route path="/budgets" element={<Navigate to="/wealth/budgets" replace />} />
              <Route path="/analytics" element={<Navigate to="/wealth/analytics" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AppProvider>
    </AuthProvider>
  )
}
