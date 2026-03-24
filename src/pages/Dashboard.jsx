import { useState, useEffect } from 'react'
import axios from 'axios'
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts'
import {
  Users,
  Package,
  ShoppingCart,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Download,
  RefreshCw,
  Target,
  Award,
  Zap,
  Clock,
  ArrowUpRight,
  BarChart3,
  Activity,
  ChevronDown
} from 'lucide-react'
import toast from 'react-hot-toast'
import { exportToPDF, exportToExcel, formatCurrency, formatNumber } from '../utils/exportUtils'
import { useAuth } from '../contexts/AuthContext'
import { useLocation } from '../contexts/LocationContext'

const Dashboard = () => {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showExportDropdown, setShowExportDropdown] = useState(false)
  const [isFetching, setIsFetching] = useState(false) // Prevent multiple calls
  const { isAuthenticated, loading: authLoading } = useAuth()
  const { selectedLocation, selectedCity } = useLocation()

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showExportDropdown && !event.target.closest('.relative')) {
        setShowExportDropdown(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showExportDropdown])

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      fetchDashboardStats()
    } else if (!authLoading && !isAuthenticated) {
      setLoading(false)
      setError('Please log in to access the dashboard')
    }
  }, [authLoading, isAuthenticated, selectedLocation])

  const fetchDashboardStats = async () => {
    if (!isAuthenticated) {
      setError('Authentication required')
      setLoading(false)
      return
    }

    if (isFetching) {
      return
    }

    try {
      setIsFetching(true)
      setLoading(true)
      setError('')

      const params = new URLSearchParams()
      if (selectedLocation && selectedLocation.id) {
        params.append('area', selectedLocation.id.toString())
      }

      const response = await axios.get(`http://localhost:3004/api/v1/admin/dashboard?${params.toString()}`)
      setStats(response.data)
    } catch (err) {
      console.error('Dashboard fetch error:', err)
      const errorMessage = err.response?.data?.error || err.response?.statusText || 'Failed to load dashboard stats'
      setError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setLoading(false)
      setIsFetching(false)
    }
  }

  const handleExportData = (format) => {
    if (!stats) return

    const exportData = [
      {
        metric: 'Businesses',
        total: stats.businesses?.total || 0,
        active: stats.businesses?.active || 0
      },
      {
        metric: 'Products',
        total: stats.products?.total || 0
      },
      {
        metric: 'Orders',
        total: stats.orders?.total || 0,
        pending: stats.orders?.pending || 0,
        processing: stats.orders?.processing || 0,
        delivered: stats.orders?.delivered || 0
      },
      {
        metric: 'Revenue',
        total: formatCurrency(stats.revenue?.total || 0)
      }
    ]

    if (format === 'pdf') {
      exportToPDF(exportData, ['metric', 'total', 'active', 'pending', 'processing', 'delivered'], 'dashboard_analytics')
    } else {
      exportToExcel(exportData, 'dashboard_analytics')
    }

    toast.success(`Data exported to ${format.toUpperCase()}`)
  }

  if (authLoading) {
    return (
      <div className="flex justify-center items-center h-96">
        <div className="text-center space-y-4">
          <div className="rounded-full h-12 w-12 border-b-2 border-primary animate-spin mx-auto"></div>
          <p className="text-muted-foreground">Checking authentication...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col justify-center items-center h-96 space-y-6">
        <div className="text-center space-y-4">
          <div className="p-4 bg-destructive/10 rounded-full mx-auto w-fit">
            <Users className="h-8 w-8 text-destructive" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-foreground mb-2">Authentication Required</h2>
            <p className="text-muted-foreground">Please log in as an admin to access the dashboard</p>
          </div>
        </div>
        <div className="text-center space-y-2">
          <p className="text-sm text-muted-foreground">Demo credentials:</p>
          <div className="bg-card p-4 rounded-lg border border-border/50 space-y-1">
            <p className="text-sm"><strong>Email:</strong> admin@example.com</p>
            <p className="text-sm"><strong>Password:</strong> admin123</p>
          </div>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <div className="text-center space-y-4">
          <div className="rounded-full h-12 w-12 border-b-2 border-primary animate-spin mx-auto"></div>
          <p className="text-muted-foreground">Loading dashboard data...</p>
        </div>
      </div>
    )
  }

  if (error && !stats) {
    return (
      <div className="flex flex-col justify-center items-center h-96 space-y-6">
        <div className="text-center space-y-4">
          <div className="p-4 bg-destructive/10 rounded-full mx-auto w-fit">
            <Activity className="h-8 w-8 text-destructive" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-foreground mb-2">Failed to Load Dashboard</h2>
            <p className="text-muted-foreground">{error}</p>
          </div>
        </div>
        <button
          onClick={fetchDashboardStats}
          className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded border"
        >
          <RefreshCw className="mr-2 h-4 w-4" />
          Try Again
        </button>
      </div>
    )
  }

  if (!stats) return null

  // Use real time series data from backend with fallback
  const revenueTimeSeries = (stats.timeSeries?.revenue || []).map(item => ({
    ...item,
    date: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }))

  const ordersTimeSeries = (stats.timeSeries?.orders || []).map(item => ({
    ...item,
    date: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }))

  // Top performers data with fallback
  const topCategoriesData = (stats.topPerformers?.categories || []).map(cat => ({
    name: cat.name,
    revenue: cat.revenue,
    orders: cat.orders_count
  }))

  const topProductsData = (stats.topPerformers?.products || []).map(prod => ({
    name: prod.name,
    revenue: prod.revenue,
    orders: prod.orders_count
  }))

  const statCards = [
    {
      name: 'Total Businesses',
      value: formatNumber(stats.businesses?.total || 0),
      change: `+${stats.businesses?.active || 0}`,
      changeLabel: 'active',
      icon: Users,
      color: 'bg-blue-500',
      trend: 'up'
    },
    {
      name: 'Total Products',
      value: formatNumber(stats.products?.total || 0),
      change: `+${stats.recentActivity?.orders || 0}`,
      changeLabel: 'recent orders',
      icon: Package,
      color: 'bg-green-500',
      trend: 'up'
    },
    {
      name: 'Total Orders',
      value: formatNumber(stats.orders?.total || 0),
      change: `+${stats.recentActivity?.orders || 0}`,
      changeLabel: 'last 30 days',
      icon: ShoppingCart,
      color: 'bg-yellow-500',
      trend: 'up'
    },
    {
      name: 'Total Revenue',
      value: formatCurrency(stats.revenue?.total || 0),
      change: `${stats.orders?.total > 0 ? '+' : ''}${formatCurrency(stats.revenue?.total || 0)}`,
      changeLabel: 'total',
      icon: DollarSign,
      color: 'bg-purple-500',
      trend: 'up'
    },
    {
      name: 'Avg Order Value',
      value: formatCurrency(stats.metrics?.avgOrderValue || 0),
      change: formatCurrency((stats.metrics?.avgOrderValue || 0) * 1.05),
      changeLabel: 'projected next month',
      icon: Target,
      color: 'bg-indigo-500',
      trend: 'up'
    },
    {
      name: 'Delivered Orders',
      value: `${stats.orders?.delivered || 0}`,
      change: `${stats.orders?.total > 0 ? ((stats.orders?.delivered / stats.orders?.total) * 100).toFixed(1) : 0}%`,
      changeLabel: 'fulfillment rate',
      icon: Zap,
      color: 'bg-pink-500',
      trend: 'up'
    }
  ]

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex justify-between items-center rounded-none border-b border-border pb-4 mb-6">
        <div className="space-y-1">
          <h1 className="text-xl font-bold text-foreground">
            Analytics Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Real-time insights and performance metrics
          </p>
          <div className="flex items-center space-x-2 text-xs text-muted-foreground">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span>Last updated: {new Date().toLocaleTimeString()}</span>
          </div>
        </div>
        <div className="flex space-x-3">
          {/* Export Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowExportDropdown(!showExportDropdown)}
              className="px-3 py-2 text-sm border border-border rounded-none flex items-center space-x-2"
            >
              <Download className="h-4 w-4" />
              <span>Export</span>
              <ChevronDown className={`h-4 w-4 transition-transform ${showExportDropdown ? 'rotate-180' : ''}`} />
            </button>
            {showExportDropdown && (
              <div className="absolute right-0 mt-1 w-32 bg-white border border-border rounded-none shadow-lg z-10">
                <button
                  onClick={() => {
                    handleExportData('pdf')
                    setShowExportDropdown(false)
                  }}
                  className="w-full px-3 py-2 text-sm text-left bg-gray-50 border-b border-border"
                >
                  PDF
                </button>
                <button
                  onClick={() => {
                    handleExportData('excel')
                    setShowExportDropdown(false)
                  }}
                  className="w-full px-3 py-2 text-sm text-left bg-gray-50"
                >
                  Excel
                </button>
              </div>
            )}
          </div>

          {/* Refresh Icon Only */}
          <button
            onClick={fetchDashboardStats}
            className="p-2 text-sm border border-border rounded-none"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {statCards.map((card, index) => (
          <div
            key={card.name}
            className="bg-white border border-border rounded-lg p-4"
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className={`p-2 rounded-lg ${card.color}`}>
                  <card.icon className="h-4 w-4 text-white" />
                </div>
                <div className={`flex items-center space-x-1 text-xs font-semibold ${
                  card.trend === 'up' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {card.trend === 'up' ? (
                    <TrendingUp className="h-3 w-3" />
                  ) : (
                    <TrendingDown className="h-3 w-3" />
                  )}
                  <span>{card.change}</span>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-muted-foreground uppercase">
                  {card.name}
                </p>
                <p className="text-lg font-bold text-foreground">
                  {card.value}
                </p>
                <p className="text-xs text-muted-foreground">
                  {card.changeLabel}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Revenue Trend */}
        <div className="bg-white border border-border rounded-lg p-4">
          <div className="space-y-3 mb-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <h3 className="text-base font-bold text-foreground">Revenue Trend</h3>
                <p className="text-xs text-muted-foreground">30-day performance</p>
              </div>
              <div className="flex items-center space-x-2">
                <ArrowUpRight className="h-4 w-4 text-green-600" />
                <span className="text-sm font-bold text-green-600">
                  +12.5%
                </span>
              </div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={revenueTimeSeries}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis
                dataKey="date"
                stroke="#6b7280"
                fontSize={10}
                tickLine={false}
              />
              <YAxis
                stroke="#6b7280"
                fontSize={10}
                tickLine={false}
                tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
              />
              <Tooltip
                contentStyle={{
                  background: 'white',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px'
                }}
                formatter={(value) => [`$${Number(value).toLocaleString()}`, 'Revenue']}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#3b82f6"
                strokeWidth={2}
                fill="#3b82f6"
                fillOpacity={0.1}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Orders Trend */}
        <div className="bg-white border border-border rounded-lg p-4">
          <div className="space-y-3 mb-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <h3 className="text-base font-bold text-foreground">Orders Trend</h3>
                <p className="text-xs text-muted-foreground">Daily order volume</p>
              </div>
              <div className="flex items-center space-x-2">
                <Clock className="h-4 w-4 text-blue-600" />
                <span className="text-sm font-bold text-blue-600">Live Data</span>
              </div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={ordersTimeSeries}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis
                dataKey="date"
                stroke="#6b7280"
                fontSize={10}
                tickLine={false}
              />
              <YAxis
                stroke="#6b7280"
                fontSize={10}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  background: 'white',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px'
                }}
              />
              <Line
                type="monotone"
                dataKey="orders"
                stroke="#3b82f6"
                strokeWidth={3}
                dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Top Categories */}
        <div className="bg-white border border-border rounded-lg p-4">
          <div className="space-y-3 mb-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <h3 className="text-base font-bold text-foreground">Top Categories</h3>
                <p className="text-xs text-muted-foreground">Revenue leaders</p>
              </div>
              <div className="p-2 bg-yellow-500 rounded-lg">
                <Award className="h-4 w-4 text-white" />
              </div>
            </div>
          </div>
          <div className="space-y-3">
            {topCategoriesData.length > 0 ? topCategoriesData.map((category, index) => (
              <div key={category.name || index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold ${
                    index === 0 ? 'bg-yellow-500 text-white' :
                    index === 1 ? 'bg-gray-400 text-white' :
                    'bg-blue-500 text-white'
                  }`}>
                    {index + 1}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-foreground">
                      {category.name || 'Unknown Category'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {category.orders_count || 0} orders
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-foreground">
                    {formatCurrency(category.revenue || 0)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Revenue
                  </p>
                </div>
              </div>
            )) : (
              <div className="text-center py-8 text-muted-foreground">
                <p className="text-sm">No category data available</p>
              </div>
            )}
          </div>
        </div>

        {/* Customer Insights */}
        <div className="bg-white border border-border rounded-lg p-4">
          <div className="space-y-3 mb-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <h3 className="text-base font-bold text-foreground">Customer Insights</h3>
                <p className="text-xs text-muted-foreground">Key metrics</p>
              </div>
              <div className="p-2 bg-green-500 rounded-lg">
                <Target className="h-4 w-4 text-white" />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-muted-foreground uppercase">
                  Retention Rate
                </p>
                <p className="text-lg font-bold text-foreground">
                  {stats.metrics?.retentionRate?.toFixed(1) || '0.0'}%
                </p>
                <p className="text-xs text-muted-foreground">
                  Customer loyalty
                </p>
              </div>
              <div className={`p-3 rounded-lg ${
                (stats.metrics?.retentionRate || 0) > 50 ? 'bg-green-500' : 'bg-yellow-500'
              }`}>
                <Target className={`h-5 w-5 ${
                  (stats.metrics?.retentionRate || 0) > 50 ? 'text-white' : 'text-white'
                }`} />
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-muted-foreground uppercase">
                  Avg Order Value
                </p>
                <p className="text-lg font-bold text-foreground">
                  {formatCurrency(stats.metrics?.avgOrderValue || 0)}
                </p>
                <p className="text-xs text-muted-foreground">
                  Per transaction
                </p>
              </div>
              <div className="p-3 bg-blue-500 rounded-lg">
                <DollarSign className="h-5 w-5 text-white" />
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-muted-foreground uppercase">
                  Conversion Rate
                </p>
                <p className="text-lg font-bold text-foreground">
                  {(stats.metrics?.conversionRate || 0).toFixed(1)}%
                </p>
                <p className="text-xs text-muted-foreground">
                  Visitor to customer
                </p>
              </div>
              <div className="p-3 bg-purple-500 rounded-lg">
                <Zap className="h-5 w-5 text-white" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Advanced Analytics */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Growth Projections */}
        <div className="bg-white border border-border rounded-lg p-4">
          <div className="space-y-3 mb-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <h3 className="text-base font-bold text-foreground">Growth Projections</h3>
                <p className="text-xs text-muted-foreground">AI forecasting</p>
              </div>
              <div className="p-2 bg-green-500 rounded-lg">
                <TrendingUp className="h-4 w-4 text-white" />
              </div>
            </div>
          </div>
          <div className="space-y-4">
            <div className="text-center space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase">
                Total Revenue
              </p>
              <p className="text-2xl font-bold text-foreground">
                {formatCurrency(stats.revenue?.total || 0)}
              </p>
              <div className="flex items-center justify-center space-x-2">
                <ArrowUpRight className="h-4 w-4 text-green-600" />
                <span className="text-sm font-bold text-green-600">
                  +12.5% growth
                </span>
              </div>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div
                className="bg-green-500 h-3 rounded-full"
                style={{ width: `${Math.min(75, 100)}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Top Products */}
        <div className="bg-white border border-border rounded-lg p-4">
          <div className="space-y-3 mb-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <h3 className="text-base font-bold text-foreground">Top Products</h3>
                <p className="text-xs text-muted-foreground">Best performers</p>
              </div>
              <div className="p-2 bg-blue-500 rounded-lg">
                <BarChart3 className="h-4 w-4 text-white" />
              </div>
            </div>
          </div>
          <div className="space-y-3">
            {topProductsData.length > 0 ? topProductsData.slice(0, 3).map((product, index) => (
              <div key={product.name || index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold ${
                    index === 0 ? 'bg-yellow-500 text-white' :
                    index === 1 ? 'bg-gray-400 text-white' :
                    'bg-blue-500 text-white'
                  }`}>
                    {index + 1}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-foreground truncate">
                      {product.name || 'Unknown Product'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {product.orders_count || 0} units sold
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-foreground">
                    {formatCurrency(product.revenue || 0)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Total revenue
                  </p>
                </div>
              </div>
            )) : (
              <div className="text-center py-8 text-muted-foreground">
                <p className="text-sm">No product data available</p>
              </div>
            )}
          </div>
        </div>

        {/* Performance Overview */}
        <div className="bg-white border border-border rounded-lg p-4">
          <div className="space-y-3 mb-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <h3 className="text-base font-bold text-foreground">Performance Overview</h3>
                <p className="text-xs text-muted-foreground">System metrics</p>
              </div>
              <div className="p-2 bg-purple-500 rounded-lg">
                <Activity className="h-4 w-4 text-white" />
              </div>
            </div>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <span className="text-xs font-semibold text-muted-foreground uppercase">
                Active Products
              </span>
              <div className="flex items-center space-x-2">
                <span className="text-sm font-bold text-foreground">
                  {stats.products?.active || 0}/{stats.products?.total || 0}
                </span>
                <div className={`w-3 h-3 rounded-full ${
                  ((stats.products?.active || 0) / (stats.products?.total || 1)) > 0.8 ? 'bg-green-500' : 'bg-yellow-500'
                }`}></div>
              </div>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <span className="text-xs font-semibold text-muted-foreground uppercase">
                Order Fulfillment
              </span>
              <div className="flex items-center space-x-2">
                <span className="text-sm font-bold text-foreground">
                  {((stats.orders?.delivered || 0) / (stats.orders?.total || 1) * 100).toFixed(1)}%
                </span>
                <div className={`w-3 h-3 rounded-full ${
                  (((stats.orders?.delivered || 0) / (stats.orders?.total || 1)) * 100) > 90 ? 'bg-green-500' : 'bg-yellow-500'
                }`}></div>
              </div>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <span className="text-xs font-semibold text-muted-foreground uppercase">
                Active Categories
              </span>
              <div className="flex items-center space-x-2">
                <span className="text-sm font-bold text-foreground">
                  {stats.categories?.total || 0}
                </span>
                <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
              </div>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <span className="text-xs font-semibold text-muted-foreground uppercase">
                Active Categories
              </span>
              <div className="flex items-center space-x-2">
                <span className="text-sm font-bold text-foreground">
                  {stats.categories?.total || 0}
                </span>
                <div className="w-3 h-3 rounded-full bg-green-500"></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white border border-border rounded-lg p-4">
        <div className="text-center mb-6">
          <h3 className="text-lg font-bold text-foreground mb-1">Quick Actions</h3>
          <p className="text-xs text-muted-foreground">Management controls</p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <button className="group p-4 rounded-lg bg-gray-50 border border-gray-200 transition-colors">
            <div className="flex flex-col items-center space-y-3">
              <div className="p-3 bg-blue-500 rounded-lg">
                <Users className="h-5 w-5 text-white" />
              </div>
              <div className="text-center">
                <p className="text-sm font-bold text-foreground">
                  Manage Users
                </p>
                <p className="text-xs text-muted-foreground">
                  View and edit accounts
                </p>
              </div>
            </div>
          </button>

          <button className="group p-4 rounded-lg bg-gray-50 border border-gray-200 transition-colors">
            <div className="flex flex-col items-center space-y-3">
              <div className="p-3 bg-green-500 rounded-lg">
                <Package className="h-5 w-5 text-white" />
              </div>
              <div className="text-center">
                <p className="text-sm font-bold text-foreground">
                  Manage Products
                </p>
                <p className="text-xs text-muted-foreground">
                  Control inventory
                </p>
              </div>
            </div>
          </button>

          <button className="group p-4 rounded-lg bg-gray-50 border border-gray-200 transition-colors">
            <div className="flex flex-col items-center space-y-3">
              <div className="p-3 bg-yellow-500 rounded-lg">
                <ShoppingCart className="h-5 w-5 text-white" />
              </div>
              <div className="text-center">
                <p className="text-sm font-bold text-foreground">
                  Process Orders
                </p>
                <p className="text-xs text-muted-foreground">
                  Handle fulfillment
                </p>
              </div>
            </div>
          </button>

          <button className="group p-4 rounded-lg bg-gray-50 border border-gray-200 transition-colors">
            <div className="flex flex-col items-center space-y-3">
              <div className="p-3 bg-purple-500 rounded-lg">
                <Activity className="h-5 w-5 text-white" />
              </div>
              <div className="text-center">
                <p className="text-sm font-bold text-foreground">
                  View Analytics
                </p>
                <p className="text-xs text-muted-foreground">
                  Performance reports
                </p>
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
