import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import { Eye, Search, Truck, CheckCircle, Clock, XCircle, ChevronLeft, ChevronRight, Package, ShoppingCart } from 'lucide-react'
import { useLocation } from '../contexts/LocationContext'

interface OrderItem {
  id: number
  quantity: number
  price: string
  product_name: string
  product_description: string | null
  image_url: string | null
}

interface Order {
  id: number
  user_id: number
  business_id: number
  total_amount: string
  shipping_address: string | null
  status: string
  customer_name: string
  customer_email: string
  business_name: string
  created_at: string
  updated_at: string
  items?: OrderItem[]
}

const getStatusBadge = (status: string) => {
  const statusConfig = {
    pending: { color: 'bg-yellow-100 text-yellow-800', icon: Clock, label: 'Pending' },
    confirmed: { color: 'bg-blue-100 text-blue-800', icon: CheckCircle, label: 'Confirmed' },
    shipped: { color: 'bg-indigo-100 text-indigo-800', icon: Truck, label: 'Shipped' },
    delivered: { color: 'bg-green-100 text-green-800', icon: CheckCircle, label: 'Delivered' },
    cancelled: { color: 'bg-red-100 text-red-800', icon: XCircle, label: 'Cancelled' }
  }

  const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending
  const Icon = config.icon

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
      <Icon className="w-3 h-3 mr-1" />
      {config.label}
    </span>
  )
}

