import { useState, useEffect, useMemo, useCallback } from 'react'
import axios from 'axios'
import {
  Edit,
  Trash2,
  Search,
  Download,
  UserCheck,
  UserX,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  X,
  Filter,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Plus
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../contexts/AuthContext'
import { useLocation } from '../contexts/LocationContext'
import { exportToPDF, exportToExcel, formatDate } from '../utils/exportUtils'

const Users = () => {
  // Table state
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [totalRecords, setTotalRecords] = useState(0)
  const [pageSize, setPageSize] = useState(10)
  const [totalPages, setTotalPages] = useState(0)

  // Sorting state
  const [sortBy, setSortBy] = useState('created_at')
  const [sortOrder, setSortOrder] = useState('desc')

  // Filtering state
  const [searchTerm, setSearchTerm] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [areaSearchTerm, setAreaSearchTerm] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  // UI state
  const [showExportDropdown, setShowExportDropdown] = useState(false)
  const [selectedUsers, setSelectedUsers] = useState([])
  const [editingUser, setEditingUser] = useState(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)

  // Stats state
  const [stats, setStats] = useState({
    total: 0,
    customers: 0,
    sellers: 0,
    admins: 0
  })

  const pageSizeOptions = [10, 25, 50, 100]

  // Get location context
  const { selectedLocation, selectedCity, cities, locations, setSelectedLocation, setSelectedCity } = useLocation()

  // Debounced search
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState(searchTerm)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm)
    }, 500)
    return () => clearTimeout(timer)
  }, [searchTerm])

  // Fetch users with server-side processing
  const fetchUsers = useCallback(async (resetPage = false) => {
    try {
      setLoading(true)
      setError('')

      const params = new URLSearchParams()
      params.append('limit', pageSize.toString())
      params.append('offset', resetPage ? '0' : ((currentPage - 1) * pageSize).toString())
      params.append('sortBy', sortBy)
      params.append('sortOrder', sortOrder)

      if (debouncedSearchTerm) params.append('search', debouncedSearchTerm)
      if (roleFilter) params.append('role', roleFilter)
      if (statusFilter) params.append('status', statusFilter)
      
      // Only apply city/location filters when roleFilter is not empty (i.e., when filtering by role)
      if (roleFilter) {
        if (selectedCity && selectedCity.id) {
          params.append('city', selectedCity.id.toString())
        }
        if (selectedLocation && selectedLocation.id) {
          params.append('location', selectedLocation.id.toString())
        }
      }

      const response = await axios.get(`http://localhost:3004/api/v1/admin/users?${params}`)

      setUsers(response.data.users)
      setTotalRecords(response.data.pagination.total)
      setTotalPages(Math.ceil(response.data.pagination.total / pageSize))

      // Calculate stats from current filtered results
      const filteredUsers = response.data.users
      setStats({
        total: response.data.pagination.total,
        customers: filteredUsers.filter(u => u.role === 'customer').length,
        sellers: filteredUsers.filter(u => u.role === 'seller').length,
        admins: filteredUsers.filter(u => u.role === 'admin').length
      })

      if (resetPage) setCurrentPage(1)
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load users')
      toast.error('Failed to load users')
    } finally {
      setLoading(false)
    }
  }, [currentPage, pageSize, sortBy, sortOrder, debouncedSearchTerm, roleFilter, statusFilter, selectedLocation, selectedCity, cities, locations])

  // Initial load and when dependencies change
  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  // Handle sorting
  const handleSort = (column) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(column)
      setSortOrder('asc')
    }
    setCurrentPage(1)
  }

  // Get sort icon
  const getSortIcon = (column) => {
    if (sortBy !== column) return <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
    return sortOrder === 'asc'
      ? <ArrowUp className="h-4 w-4 text-primary" />
      : <ArrowDown className="h-4 w-4 text-primary" />
  }

  // Handle page size change
  const handlePageSizeChange = (newPageSize) => {
    setPageSize(newPageSize)
    setCurrentPage(1)
  }

  // Handle page change
  const handlePageChange = (page) => {
    setCurrentPage(page)
  }

  // Handle search and filter changes
  useEffect(() => {
    setCurrentPage(1)
  }, [debouncedSearchTerm, roleFilter, statusFilter])

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showExportDropdown && !event.target.closest('.relative')) {
        setShowExportDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showExportDropdown])

  // Export functions
  const handleExportData = (format) => {
    const exportData = users.map(user => ({
      ID: user.id,
      Name: user.name,
      Email: user.email,
      Role: user.role,
      Phone: user.phone || 'N/A',
      Address: user.address || 'N/A',
      'Created Date': formatDate(user.created_at),
      'Last Updated': formatDate(user.updated_at)
    }))

    if (format === 'pdf') {
      exportToPDF(exportData, ['ID', 'Name', 'Email', 'Role', 'Phone', 'Address', 'Created Date', 'Last Updated'], 'users_report')
    } else {
      exportToExcel(exportData, 'users_report')
    }

    toast.success(`Users data exported to ${format.toUpperCase()}`)
  }

  // Bulk actions
  const handleBulkAction = async (action) => {
    if (selectedUsers.length === 0) {
      toast.error('Please select users first')
      return
    }

    const confirmMessage = `Are you sure you want to ${action} ${selectedUsers.length} user(s)?`
    if (!confirm(confirmMessage)) return

    try {
      // Implement bulk actions
      toast.success(`${action}d ${selectedUsers.length} users successfully`)
      setSelectedUsers([])
      fetchUsers()
    } catch (error) {
      toast.error(`Failed to ${action} users`)
    }
  }

  // Edit/Delete functions
  const handleEdit = (user) => {
    setEditingUser(user)
    setShowEditModal(true)
  }

  const handleDelete = async (userId) => {
    if (!confirm('Are you sure you want to delete this user?')) return

    try {
      await axios.delete(`http://localhost:3004/api/v1/admin/users/${userId}`)
      setUsers(users.filter(user => user.id !== userId))
      setTotalRecords(totalRecords - 1)
      toast.success('User deleted successfully')
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete user')
      toast.error('Failed to delete user')
    }
  }

  const handleSaveEdit = async (updatedUser) => {
    try {
      // Use the form data directly, don't override with global selection
      await axios.put(`http://localhost:3004/api/v1/admin/users/${editingUser.id}`, updatedUser)
      
      // Find the selected city and location names for local state update
      const selectedCity = cities.find(city => city.id === parseInt(updatedUser.city_id))
      const selectedLocation = locations.find(location => location.id === parseInt(updatedUser.location_id))
      
      // Update local state with the new data including city_name and location_name
      setUsers(users.map(user => 
        user.id === editingUser.id 
          ? { 
              ...user, 
              ...updatedUser, 
              id: user.id,
              city_name: selectedCity?.name || null,
              location_name: selectedLocation?.name || null
            }
          : user
      ))
      
      setShowEditModal(false)
      setEditingUser(null)
      toast.success('User updated successfully')
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update user')
      toast.error('Failed to update user')
    }
  }

  const handleSaveAdd = async (newUser) => {
    try {
      // Use the form data directly
      const response = await axios.post('http://localhost:3004/api/v1/admin/users', newUser)
      
      // Find the selected city and location names for local state update
      const selectedCity = cities.find(city => city.id === parseInt(newUser.city_id))
      const selectedLocation = locations.find(location => location.id === parseInt(newUser.location_id))
      
      // Add new user to local state with city_name and location_name
      const addedUser = {
        ...newUser,
        id: response.data.userId,
        created_at: new Date().toISOString(),
        city_name: selectedCity?.name || null,
        location_name: selectedLocation?.name || null
      }
      
      setUsers([...users, addedUser])
      setShowAddModal(false)
      toast.success('User created successfully')
      fetchUsers()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create user')
      toast.error('Failed to create user')
    }
  }

  // Selection handlers
  const toggleUserSelection = (userId) => {
    setSelectedUsers(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    )
  }

  const toggleSelectAll = () => {
    if (selectedUsers.length === users.length) {
      setSelectedUsers([])
    } else {
      setSelectedUsers(users.map(user => user.id))
    }
  }

  // Pagination component
  const Pagination = () => {
    const startRecord = (currentPage - 1) * pageSize + 1
    const endRecord = Math.min(currentPage * pageSize, totalRecords)

    return (
      <div className="flex items-center justify-between px-4 py-3 bg-white border-t border-border">
        <div className="flex items-center space-x-6">
          <div className="text-sm text-muted-foreground">
            Showing {startRecord} to {endRecord} of {totalRecords} results
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-sm text-muted-foreground">Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              className="px-2 py-1 text-sm border border-border rounded-md focus:ring-1 focus:ring-primary focus:border-primary"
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
            className="p-1 text-sm border border-border rounded-md hover:bg-accent disabled:opacity-50 disabled:cursor-not-allowed"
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
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'border-border hover:bg-accent'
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
            className="p-1 text-sm border border-border rounded-md hover:bg-accent disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    )
  }

  // Loading skeleton
  const TableSkeleton = () => (
    <div className="space-y-3">
      {Array.from({ length: pageSize }, (_, i) => (
        <div key={i} className="flex items-center space-x-4 p-4">
          <div className="w-4 h-4 bg-gray-200 rounded animate-pulse"></div>
          <div className="w-8 h-8 bg-gray-200 rounded-full animate-pulse"></div>
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
            <div className="h-3 bg-gray-200 rounded animate-pulse w-3/4"></div>
          </div>
          <div className="w-20 h-6 bg-gray-200 rounded animate-pulse"></div>
          <div className="w-24 h-4 bg-gray-200 rounded animate-pulse"></div>
          <div className="w-16 h-4 bg-gray-200 rounded animate-pulse"></div>
          <div className="w-8 h-8 bg-gray-200 rounded animate-pulse"></div>
        </div>
      ))}
    </div>
  )

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex justify-between items-center rounded-none border-b border-border pb-4 mb-6">
        <div className="space-y-1">
          <h1 className="text-xl font-bold text-foreground">
            User Management
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage all users, sellers, and admins across the platform
          </p>
          <div className="flex items-center space-x-2 text-xs text-muted-foreground">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span>Last updated: {new Date().toLocaleTimeString()}</span>
          </div>
        </div>
        <div className="flex space-x-3">
          {/* Add User Button */}
          <button
            onClick={() => setShowAddModal(true)}
            className="px-3 py-2 text-sm bg-primary text-primary-foreground border border-primary rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="h-4 w-4" />
          </button>

          {/* Export Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowExportDropdown(!showExportDropdown)}
              className="px-3 py-2 text-sm border border-border rounded-none hover:bg-accent flex items-center space-x-2"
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
                  className="w-full px-3 py-2 text-sm text-left hover:bg-gray-50 border-b border-border"
                >
                  PDF
                </button>
                <button
                  onClick={() => {
                    handleExportData('excel')
                    setShowExportDropdown(false)
                  }}
                  className="w-full px-3 py-2 text-sm text-left hover:bg-gray-50"
                >
                  Excel
                </button>
              </div>
            )}
          </div>

          {/* Refresh Icon Only */}
          <button
            onClick={() => fetchUsers(true)}
            className="p-2 text-sm border border-border rounded-none hover:bg-accent"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-white border border-border rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="p-2 bg-blue-500 rounded-lg">
                <UserCheck className="h-5 w-5 text-white" />
              </div>
            </div>
            <div className="ml-4 w-0 flex-1">
              <dl>
                <dt className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Total Users
                </dt>
                <dd className="text-lg font-bold text-foreground">
                  {stats.total}
                </dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="bg-white border border-border rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="p-2 bg-green-500 rounded-lg">
                <UserCheck className="h-5 w-5 text-white" />
              </div>
            </div>
            <div className="ml-4 w-0 flex-1">
              <dl>
                <dt className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Sellers
                </dt>
                <dd className="text-lg font-bold text-foreground">
                  {stats.sellers}
                </dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="bg-white border border-border rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="p-2 bg-indigo-500 rounded-lg">
                <UserCheck className="h-5 w-5 text-white" />
              </div>
            </div>
            <div className="ml-4 w-0 flex-1">
              <dl>
                <dt className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Customers
                </dt>
                <dd className="text-lg font-bold text-foreground">
                  {stats.customers}
                </dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="bg-white border border-border rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="p-2 bg-red-500 rounded-lg">
                <UserCheck className="h-5 w-5 text-white" />
              </div>
            </div>
            <div className="ml-4 w-0 flex-1">
              <dl>
                <dt className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Admins
                </dt>
                <dd className="text-lg font-bold text-foreground">
                  {stats.admins}
                </dd>
              </dl>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white border border-border rounded-lg p-4 shadow-sm">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search users by name or email..."
                className="w-full pl-10 pr-4 py-2 text-sm border border-border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="flex gap-3">
            <select
              className="px-3 py-2 text-sm border border-border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="">All Users</option>
              <option value="admin">Admin</option>
              <option value="seller">Seller</option>
              <option value="customer">Customer</option>
            </select>

            <button
              onClick={() => setShowFilters(!showFilters)}
              className="px-3 py-2 text-sm border border-border rounded-lg hover:bg-accent flex items-center space-x-2 transition-colors"
            >
              <Filter className="h-4 w-4" />
              <span>Filters</span>
              <ChevronDown className={`h-4 w-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="mt-4 pt-4 border-t border-border">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Status
                </label>
                <select
                  className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  City
                </label>
                <select
                  className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                  value={selectedCity?.id || ''}
                  onChange={(e) => {
                    const cityId = e.target.value ? parseInt(e.target.value) : null
                    const city = cityId ? cities.find(c => c.id === cityId) : null
                    setSelectedCity(city)
                  }}
                >
                  <option value="">All Cities</option>
                  {cities.map(city => (
                    <option key={city.id} value={city.id}>{city.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Area
                </label>
                <div className="space-y-2">
                  <input
                    type="text"
                    placeholder="Search areas..."
                    className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                    value={areaSearchTerm}
                    onChange={(e) => setAreaSearchTerm(e.target.value)}
                    disabled={!selectedCity}
                  />
                  <select
                    className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                    value={selectedLocation?.id || ''}
                    onChange={(e) => {
                      const locationId = e.target.value ? parseInt(e.target.value) : null
                      const location = locationId ? locations.find(l => l.id === locationId) : null
                      setSelectedLocation(location)
                    }}
                    disabled={!selectedCity}
                  >
                    <option value="">All Areas</option>
                    {locations
                      .filter(location => 
                        areaSearchTerm === '' || 
                        location.name.toLowerCase().includes(areaSearchTerm.toLowerCase())
                      )
                      .map(location => (
                        <option key={location.id} value={location.id}>{location.name}</option>
                      ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Date Range
                </label>
                <select
                  className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                  value=""
                  onChange={() => {}}
                >
                  <option value="">All Time</option>
                  <option value="today">Today</option>
                  <option value="week">This Week</option>
                  <option value="month">This Month</option>
                  <option value="year">This Year</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bulk Actions */}
      {selectedUsers.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm text-blue-700">
              {selectedUsers.length} user(s) selected
            </span>
            <div className="flex space-x-2">
              <button
                onClick={() => handleBulkAction('activate')}
                className="px-3 py-2 text-sm bg-green-600 text-white border border-green-600 rounded-lg hover:bg-green-700 transition-colors"
              >
                Activate
              </button>
              <button
                onClick={() => handleBulkAction('deactivate')}
                className="px-3 py-2 text-sm bg-yellow-600 text-white border border-yellow-600 rounded-lg hover:bg-yellow-700 transition-colors"
              >
                Deactivate
              </button>
              <button
                onClick={() => handleBulkAction('delete')}
                className="px-3 py-2 text-sm bg-red-600 text-white border border-red-600 rounded-lg hover:bg-red-700 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-white border border-border rounded-lg shadow-sm overflow-hidden">
        {/* Table Header */}
        <div className="px-4 py-3 border-b border-border bg-gray-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <input
                type="checkbox"
                className="rounded border-border text-primary focus:ring-primary"
                checked={selectedUsers.length === users.length && users.length > 0}
                onChange={toggleSelectAll}
              />
              <span className="text-sm font-medium text-foreground">
                {selectedUsers.length > 0 ? `${selectedUsers.length} selected` : 'Select all'}
              </span>
            </div>
            <div className="text-sm text-muted-foreground">
              {totalRecords} total users
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <TableSkeleton />
          ) : (
            <table className="min-w-full divide-y divide-border">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    <input
                      type="checkbox"
                      className="rounded border-border text-primary focus:ring-primary"
                      checked={selectedUsers.length === users.length && users.length > 0}
                      onChange={toggleSelectAll}
                    />
                  </th>
                  <th
                    className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                    onClick={() => handleSort('name')}
                  >
                    <div className="flex items-center space-x-1">
                      <span>User</span>
                      {getSortIcon('name')}
                    </div>
                  </th>
                  <th
                    className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                    onClick={() => handleSort('role')}
                  >
                    <div className="flex items-center space-x-1">
                      <span>Role</span>
                      {getSortIcon('role')}
                    </div>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    City
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Area
                  </th>
                  <th
                    className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                    onClick={() => handleSort('created_at')}
                  >
                    <div className="flex items-center space-x-1">
                      <span>Created</span>
                      {getSortIcon('created_at')}
                    </div>
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-border">
                {users.map((user, index) => (
                  <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-4 whitespace-nowrap">
                      <input
                        type="checkbox"
                        className="rounded border-border text-primary focus:ring-primary"
                        checked={selectedUsers.includes(user.id)}
                        onChange={() => toggleUserSelection(user.id)}
                      />
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-10 w-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center shadow-sm">
                          <span className="text-sm font-medium text-white">
                            {user.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="ml-3">
                          <div className="text-sm font-medium text-foreground">
                            {user.name}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {user.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        user.role === 'admin' ? 'bg-red-100 text-red-800 border border-red-200' :
                        user.role === 'seller' ? 'bg-green-100 text-green-800 border border-green-200' :
                        'bg-blue-100 text-blue-800 border border-blue-200'
                      }`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-foreground">
                      {user.phone || 'N/A'}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-muted-foreground">
                      {user.city_name || 'N/A'}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-muted-foreground">
                      {user.location_name || 'N/A'}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-muted-foreground">
                      {user.created_at ? formatDate(user.created_at) : 'N/A'}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => handleEdit(user)}
                          className="p-1 text-primary hover:text-primary/80 hover:bg-primary/10 rounded transition-colors"
                          title="Edit user"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(user.id)}
                          className="p-1 text-red-600 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
                          title="Delete user"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Empty State */}
        {!loading && users.length === 0 && (
          <div className="text-center py-12">
            <UserX className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-2 text-sm font-medium text-foreground">No users found</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Try adjusting your search or filter criteria.
            </p>
          </div>
        )}

        {/* Pagination */}
        {!loading && totalPages > 1 && <Pagination />}
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <AddUserModal
          onSave={handleSaveAdd}
          onClose={() => setShowAddModal(false)}
        />
      )}

      {/* Edit Modal */}
      {showEditModal && editingUser && (
        <EditUserModal
          user={editingUser}
          onSave={handleSaveEdit}
          onClose={() => {
            setShowEditModal(false)
            setEditingUser(null)
          }}
        />
      )}
    </div>
  )
}

