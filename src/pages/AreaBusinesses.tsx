import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import { Edit, Trash2, Plus, Building, Eye, TrendingUp, MapPin, Phone, Search } from 'lucide-react'
import { useLocation } from '../contexts/LocationContext'

interface AreaBusiness {
  area_business_id: number
  area_id: number
  business_id: number
  area_business_active: boolean
  is_trending: boolean
  area_business_created_at: string
  area_business_updated_at: string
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
  location_id: number | null
  location_name: string | null
  city_id: number | null
  city_name: string | null
  created_at: string
  updated_at: string
}

const AreaBusinesses = () => {
  const [areaBusinesses, setAreaBusinesses] = useState<AreaBusiness[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [totalRecords, setTotalRecords] = useState(0)
  const pageSize = 20

  // Filtering state
  const [selectedArea, setSelectedArea] = useState<number | null>(null)
  const [selectedStatus, setSelectedStatus] = useState<string>('')
  const [trendingFilter, setTrendingFilter] = useState<string>('')
  const [selectedBusiness, setSelectedBusiness] = useState<number | null>(null)

  // Businesses for filter dropdown
  const [businesses, setBusinesses] = useState<any[]>([])
  const [businessesLoading, setBusinessesLoading] = useState(false)

  // Areas for filter dropdown
  const [areas, setAreas] = useState<any[]>([])
  const [areasLoading, setAreasLoading] = useState(false)

  // UI state
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingAreaBusiness, setEditingAreaBusiness] = useState<AreaBusiness | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  // Get location context
  const { selectedLocation } = useLocation()

  // Fetch all areas from admin locations API (same as header)
  const fetchAreas = useCallback(async () => {
    setAreasLoading(true)
    try {
      // Use the same endpoint as the header - /api/v1/admin/locations
      const response = await axios.get('http://localhost:3004/api/v1/admin/locations', {
        params: {
          limit: 200
        },
        headers: {
          Authorization: `Bearer ${localStorage.getItem('admin_token')}`
        }
      })

      console.log('Locations API Response:', response.data)

      // Handle the grouped response format from the API
      const groupedLocations = response.data.locations || []
      let fetchedLocations: any[] = []

      if (groupedLocations.length > 0 && typeof groupedLocations[0] === 'object' && 'locations' in groupedLocations[0]) {
        // Flatten grouped locations into a single array
        fetchedLocations = groupedLocations.flatMap((group: any) => group.locations || [])
      } else {
        // If it's already a flat array, use it directly
        fetchedLocations = groupedLocations as any[]
      }

      console.log(`Total locations fetched: ${fetchedLocations.length}`, fetchedLocations)

      // Sort areas by name
      fetchedLocations.sort((a: any, b: any) => a.name.localeCompare(b.name))

      setAreas(fetchedLocations)
    } catch (err: any) {
      console.error('Failed to fetch areas:', err)
    } finally {
      setAreasLoading(false)
    }
  }, [])

  // Fetch businesses from admin API
  const fetchBusinesses = useCallback(async () => {
    setBusinessesLoading(true)
    try {
      const params: any = {
        limit: 1000
      }

      // If area is selected, filter businesses by area
      if (selectedLocation) {
        params.area = selectedLocation.id
      } else if (selectedArea) {
        params.area = selectedArea
      }

      const response = await axios.get('http://localhost:3004/api/v1/admin/businesses', {
        params,
        headers: {
          Authorization: `Bearer ${localStorage.getItem('admin_token')}`
        }
      })

      if (response.data.businesses) {
        setBusinesses(response.data.businesses)
      }
    } catch (err: any) {
      console.error('Failed to fetch businesses:', err)
    } finally {
      setBusinessesLoading(false)
    }
  }, [selectedLocation, selectedArea])

  // Fetch area businesses
  const fetchAreaBusinesses = useCallback(async (page = currentPage) => {
    setLoading(true)
    setError('')
    try {
      const params: any = {
        page,
        limit: pageSize
      }

      // Use selected location as area_id if available
      if (selectedLocation) {
        params.area_id = selectedLocation.id
      } else if (selectedArea) {
        params.area_id = selectedArea
      }

      if (selectedStatus) {
        params.is_active = selectedStatus === 'active'
      }

      if (trendingFilter) {
        params.is_trending = trendingFilter === 'trending'
      }

      const response = await axios.get('/api/v1/area-businesses', {
        params,
        headers: {
          Authorization: `Bearer ${localStorage.getItem('admin_token')}`
        }
      })

      if (response.data.success) {
        setAreaBusinesses(response.data.area_businesses)
        setTotalRecords(response.data.pagination.total)
        setCurrentPage(page)
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to fetch area businesses')
    } finally {
      setLoading(false)
    }
  }, [currentPage, selectedLocation, selectedArea, selectedStatus, trendingFilter])

  // Load areas on mount
  useEffect(() => {
    fetchAreas()
  }, [fetchAreas])

  // Load businesses when area changes
  useEffect(() => {
    fetchBusinesses()
  }, [fetchBusinesses])

  // Load data on mount and when filters change
  useEffect(() => {
    fetchAreaBusinesses(1)
  }, [selectedLocation, selectedArea, selectedStatus, trendingFilter, selectedBusiness])

  // Handle filters
  const handleAreaFilterChange = (areaId: number | null) => {
    setSelectedArea(areaId)
    setCurrentPage(1)
  }

  const handleStatusFilterChange = (status: string) => {
    setSelectedStatus(status)
    setCurrentPage(1)
  }

  const handleTrendingFilterChange = (trending: string) => {
    setTrendingFilter(trending)
    setCurrentPage(1)
  }

  const handleBusinessFilterChange = (businessId: number | null) => {
    setSelectedBusiness(businessId)
    setCurrentPage(1)
  }

  // Handle CRUD operations
  const handleCreate = () => {
    setShowAddModal(true)
  }

  const handleEdit = (areaBusiness: AreaBusiness) => {
    setEditingAreaBusiness(areaBusiness)
    setShowEditModal(true)
  }

  const handleDelete = async (areaBusinessId: number) => {
    if (!window.confirm('Are you sure you want to delete this area business association?')) {
      return
    }

    try {
      await axios.delete(`/api/v1/area-businesses/${areaBusinessId}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('admin_token')}`
        }
      })
      fetchAreaBusinesses(currentPage)
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to delete area business association')
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Area Businesses</h1>
          <p className="text-gray-600">Manage business-area associations</p>
        </div>
        <button
          onClick={handleCreate}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Area Business
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Area Businesses</p>
              <p className="text-2xl font-bold text-gray-900">{totalRecords}</p>
            </div>
            <Building className="w-8 h-8 text-indigo-600" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Active</p>
              <p className="text-2xl font-bold text-green-600">
                {areaBusinesses.filter(ab => ab.area_business_active).length}
              </p>
            </div>
            <Eye className="w-8 h-8 text-green-600" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Trending</p>
              <p className="text-2xl font-bold text-purple-600">
                {areaBusinesses.filter(ab => ab.is_trending).length}
              </p>
            </div>
            <TrendingUp className="w-8 h-8 text-purple-600" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Current Area</p>
              <p className="text-2xl font-bold text-blue-600">
                {selectedLocation?.name || 'All Areas'}
              </p>
            </div>
            <MapPin className="w-8 h-8 text-blue-600" />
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
              <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name, email, phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Area</label>
            <select
              value={selectedArea || ''}
              onChange={(e) => handleAreaFilterChange(e.target.value ? parseInt(e.target.value) : null)}
              disabled={areasLoading}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:bg-gray-100"
            >
              <option value="">All Areas</option>
              {areas.map(area => (
                <option key={area.id} value={area.id}>
                  {area.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
            <select
              value={selectedStatus}
              onChange={(e) => handleStatusFilterChange(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Trending</label>
            <select
              value={trendingFilter}
              onChange={(e) => handleTrendingFilterChange(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            >
              <option value="">All</option>
              <option value="trending">Trending</option>
              <option value="not-trending">Not Trending</option>
            </select>
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="text-sm text-red-700">{error}</div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Business
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Area
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Location
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Trending
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {areaBusinesses.map((areaBusiness) => (
                <tr key={areaBusiness.area_business_id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{areaBusiness.name}</div>
                      <div className="text-sm text-gray-500">{areaBusiness.email}</div>
                      {areaBusiness.phone && (
                        <div className="text-sm text-gray-500">{areaBusiness.phone}</div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">Area {areaBusiness.area_id}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {areaBusiness.location_name || 'N/A'}
                    </div>
                    {areaBusiness.city_name && (
                      <div className="text-sm text-gray-500">{areaBusiness.city_name}</div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      areaBusiness.area_business_active
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {areaBusiness.area_business_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {areaBusiness.is_trending && (
                      <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">
                        <TrendingUp className="w-3 h-3 mr-1" />
                        Trending
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center gap-3">
                      {/* Call Button */}
                      {areaBusiness.phone && (
                        <a
                          href={`tel:${areaBusiness.phone}`}
                          className="inline-flex items-center gap-1 px-3 py-1 bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition-colors"
                          title={`Call ${areaBusiness.phone}`}
                        >
                          <Phone className="w-4 h-4" />
                          <span className="text-xs font-medium">Call</span>
                        </a>
                      )}
                      {!areaBusiness.phone && (
                        <span className="inline-flex items-center gap-1 px-3 py-1 bg-gray-50 text-gray-400 rounded-lg cursor-not-allowed" title="No phone number">
                          <Phone className="w-4 h-4" />
                          <span className="text-xs font-medium">Call</span>
                        </span>
                      )}
                      
                      {/* Edit Button */}
                      <button
                        onClick={() => handleEdit(areaBusiness)}
                        className="inline-flex items-center gap-1 px-3 py-1 bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100 transition-colors"
                        title="Edit area business"
                      >
                        <Edit className="w-4 h-4" />
                        <span className="text-xs font-medium">Edit</span>
                      </button>
                      
                      {/* Delete Button */}
                      <button
                        onClick={() => handleDelete(areaBusiness.area_business_id)}
                        className="inline-flex items-center gap-1 px-3 py-1 bg-red-50 text-red-700 rounded-lg hover:bg-red-100 transition-colors"
                        title="Delete area business"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span className="text-xs font-medium">Delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {areaBusinesses.length === 0 && (
          <div className="text-center py-12">
            <Building className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No area businesses found</h3>
            <p className="mt-1 text-sm text-gray-500">
              Get started by adding a new area business association.
            </p>
          </div>
        )}

        {/* Pagination */}
        {totalRecords > pageSize && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-white">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-700">
                Showing {Math.min((currentPage - 1) * pageSize + 1, totalRecords)} - {Math.min(currentPage * pageSize, totalRecords)} of {totalRecords}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  if (currentPage > 1) {
                    setCurrentPage(currentPage - 1)
                  }
                }}
                disabled={currentPage === 1}
                className="px-3 py-1 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <span className="text-sm text-gray-700">
                Page {currentPage}
              </span>
              <button
                onClick={() => {
                  if (currentPage * pageSize < totalRecords) {
                    setCurrentPage(currentPage + 1)
                  }
                }}
                disabled={currentPage * pageSize >= totalRecords}
                className="px-3 py-1 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default AreaBusinesses
