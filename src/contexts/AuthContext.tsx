import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'

interface Admin {
  id: number
  email: string
  name: string
  role: string
}

interface AuthContextType {
  admin: Admin | null
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  loading: boolean
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

interface AuthProviderProps {
  children: ReactNode
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [admin, setAdmin] = useState<Admin | null>(null)
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  // Set up axios response interceptor to handle 401 errors
  useEffect(() => {
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Clear authentication data
          localStorage.removeItem('admin_token')
          delete axios.defaults.headers.common['Authorization']
          setAdmin(null)
          // Redirect to login
          navigate('/login')
        }
        return Promise.reject(error)
      }
    )

    // Cleanup interceptor on unmount
    return () => {
      axios.interceptors.response.eject(interceptor)
    }
  }, [navigate])

  useEffect(() => {
    const token = localStorage.getItem('admin_token')
    if (token) {
      // Verify token on app load
      verifyToken()
    } else {
      setLoading(false)
    }
  }, [])

  const verifyToken = async () => {
    try {
      const token = localStorage.getItem('admin_token')
      const response = await axios.get('http://localhost:3004/api/v1/admin/verify', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
      setAdmin(response.data.admin)

      // Restore Authorization header for all future requests
      if (token) {
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
      }
    } catch (error) {
      localStorage.removeItem('admin_token')
      delete axios.defaults.headers.common['Authorization']
    } finally {
      setLoading(false)
    }
  }

  const login = async (email: string, password: string) => {
    try {
      const response = await axios.post('http://localhost:3004/api/v1/admin/login', {
        email,
        password
      })

      const { token, admin: adminData } = response.data
      localStorage.setItem('admin_token', token)
      setAdmin(adminData)

      // Set default authorization header for all future requests
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Login failed')
    }
  }

  const logout = () => {
    localStorage.removeItem('admin_token')
    delete axios.defaults.headers.common['Authorization']
    setAdmin(null)
  }

  const value = {
    admin,
    login,
    logout,
    loading,
    isAuthenticated: !!admin
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