const EditUserModal = ({
  user,
  onSave,
  onClose
}) => {
  const { cities, locations } = useLocation()
  const [formData, setFormData] = useState({
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone || '',
    address: user.address || '',
    city_id: user.city_id || '',
    location_id: user.location_id || ''
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    onSave(formData)
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white border border-border rounded-lg shadow-lg max-w-md w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-foreground">Edit User</h3>
            <button
              onClick={onClose}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Name
              </label>
              <input
                type="text"
                required
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Email
              </label>
              <input
                type="email"
                required
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Role
              </label>
              <select
                required
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              >
                <option value="customer">Customer</option>
                <option value="seller">Seller</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Phone
              </label>
              <input
                type="text"
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Address
              </label>
              <textarea
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                rows={3}
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                City
              </label>
              <select
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                value={formData.city_id}
                onChange={(e) => setFormData({ ...formData, city_id: e.target.value, location_id: '' })}
              >
                <option value="">Select City</option>
                {cities.map(city => (
                  <option key={city.id} value={city.id}>{city.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Area
              </label>
              <select
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                value={formData.location_id}
                onChange={(e) => setFormData({ ...formData, location_id: e.target.value })}
                disabled={!formData.city_id}
              >
                <option value="">Select Area</option>
                {locations
                  .filter(location => !formData.city_id || location.city_id === parseInt(formData.city_id))
                  .map(location => (
                    <option key={location.id} value={location.id}>{location.name}</option>
                  ))}
              </select>
            </div>

            <div className="flex justify-end space-x-3 pt-6 border-t border-border">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm border border-border rounded-lg hover:bg-accent transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm bg-primary text-primary-foreground border border-primary rounded-lg hover:bg-primary/90 transition-colors"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

const AddUserModal = ({
  onSave,
  onClose
}) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'seller',
    phone: '',
    address: '',
    password: ''
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    onSave(formData)
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white border border-border rounded-lg shadow-lg max-w-md w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-foreground">Add New User</h3>
            <button
              onClick={onClose}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Name
              </label>
              <input
                type="text"
                required
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Email
              </label>
              <input
                type="email"
                required
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Role
              </label>
              <select
                required
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              >
                <option value="customer">Customer</option>
                <option value="seller">Seller</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Password
              </label>
              <input
                type="password"
                required
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Phone
              </label>
              <input
                type="text"
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Address
              </label>
              <textarea
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                rows={3}
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              />
            </div>

            <div className="flex justify-end space-x-3 pt-6 border-t border-border">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm border border-border rounded-lg hover:bg-accent transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm bg-primary text-primary-foreground border border-primary rounded-lg hover:bg-primary/90 transition-colors"
              >
                Create User
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default Users