const Orders = () => {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [totalRecords, setTotalRecords] = useState(0)
  const [pageSize, setPageSize] = useState(10)
  const [totalPages, setTotalPages] = useState(0)

  // Filtering state
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [sellerFilter, setSellerFilter] = useState('')
  const [dateFilter, setDateFilter] = useState('')

  // UI state
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [showOrderModal, setShowOrderModal] = useState(false)

  // Filter data state
  const [sellers, setSellers] = useState<Array<{id: number, name: string}>>([])

  const pageSizeOptions = [10, 25, 50, 100]

  // Get location context
  const { selectedLocation } = useLocation()

  // Debounced search
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState(searchTerm)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm)
    }, 500)
    return () => clearTimeout(timer)
  }, [searchTerm])

  // Fetch businesses by selected location
  const fetchBusinessesByLocation = useCallback(async () => {
    try {
      if (!selectedLocation) {
        setSellers([])
        return
      }
      const response = await axios.get(`http://localhost:3004/api/v1/admin/businesses?limit=1000&offset=0&area=${selectedLocation.id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('admin_token')}` }
      })
      setSellers(response.data.businesses?.map((business: any) => ({ id: business.id, name: business.name })) || [])
    } catch (err: any) {
      console.error('Failed to load businesses:', err)
    }
  }, [selectedLocation])

  // Fetch filter data
  const fetchFilterData = useCallback(async () => {
    try {
      // No additional filter data needed
    } catch (err: any) {
      console.error('Failed to load filter data:', err)
    }
  }, [])

  // Fetch orders with server-side processing
  const fetchOrders = useCallback(async (resetPage = false) => {
    try {
      setLoading(true)
      setError('')

      const params = new URLSearchParams()
      params.append('page', resetPage ? '1' : currentPage.toString())
      params.append('limit', pageSize.toString())

      if (debouncedSearchTerm) params.append('search', debouncedSearchTerm)
      if (statusFilter) params.append('status', statusFilter)
      if (sellerFilter) params.append('business', sellerFilter)
      if (selectedLocation && selectedLocation.id) {
        params.append('area', selectedLocation.id.toString())
      }

      const response = await axios.get(`http://localhost:3004/api/v1/admin/orders?${params}`)

      setOrders(response.data.orders)
      setTotalRecords(response.data.pagination.total)
      setTotalPages(response.data.pagination.pages)

      if (resetPage) setCurrentPage(1)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load orders')
    } finally {
      setLoading(false)
    }
  }, [currentPage, pageSize, debouncedSearchTerm, statusFilter, sellerFilter, selectedLocation])

  // Initial load and when dependencies change
  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])

  // Load filter data on mount
  useEffect(() => {
    fetchFilterData()
  }, [fetchFilterData])

  // Fetch businesses when location changes
  useEffect(() => {
    fetchBusinessesByLocation()
  }, [fetchBusinessesByLocation])

  // Handle page size change
  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize)
    setCurrentPage(1)
  }

  // Handle page change
  const handlePageChange = (page: number) => {
    setCurrentPage(page)
  }

  // Handle search and filter changes
  useEffect(() => {
    setCurrentPage(1)
  }, [debouncedSearchTerm, statusFilter, sellerFilter, dateFilter])

  const handleViewOrder = (order: Order) => {
    setSelectedOrder(order)
    setShowOrderModal(true)
  }

  const handleStatusUpdate = async (orderId: number, newStatus: string) => {
    try {
      await axios.put(`http://localhost:3004/api/v1/admin/orders/${orderId}/status`, { status: newStatus })
      setOrders(orders.map(order =>
        order.id === orderId ? { ...order, status: newStatus } : order
      ))
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to update order status')
    }
  }

  // Pagination component
  const Pagination = () => {
    const startRecord = (currentPage - 1) * pageSize + 1
    const endRecord = Math.min(currentPage * pageSize, totalRecords)

    return (
      <div className="flex items-center justify-between px-4 py-3 bg-white border-t border-gray-200">
        <div className="flex items-center space-x-6">
          <div className="text-sm text-gray-700">
            Showing {startRecord} to {endRecord} of {totalRecords} results
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-700">Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              className="px-2 py-1 text-sm border border-gray-300 rounded-md focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
            >
              {pageSizeOptions.map(size => (
                <option key={size} value={size}>{size}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="p-1 text-sm border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="flex items-center space-x-1">
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum
              if (totalPages <= 5) {
                pageNum = i + 1
              } else if (currentPage <= 3) {
                pageNum = i + 1
              } else if (currentPage >= totalPages - 2) {
                pageNum = totalPages - 4 + i
              } else {
                pageNum = currentPage - 2 + i
              }

              return (
                <button
                  key={pageNum}
                  onClick={() => handlePageChange(pageNum)}
                  className={`px-3 py-1 text-sm border rounded-md ${
                    currentPage === pageNum
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {pageNum}
                </button>
              )
            })}
          </div>

          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="p-1 text-sm border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex justify-between items-center rounded-none border-b border-gray-200 pb-4 mb-6">
        <div className="space-y-1">
          <h1 className="text-xl font-bold text-gray-900">
            Orders Management
          </h1>
          <p className="text-sm text-gray-600">
            Manage all orders across the platform
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Selected Area</p>
              <p className="text-lg font-bold text-blue-600">
                {selectedLocation?.name || 'No Area Selected'}
              </p>
              {selectedLocation && (
                <p className="text-xs text-gray-500">ID: {selectedLocation.id}</p>
              )}
            </div>
            <Package className="w-8 h-8 text-blue-600" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Orders</p>
              <p className="text-2xl font-bold text-gray-900">
                {loading ? '...' : totalRecords}
              </p>
              <p className="text-xs text-gray-500">Page {currentPage} of {totalPages}</p>
            </div>
            <ShoppingCart className="w-8 h-8 text-indigo-600" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Orders by Status</p>
              <p className="text-lg font-bold text-green-600">
                {orders.length}
              </p>
              <p className="text-xs text-gray-500">On current page</p>
            </div>
            <Truck className="w-8 h-8 text-green-600" />
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-md p-4">
          <div className="text-sm text-red-700">{error}</div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Search Orders
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-gray-400" />
              </div>
              <input
                type="text"
                className="block w-full pl-10 pr-3 py-2 text-sm border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
                placeholder="Search by order ID, customer, seller..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Status
            </label>
            <select
              className="block w-full px-3 py-2 text-sm border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="shipped">Shipped</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Shop/Seller {selectedLocation && `(${sellers.length} in area)`}
            </label>
            <select
              className="block w-full px-3 py-2 text-sm border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
              value={sellerFilter}
              onChange={(e) => setSellerFilter(e.target.value)}
              disabled={!selectedLocation || sellers.length === 0}
            >
              <option value="">
                {!selectedLocation ? 'Select Area First' : sellers.length === 0 ? 'No Shops in Area' : 'All Sellers'}
              </option>
              {sellers.map(seller => (
                <option key={seller.id} value={seller.id}>
                  {seller.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Order Date
            </label>
            <input
              type="date"
              className="block w-full px-3 py-2 text-sm border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
        <ul className="divide-y divide-gray-200">
          {orders.map((order) => (
            <li key={order.id}>
              <div className="px-4 py-4 sm:px-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="flex items-center justify-center w-10 h-10 bg-gray-100 rounded-full">
                        <span className="text-sm font-medium text-gray-600">#{order.id}</span>
                      </div>
                    </div>
                    <div className="ml-4">
                      <div className="flex items-center">
                        <h3 className="text-sm font-medium text-gray-900">
                          Order #{order.id}
                        </h3>
                        {getStatusBadge(order.status)}
                      </div>
                      <p className="text-sm text-gray-500">
                        {order.customer_name} • {order.business_name}
                      </p>
                      <p className="text-sm text-gray-500">
                        ${order.total_amount} • {new Date(order.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleViewOrder(order)}
                      className="text-indigo-600 hover:text-indigo-900 p-1"
                      title="View order details"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <div className="flex items-center space-x-1">
                      {order.status === 'pending' && (
                        <button
                          onClick={() => handleStatusUpdate(order.id, 'confirmed')}
                          className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded hover:bg-blue-200"
                          title="Confirm order"
                        >
                          Confirm
                        </button>
                      )}
                      {order.status === 'confirmed' && (
                        <button
                          onClick={() => handleStatusUpdate(order.id, 'shipped')}
                          className="px-2 py-1 text-xs bg-indigo-100 text-indigo-800 rounded hover:bg-indigo-200"
                          title="Mark as shipped"
                        >
                          Ship
                        </button>
                      )}
                      {order.status === 'shipped' && (
                        <button
                          onClick={() => handleStatusUpdate(order.id, 'delivered')}
                          className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded hover:bg-green-200"
                          title="Mark as delivered"
                        >
                          Deliver
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Pagination */}
      {!loading && totalPages > 1 && <Pagination />}

      {orders.length === 0 && !loading && (
        <div className="text-center py-12">
          <p className="text-gray-500">No orders found</p>
        </div>
      )}

      {/* Order Detail Modal */}
      {showOrderModal && selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => {
            setShowOrderModal(false)
            setSelectedOrder(null)
          }}
          onStatusUpdate={handleStatusUpdate}
        />
      )}
    </div>
  )
}

const OrderDetailModal = ({
  order,
  onClose,
  onStatusUpdate
}: {
  order: Order
  onClose: () => void
  onStatusUpdate: (orderId: number, status: string) => void
}) => {
  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-2xl shadow-lg rounded-md bg-white max-h-[90vh] overflow-y-auto">
        <div className="mt-3">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-lg font-medium text-gray-900">Order #{order.id}</h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <XCircle className="h-6 w-6" />
            </button>
          </div>

          <div className="space-y-6">
            {/* Order Info */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-2">Order Details</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium">Status:</span>
                  <div className="mt-1">
                    {getStatusBadge(order.status)}
                  </div>
                </div>
                <div>
                  <span className="font-medium">Total:</span>
                  <p className="text-gray-900">${order.total_amount}</p>
                </div>
                <div>
                  <span className="font-medium">Created:</span>
                  <p className="text-gray-900">{new Date(order.created_at).toLocaleString()}</p>
                </div>
                <div>
                  <span className="font-medium">Updated:</span>
                  <p className="text-gray-900">{new Date(order.updated_at).toLocaleString()}</p>
                </div>
              </div>
            </div>

            {/* Customer Info */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-2">Customer Information</h4>
              <div className="text-sm space-y-1">
                <p><span className="font-medium">Name:</span> {order.customer_name}</p>
                <p><span className="font-medium">Email:</span> {order.customer_email}</p>
              </div>
            </div>

            {/* Business Info */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-2">Business Information</h4>
              <div className="text-sm space-y-1">
                <p><span className="font-medium">Name:</span> {order.business_name}</p>
              </div>
            </div>

            {/* Order Items */}
            {order.items && order.items.length > 0 && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-3">Order Items</h4>
                <div className="space-y-3">
                  {order.items.map(item => (
                    <div key={item.id} className="flex items-start space-x-3 pb-3 border-b last:border-b-0">
                      {item.image_url && (
                        <img 
                          src={item.image_url} 
                          alt={item.product_name}
                          className="w-12 h-12 rounded object-cover"
                        />
                      )}
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900">{item.product_name}</p>
                        {item.product_description && (
                          <p className="text-xs text-gray-500">{item.product_description}</p>
                        )}
                        <div className="flex justify-between items-center mt-1">
                          <span className="text-xs text-gray-600">Qty: {item.quantity}</span>
                          <span className="text-sm font-medium text-gray-900">${parseFloat(item.price).toFixed(2)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Shipping Address */}
            {order.shipping_address && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-2">Shipping Address</h4>
                <p className="text-sm text-gray-700">{order.shipping_address}</p>
              </div>
            )}

            {/* Status Update Actions */}
            <div className="flex justify-end space-x-3 pt-4 border-t">
              {order.status === 'pending' && (
                <button
                  onClick={() => onStatusUpdate(order.id, 'confirmed')}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700"
                >
                  Confirm Order
                </button>
              )}
              {order.status === 'confirmed' && (
                <button
                  onClick={() => onStatusUpdate(order.id, 'shipped')}
                  className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-md hover:bg-indigo-700"
                >
                  Mark as Shipped
                </button>
              )}
              {order.status === 'shipped' && (
                <button
                  onClick={() => onStatusUpdate(order.id, 'delivered')}
                  className="px-4 py-2 text-sm font-medium text-white bg-green-600 border border-transparent rounded-md hover:bg-green-700"
                >
                  Mark as Delivered
                </button>
              )}
              <button
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Orders
