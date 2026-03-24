import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import { Search, ChevronLeft, ChevronRight, X, Building, Package, Eye, MapPin, Phone, Mail, Globe, Edit, Trash2, MoreVertical } from 'lucide-react'
import { useLocation } from '../contexts/LocationContext'

interface Business {
  id: number
  name: string
  email: string
  phone: string | null
  description: string | null
  address: string | null
  latitude: number | null
  longitude: number | null
  rating: string | null
  delivery_time: string | null
  min_order: number | null
  image_url: string | null
  owner_name: string | null
  owner_phone: string | null
  business_type: string | null
  established_year: number | null
  website: string | null
  social_media: string | null
  business_hours: string | null
  is_verified: boolean
  is_active: boolean
  category_id: number | null
  category_name: string | null
  category_description: string | null
  location_id: number | null
  location_name: string | null
  city_id: number | null
  city_name: string | null
  area_ids: string | null
  created_at: string
  updated_at: string
}

const Businesses = () => {
  // Get location context - MUST be called before using contextLocation
  const { locations, selectedLocation: contextLocation } = useLocation()

  const [businesses, setBusinesses] = useState<Business[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [totalRecords, setTotalRecords] = useState(0)
  const [pageSize, setPageSize] = useState(12)
  const [totalPages, setTotalPages] = useState(0)

  // Filtering state
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedLocation, setSelectedLocation] = useState<number | null>(contextLocation?.id || null)
  const [selectedStatus, setSelectedStatus] = useState<string>('')
  const [locationSearchTerm, setLocationSearchTerm] = useState('')
  const [isLocationDropdownOpen, setIsLocationDropdownOpen] = useState(false)
  const [locationInputValue, setLocationInputValue] = useState('')
  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null)

  // Update selectedLocation when context changes
  useEffect(() => {
    if (contextLocation?.id) {
      setSelectedLocation(contextLocation.id)
      setLocationInputValue(contextLocation.name)
      setIsContextLocationInitialized(true)
    } else {
      setIsContextLocationInitialized(true)
    }
  }, [contextLocation])

  // UI state
  const [showViewModal, setShowViewModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null)
  const [editFormData, setEditFormData] = useState<Partial<Business>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [openDropdownId, setOpenDropdownId] = useState<number | null>(null)
  const [showEmailModal, setShowEmailModal] = useState(false)
  const [emailTemplate, setEmailTemplate] = useState<string>('welcome')
  const [emailSubject, setEmailSubject] = useState<string>('')
  const [emailBody, setEmailBody] = useState<string>('')
  const [isSendingEmail, setIsSendingEmail] = useState(false)
  const [isContextLocationInitialized, setIsContextLocationInitialized] = useState(false)

  const pageSizeOptions = [6, 12, 24, 48]

  // Filter locations based on search term
  const filteredLocations = locations
    .filter((location: any) => 
      location.name.toLowerCase().includes(locationSearchTerm.toLowerCase())
    )
    .filter((location: any) => location.id !== contextLocation?.id)

  const fetchBusinesses = useCallback(async (page = currentPage) => {
    setLoading(true)
    setError('')
    try {
      const params: any = {
        limit: pageSize,
        offset: (page - 1) * pageSize
      }

      if (selectedLocation) {
        params.area = selectedLocation
      }

      if (searchTerm) {
        params.search = searchTerm
        console.log('Searching with term:', searchTerm)
      }

      // Note: city_id and status are not supported by backend yet

      console.log('API params:', params)

      const response = await axios.get('http://localhost:3004/api/v1/admin/businesses', {
        params,
        headers: {
          Authorization: `Bearer ${localStorage.getItem('admin_token')}`
        }
      })

      if (response.data.businesses) {
        console.log('API response:', response.data)
        setBusinesses(response.data.businesses)
        setTotalRecords(response.data.pagination.total)
        setTotalPages(Math.ceil(response.data.pagination.total / pageSize))
        setCurrentPage(page)
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to fetch businesses')
    } finally {
      setLoading(false)
    }
  }, [currentPage, pageSize, selectedLocation, searchTerm])

  // Load data on mount and when filters change
  useEffect(() => {
    // Only fetch if context location has been initialized
    if (isContextLocationInitialized) {
      if (selectedLocation) {
        fetchBusinesses(1)
      } else if (!contextLocation?.id) {
        // No location selected and no context location, fetch all
        fetchBusinesses(1)
      }
    }
  }, [selectedLocation, searchTerm, isContextLocationInitialized])

  // Handle pagination
  const handlePageChange = (page: number) => {
    fetchBusinesses(page)
  }

  const handlePageSizeChange = (size: number) => {
    setPageSize(size)
    setCurrentPage(1)
    fetchBusinesses(1)
  }

  // Handle filters
  const handleSearchChange = (value: string) => {
    console.log('Search input changed:', value)
    setSearchTerm(value)
    setCurrentPage(1)
    
    // Clear previous timeout
    if (searchTimeout) {
      clearTimeout(searchTimeout)
    }
    
    // Set new timeout for debounced search
    const timeout = setTimeout(() => {
      console.log('Executing debounced search for:', value)
      fetchBusinesses(1)
    }, 300) // 300ms debounce
    
    setSearchTimeout(timeout)
  }

  const handleLocationFilterChange = (locationId: number | null) => {
    setSelectedLocation(locationId)
    setCurrentPage(1)
    // Update input value to show selected location name
    if (locationId) {
      const location = locations.find((loc: any) => loc.id === locationId)
      setLocationInputValue(location?.name || '')
    } else {
      setLocationInputValue('')
    }
    setIsLocationDropdownOpen(false)
    setLocationSearchTerm('')
    // Immediately trigger fetch with page 1
    fetchBusinesses(1)
  }

  const handleLocationInputChange = (value: string) => {
    console.log('Location input changed:', value)
    setLocationInputValue(value)
    setLocationSearchTerm(value)
    setIsLocationDropdownOpen(true)
  }

  const handleLocationInputFocus = () => {
    setIsLocationDropdownOpen(true)
    // If no input value, show filtered locations
    if (!locationInputValue) {
      setLocationSearchTerm('')
    }
  }

  const handleLocationSelect = (location: any) => {
    console.log('Location selected:', location.name, 'ID:', location.id)
    // Immediately update input value
    setLocationInputValue(location.name)
    setLocationSearchTerm('')
    setIsLocationDropdownOpen(false)
    
    // Then update the selected location and trigger fetch
    setSelectedLocation(location.id)
    setCurrentPage(1)
    fetchBusinesses(1)
    console.log('Location input value set to:', location.name)
  }

  const handleLocationClear = () => {
    setLocationInputValue('')
    setLocationSearchTerm('')
    setIsLocationDropdownOpen(false)
    setSelectedLocation(null)
    setCurrentPage(1)
    fetchBusinesses(1)
  }

  const handleStatusFilterChange = (status: string) => {
    setSelectedStatus(status)
    setCurrentPage(1)
  }

  // Add click outside handler for location dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element
      const dropdownElement = document.getElementById('location-dropdown')
      
      if (dropdownElement && !dropdownElement.contains(target)) {
        setIsLocationDropdownOpen(false)
      }
    }

    if (isLocationDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isLocationDropdownOpen])

  // Cleanup search timeout on unmount
  useEffect(() => {
    return () => {
      if (searchTimeout) {
        clearTimeout(searchTimeout)
      }
    }
  }, [searchTimeout])

  // Handle view business details
  const handleViewBusiness = (business: Business) => {
    setSelectedBusiness(business)
    setShowViewModal(true)
  }

  // Handle edit business
  const handleEditBusiness = (business: Business) => {
    setSelectedBusiness(business)
    setEditFormData({
      name: business.name,
      email: business.email,
      phone: business.phone,
      description: business.description,
      address: business.address,
      category_id: business.category_id,
      is_active: business.is_active,
      is_verified: business.is_verified
    })
    setShowEditModal(true)
  }

  // Handle save edited business
  const handleSaveEdit = async () => {
    if (!selectedBusiness) return

    if (!editFormData.name || !editFormData.email) {
      alert('Business name and email are required')
      return
    }

    setIsSubmitting(true)
    try {
      await axios.put(`http://localhost:3004/api/v1/admin/businesses/${selectedBusiness.id}`, editFormData, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('admin_token')}`
        }
      })
      
      alert('Business updated successfully')
      setShowEditModal(false)
      setSelectedBusiness(null)
      setEditFormData({})
      fetchBusinesses(currentPage)
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to update business')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Handle delete business
  const handleDeleteBusiness = async (businessId: number, businessName: string) => {
    if (!window.confirm(`Are you sure you want to delete ${businessName}? This action cannot be undone.`)) {
      return
    }

    try {
      await axios.delete(`http://localhost:3004/api/v1/admin/businesses/${businessId}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('admin_token')}`
        }
      })
      
      alert('Business deleted successfully')
      fetchBusinesses(currentPage)
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to delete business')
    }
  }

  // Email templates
  const emailTemplates: { [key: string]: { subject: string; body: string } } = {
    welcome: {
      subject: 'Welcome to Gullybazar',
      body: `Dear Business Owner,

Welcome to Gullybazar! We are excited to have you on our platform.

Your business has been successfully registered. You can now manage your business profile, products, and services through our admin panel.

If you have any questions or need assistance, please don't hesitate to contact our support team.

Best regards,
Gullybazar Team`
    },
    verification: {
      subject: 'Business Verification Required',
      body: `Dear Business Owner,

Thank you for registering with Gullybazar. To complete your registration, we need to verify your business details.

Please review your business information and ensure all details are accurate. Our team will review and verify your business within 24-48 hours.

If you need to update any information, please log in to your account and make the necessary changes.

Best regards,
Gullybazar Team`
    },
    promotion: {
      subject: 'Boost Your Business with Gullybazar Premium',
      body: `Dear Business Owner,

We have an exciting opportunity for you! Upgrade to our Premium plan to get more visibility and reach more customers.

Premium features include:
- Featured listing
- Priority customer support
- Analytics dashboard
- Marketing tools

Contact our sales team to learn more about our premium plans.

Best regards,
Gullybazar Team`
    },
    reminder: {
      subject: 'Complete Your Business Profile',
      body: `Dear Business Owner,

We noticed that your business profile is incomplete. A complete profile helps customers find and trust your business.

Please log in and complete the following:
- Add business description
- Upload business photos
- Set business hours
- Add contact information

Complete your profile today to increase customer engagement!

Best regards,
Gullybazar Team`
    }
  }

  // Handle open email modal
  const handleOpenEmailModal = (business: Business, template: string = 'welcome') => {
    setSelectedBusiness(business)
    setEmailTemplate(template)
    const selectedTemplate = emailTemplates[template]
    setEmailSubject(selectedTemplate.subject)
    setEmailBody(selectedTemplate.body)
    setShowEmailModal(true)
    setOpenDropdownId(null)
  }

  // Handle send email
  const handleSendEmail = async () => {
    if (!selectedBusiness) return

    if (!emailSubject || !emailBody) {
      alert('Subject and body are required')
      return
    }

    setIsSendingEmail(true)
    try {
      // In a real application, this would call an email API endpoint
      console.log('Sending email to:', selectedBusiness.email)
      console.log('Subject:', emailSubject)
      console.log('Body:', emailBody)
      
      // Simulate email sending
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      alert(`Email sent successfully to ${selectedBusiness.email}`)
      setShowEmailModal(false)
      setSelectedBusiness(null)
      setEmailSubject('')
      setEmailBody('')
    } catch (error: any) {
      alert('Failed to send email')
    } finally {
      setIsSendingEmail(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Businesses</h1>
          <p className="text-gray-600">Manage all registered businesses</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Businesses</p>
              <p className="text-2xl font-bold text-gray-900">{totalRecords}</p>
            </div>
            <Building className="w-8 h-8 text-indigo-600" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Active Businesses</p>
              <p className="text-2xl font-bold text-green-600">
                {businesses.filter(b => b.is_active).length}
              </p>
            </div>
            <Eye className="w-8 h-8 text-green-600" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Current Location</p>
              <p className="text-base font-bold text-purple-600">
                {contextLocation?.name || 'All'}
              </p>
            </div>
            <MapPin className="w-8 h-8 text-purple-600" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Business Categories</p>
              <p className="text-2xl font-bold text-orange-600">
                {businesses.filter(b => b.category_name).length}
              </p>
            </div>
            <Package className="w-8 h-8 text-orange-600" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          {/* Search Input - Wider */}
          <div className="lg:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">Search Businesses</label>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name, email, phone..."
                value={searchTerm}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Location</label>
            <div className="relative" id="location-dropdown">
              {/* Custom Select2-style dropdown */}
              <div className="relative">
                <div className="flex items-center border border-gray-300 rounded-lg focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-transparent">
                  <input
                    type="text"
                    placeholder="Search or select location..."
                    value={locationInputValue}
                    onChange={(e) => handleLocationInputChange(e.target.value)}
                    onFocus={handleLocationInputFocus}
                    onBlur={() => setTimeout(() => setIsLocationDropdownOpen(false), 200)}
                    className="w-full px-3 py-2 border-0 rounded-lg focus:ring-0 focus:outline-none"
                  />
                  {locationInputValue && (
                    <button
                      type="button"
                      onClick={handleLocationClear}
                      className="p-1 mr-2 text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                
                {/* Dropdown options */}
                {isLocationDropdownOpen && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-auto">
                    {/* All Locations option */}
                    <div
                      className="px-3 py-2 hover:bg-gray-100 cursor-pointer border-b border-gray-100"
                      onClick={() => handleLocationFilterChange(null)}
                    >
                      <div className="font-medium text-gray-900">All Locations</div>
                    </div>
                    
                    {/* Current location */}
                    {contextLocation && (
                      <div
                        className="px-3 py-2 hover:bg-gray-100 cursor-pointer border-b border-gray-100 bg-indigo-50"
                        onClick={() => handleLocationSelect(contextLocation)}
                      >
                        <div className="font-medium text-indigo-900">{contextLocation.name}</div>
                        <div className="text-sm text-indigo-600">Current Location</div>
                      </div>
                    )}
                    
                    {/* Filtered locations */}
                    {filteredLocations.map((location: any) => (
                      <div
                        key={location.id}
                        className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                        onClick={() => handleLocationSelect(location)}
                      >
                        <div className="font-medium text-gray-900">{location.name}</div>
                      </div>
                    ))}
                    
                    {/* No results */}
                    {filteredLocations.length === 0 && locationSearchTerm && (
                      <div className="px-3 py-2 text-gray-500 text-center">
                        No locations found
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
            <select
              value={selectedStatus}
              onChange={(e) => handleStatusFilterChange(e.target.value)}
              disabled
              title="Status filtering not yet implemented in backend"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-500 cursor-not-allowed focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              onClick={() => {
                console.log('Resetting all filters')
                setSearchTerm('')
                setSelectedLocation(null)
                setSelectedStatus('')
                setCurrentPage(1)
                setLocationSearchTerm('')
                setLocationInputValue('')
                fetchBusinesses(1)
              }}
              className="w-full bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg"
            >
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* Businesses Table */}
      <div className="bg-white rounded-lg shadow">
        {error && (
          <div className="p-4 bg-red-50 border-l-4 border-red-400">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {loading ? (
          <div className="p-8 text-center">
            <div className="inline-block w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="mt-2 text-gray-600">Loading businesses...</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Business
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Contact
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Category
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {businesses.map(business => (
                    <tr key={business.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10">
                            <div className="h-10 w-10 rounded-full bg-indigo-500 flex items-center justify-center">
                              <span className="text-sm font-medium text-white">
                                {business.name.charAt(0).toUpperCase()}
                              </span>
                            </div>
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">{business.name}</div>
                            <div className="text-sm text-gray-500">{business.business_type}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{business.email}</div>
                        <div className="text-sm text-gray-500">{business.phone}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {business.category_name || 'No category'}
                        </div>
                        <div className="text-sm text-gray-500">
                          {business.business_type || 'N/A'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          business.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {business.is_active ? 'Active' : 'Inactive'}
                        </span>
                        <span className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          business.is_verified
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {business.is_verified ? 'Verified' : 'Unverified'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="relative">
                          <button
                            onClick={() => setOpenDropdownId(openDropdownId === business.id ? null : business.id)}
                            className="inline-flex items-center justify-center p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                            title="More actions"
                          >
                            <MoreVertical className="w-5 h-5" />
                          </button>

                          {/* Dropdown Menu */}
                          {openDropdownId === business.id && (
                            <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
                              {/* Call Option */}
                              {business.phone ? (
                                <a
                                  href={`tel:${business.phone}`}
                                  className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-50 border-b border-gray-100"
                                >
                                  <Phone className="w-4 h-4 text-green-600" />
                                  <span>Call</span>
                                </a>
                              ) : (
                                <div className="flex items-center gap-2 px-4 py-2 text-gray-400 border-b border-gray-100 cursor-not-allowed">
                                  <Phone className="w-4 h-4" />
                                  <span>Call (No phone)</span>
                                </div>
                              )}

                              {/* Mail Option - Show Templates One by One */}
                              <button
                                onClick={() => handleOpenEmailModal(business, 'welcome')}
                                className="w-full flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-blue-50 border-b border-gray-100"
                              >
                                <Mail className="w-4 h-4 text-blue-600" />
                                <span>Welcome Email</span>
                              </button>
                              <button
                                onClick={() => handleOpenEmailModal(business, 'verification')}
                                className="w-full flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-purple-50 border-b border-gray-100"
                              >
                                <Mail className="w-4 h-4 text-purple-600" />
                                <span>Verification Email</span>
                              </button>
                              <button
                                onClick={() => handleOpenEmailModal(business, 'promotion')}
                                className="w-full flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-green-50 border-b border-gray-100"
                              >
                                <Mail className="w-4 h-4 text-green-600" />
                                <span>Promotion Email</span>
                              </button>
                              <button
                                onClick={() => handleOpenEmailModal(business, 'reminder')}
                                className="w-full flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-orange-50 border-b border-gray-100"
                              >
                                <Mail className="w-4 h-4 text-orange-600" />
                                <span>Reminder Email</span>
                              </button>

                              {/* Edit Option */}
                              <button
                                onClick={() => {
                                  handleEditBusiness(business)
                                  setOpenDropdownId(null)
                                }}
                                className="w-full flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-50 border-b border-gray-100"
                              >
                                <Edit className="w-4 h-4 text-blue-600" />
                                <span>Edit</span>
                              </button>

                              {/* Delete Option */}
                              <button
                                onClick={() => {
                                  handleDeleteBusiness(business.id, business.name)
                                  setOpenDropdownId(null)
                                }}
                                className="w-full flex items-center gap-2 px-4 py-2 text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="w-4 h-4" />
                                <span>Delete</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {businesses.length === 0 && !loading && (
              <div className="p-8 text-center">
                <Building className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No businesses found</h3>
                <p className="text-gray-600">Try adjusting your filters or check if businesses are registered.</p>
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-700">Show</span>
                  <select
                    value={pageSize}
                    onChange={(e) => handlePageSizeChange(parseInt(e.target.value))}
                    className="border border-gray-300 rounded px-2 py-1 text-sm"
                  >
                    {pageSizeOptions.map(size => (
                      <option key={size} value={size}>{size}</option>
                    ))}
                  </select>
                  <span className="text-sm text-gray-700">per page</span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-700">
                    {Math.min((currentPage - 1) * pageSize + 1, totalRecords)} - {Math.min(currentPage * pageSize, totalRecords)} of {totalRecords}
                  </span>
                  <div className="flex gap-1">
                    <button
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 1}
                      className="p-1 rounded border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="px-3 py-1 bg-indigo-50 text-indigo-700 rounded text-sm">
                      {currentPage} of {totalPages}
                    </span>
                    <button
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className="p-1 rounded border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Email Modal */}
      {showEmailModal && selectedBusiness && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-xl font-semibold text-gray-900">Send Email</h2>
              <button 
                onClick={() => {
                  setShowEmailModal(false)
                  setSelectedBusiness(null)
                  setEmailSubject('')
                  setEmailBody('')
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">To</label>
                <input
                  type="email"
                  value={selectedBusiness.email}
                  disabled
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Template</label>
                <select
                  value={emailTemplate}
                  onChange={(e) => {
                    const template = e.target.value
                    setEmailTemplate(template)
                    const selectedTemplate = emailTemplates[template]
                    setEmailSubject(selectedTemplate.subject)
                    setEmailBody(selectedTemplate.body)
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
                  <option value="welcome">Welcome Email</option>
                  <option value="verification">Verification Email</option>
                  <option value="promotion">Promotion Email</option>
                  <option value="reminder">Reminder Email</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Subject *</label>
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="Email subject"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Message *</label>
                <textarea
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="Email message"
                  rows={8}
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 p-6 border-t">
              <button
                onClick={() => {
                  setShowEmailModal(false)
                  setSelectedBusiness(null)
                  setEmailSubject('')
                  setEmailBody('')
                }}
                className="px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleSendEmail}
                disabled={isSendingEmail}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSendingEmail ? 'Sending...' : 'Send Email'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Business Modal */}
      {showEditModal && selectedBusiness && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-xl font-semibold text-gray-900">Edit Business</h2>
              <button 
                onClick={() => {
                  setShowEditModal(false)
                  setSelectedBusiness(null)
                  setEditFormData({})
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Business Name *</label>
                  <input
                    type="text"
                    value={editFormData.name || ''}
                    onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="Business name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                  <input
                    type="email"
                    value={editFormData.email || ''}
                    onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="Email"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={editFormData.phone || ''}
                    onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="Phone number"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                  <input
                    type="text"
                    value={editFormData.address || ''}
                    onChange={(e) => setEditFormData({ ...editFormData, address: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="Address"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={editFormData.description || ''}
                  onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="Business description"
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                  <select
                    value={editFormData.is_active ? 'active' : 'inactive'}
                    onChange={(e) => setEditFormData({ ...editFormData, is_active: e.target.value === 'active' })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Verified</label>
                  <select
                    value={editFormData.is_verified ? 'yes' : 'no'}
                    onChange={(e) => setEditFormData({ ...editFormData, is_verified: e.target.value === 'yes' })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  >
                    <option value="yes">Verified</option>
                    <option value="no">Not Verified</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 p-6 border-t">
              <button
                onClick={() => {
                  setShowEditModal(false)
                  setSelectedBusiness(null)
                  setEditFormData({})
                }}
                className="px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEdit}
                disabled={isSubmitting}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Business Details Modal */}
      {showViewModal && selectedBusiness && (
        <BusinessDetailsModal
          business={selectedBusiness}
          onClose={() => {
            setShowViewModal(false)
            setSelectedBusiness(null)
          }}
        />
      )}
    </div>
  )
}

// Business Details Modal Component
const BusinessDetailsModal = ({ business, onClose }: { business: Business, onClose: () => void }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-indigo-500 flex items-center justify-center">
              <span className="text-xl font-bold text-white">
                {business.name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900">{business.name}</h2>
              <p className="text-sm text-gray-600">{business.business_type}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Contact Information</h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-gray-400" />
                  <span className="text-sm">{business.email}</span>
                </div>
                {business.phone && (
                  <div className="flex items-center gap-3">
                    <Phone className="w-5 h-5 text-gray-400" />
                    <span className="text-sm">{business.phone}</span>
                  </div>
                )}
                {business.website && (
                  <div className="flex items-center gap-3">
                    <Globe className="w-5 h-5 text-gray-400" />
                    <span className="text-sm">{business.website}</span>
                  </div>
                )}
              </div>
            </div>

            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Location Details</h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <MapPin className="w-5 h-5 text-gray-400" />
                  <span className="text-sm">{business.location_name}, {business.city_name}</span>
                </div>
                {business.address && (
                  <div className="text-sm text-gray-600">
                    {business.address}
                  </div>
                )}
                {business.latitude && business.longitude && (
                  <div className="text-xs text-gray-500">
                    Coordinates: {business.latitude}, {business.longitude}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Business Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="text-2xl font-bold text-indigo-600">
                {business.category_name ? '1' : '0'}
              </div>
              <div className="text-sm text-gray-600">Categories</div>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="text-2xl font-bold text-green-600">N/A</div>
              <div className="text-sm text-gray-600">Products</div>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="text-2xl font-bold text-orange-600">{business.rating || 'N/A'}</div>
              <div className="text-sm text-gray-600">Rating</div>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <div className={`text-lg font-bold ${business.is_active ? 'text-green-600' : 'text-red-600'}`}>
                {business.is_active ? 'Active' : 'Inactive'}
              </div>
              <div className="text-sm text-gray-600">Status</div>
            </div>
          </div>

          {/* Business Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Business Details</h3>
              <div className="space-y-3">
                {business.owner_name && (
                  <div>
                    <span className="text-sm font-medium text-gray-700">Owner:</span>
                    <span className="text-sm text-gray-600 ml-2">{business.owner_name}</span>
                  </div>
                )}
                {business.established_year && (
                  <div>
                    <span className="text-sm font-medium text-gray-700">Established:</span>
                    <span className="text-sm text-gray-600 ml-2">{business.established_year}</span>
                  </div>
                )}
                {business.delivery_time && (
                  <div>
                    <span className="text-sm font-medium text-gray-700">Delivery Time:</span>
                    <span className="text-sm text-gray-600 ml-2">{business.delivery_time}</span>
                  </div>
                )}
                {business.min_order && (
                  <div>
                    <span className="text-sm font-medium text-gray-700">Min Order:</span>
                    <span className="text-sm text-gray-600 ml-2">₹{business.min_order}</span>
                  </div>
                )}
              </div>
            </div>

            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Additional Information</h3>
              <div className="space-y-3">
                {business.business_hours && (
                  <div>
                    <span className="text-sm font-medium text-gray-700">Business Hours:</span>
                    <div className="text-sm text-gray-600 mt-1">{business.business_hours}</div>
                  </div>
                )}
                {business.description && (
                  <div>
                    <span className="text-sm font-medium text-gray-700">Description:</span>
                    <div className="text-sm text-gray-600 mt-1">{business.description}</div>
                  </div>
                )}
                {business.social_media && (
                  <div>
                    <span className="text-sm font-medium text-gray-700">Social Media:</span>
                    <div className="text-sm text-gray-600 mt-1">{business.social_media}</div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Registration Info */}
          <div className="border-t pt-6">
            <div className="flex justify-between text-sm text-gray-500">
              <span>Registered: {new Date(business.created_at).toLocaleDateString()}</span>
              <span>Last Updated: {new Date(business.updated_at).toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 p-6 border-t">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

export default Businesses
