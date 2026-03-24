import { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import axios from 'axios'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard.jsx'
import Users from './pages/Users.jsx'
import Categories from './pages/Categories'
import BusinessCategories from './pages/BusinessCategories'
import Businesses from './pages/Businesses'
import Products from './pages/Products'
import Orders from './pages/Orders'
import Locations from './pages/Locations-FreeMap'
import Banners from './pages/Banners'
import Layout from './components/Layout.jsx'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { LocationProvider } from './contexts/LocationContext'

function ProtectedRoute({ children }) {
  
  const { isAuthenticated, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
            <div className="w-8 h-8 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Verifying Authentication</h2>
          <p className="text-gray-600">Please wait while we check your credentials...</p>
        </div>
      </div>
    )
  }

  return isAuthenticated ? children : <Navigate to="/login" replace />
}

function App() {
  useEffect(() => {
    const checkBackendConnection = async () => {
      const backendUrl = 'http://localhost:3004'
      console.log('🔍 Checking backend connection...')
      console.log(`📡 Backend URL: ${backendUrl}`)
      
      try {
        const response = await axios.get(`${backendUrl}/health`, {
          timeout: 5000
        })
        console.log('✅ Backend Connected Successfully!')
        console.log('📊 Backend Status:', response.data)
      } catch (error) {
        console.error('❌ Backend Connection Failed!')
        console.error('🔴 Error Details:', {
          message: error.message,
          code: error.code,
          url: error.config?.url,
          status: error.response?.status,
          statusText: error.response?.statusText
        })
        console.warn('⚠️ Admin Panel may not function properly without backend connection')
      }
    }

    checkBackendConnection()
  }, [])

  return (
    <AuthProvider>
      <LocationProvider>
        <div>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }>
              <Route index element={<Dashboard />} />
              <Route path="users" element={<Users />} />
              <Route path="categories" element={<Categories />} />
              <Route path="business-categories" element={<BusinessCategories />} />
              <Route path="businesses" element={<Businesses />} />
              <Route path="products" element={<Products />} />
              <Route path="orders" element={<Orders />} />
              <Route path="locations" element={<Locations />} />
              <Route path="banners" element={<Banners />} />
            </Route>
            {/* Catch-all route for unauthenticated users */}
            <Route path="*" element={
              <ProtectedRoute>
                <Navigate to="/" replace />
              </ProtectedRoute>
            } />
          </Routes>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#363636',
                color: '#fff',
              },
              success: {
                duration: 3000,
                theme: {
                  primary: '#10B981',
                  secondary: '#fff',
                },
              },
            }}
          />
        </div>
      </LocationProvider>
    </AuthProvider>
  )
}

export default App
