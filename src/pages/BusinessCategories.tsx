import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import { Edit, Trash2, Plus, Search, ChevronLeft, ChevronRight, X, Building, Package, Eye, MoreVertical } from 'lucide-react'
import { useLocation } from '../contexts/LocationContext'

interface BusinessCategory {
  id: number
  business_id: number
  business_name: string
  business_email: string
  name: string
  description: string | null
  icon: string | null
  color: string | null
  is_active: boolean
  product_count: number
  created_at: string
  updated_at: string
}

// Emoji mapping for common category names
const CATEGORY_EMOJI_MAP: { [key: string]: string } = {
  'clothing': '👕', 'apparel': '👕', 'fashion': '👕',
  'food': '🍔', 'restaurant': '🍔', 'burger': '🍔', 'pizza': '🍕',
  'coffee': '☕', 'cafe': '☕', 'drinks': '🥤',
  'home': '🏠', 'furniture': '🪑', 'garden': '🌿',
  'electronics': '💻', 'computer': '💻', 'laptop': '💻', 'tech': '⚙️',
  'book': '📚', 'education': '🎓', 'library': '📚',
  'health': '🏥', 'medical': '💊', 'pharmacy': '💊',
  'auto': '🚗', 'car': '🚗', 'vehicle': '🚗',
  'beauty': '💄', 'cosmetic': '💄', 'salon': '✂️',
  'sport': '⚽', 'fitness': '🏋️', 'gym': '🏋️',
  'game': '🎮', 'entertainment': '🎬', 'toy': '🧸',
  'travel': '✈️', 'hotel': '🏨', 'tour': '🗺️',
  'shop': '🛍️', 'store': '🏪', 'retail': '🏬',
  'dessert': '🍰', 'cake': '🍰', 'sweet': '🍪',
  'juice': '🧃',
  'meat': '🍖', 'chicken': '🍗', 'beef': '🥩',
  'veg': '🥬', 'vegetable': '🥬', 'organic': '🥗',
  'combo': '🍱', 'meal': '🍲',
}

const getEmojiForCategory = (category: BusinessCategory): string => {
  const name = category.name.toLowerCase()
  
  // Check if icon is a valid emoji (not text or empty)
  if (category.icon && category.icon.trim() && category.icon !== '?' && /\p{Emoji}/u.test(category.icon)) {
    return category.icon
  }
  
  // Try to find matching emoji from name
  for (const [keyword, emoji] of Object.entries(CATEGORY_EMOJI_MAP)) {
    if (name.includes(keyword)) {
      return emoji
    }
  }
  
  // Fallback to first letter
  return category.name.charAt(0).toUpperCase()
}

const BusinessCategories = () => {
  const [categories, setCategories] = useState<BusinessCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Get location context
  const { selectedLocation, selectedCity: contextCity } = useLocation()

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [totalRecords, setTotalRecords] = useState(0)
  const [pageSize, setPageSize] = useState(12)
  const [totalPages, setTotalPages] = useState(0)

  // Filtering state
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedBusiness, setSelectedBusiness] = useState<number | null>(null)
  const [selectedStatus, setSelectedStatus] = useState<string>('')
  const [selectedArea, setSelectedArea] = useState<number | null>(selectedLocation?.id || null)
  const [selectedCity, setSelectedCity] = useState<number | null>(contextCity?.id || null)

  // Businesses for filter dropdown
  const [businesses, setBusinesses] = useState<any[]>([])
  
  // Areas for filter dropdown
  const [areas, setAreas] = useState<any[]>([])

  // Update selected area when location changes
  useEffect(() => {
    setSelectedArea(selectedLocation?.id || null)
  }, [selectedLocation])

  // Update selected city when city changes
  useEffect(() => {
    setSelectedCity(contextCity?.id || null)
  }, [contextCity])

  // UI state
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingCategory, setEditingCategory] = useState<BusinessCategory | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [openDropdownId, setOpenDropdownId] = useState<number | null>(null)
  const [deleteError, setDeleteError] = useState<{ message: string; categoryId: number } | null>(null)

  const pageSizeOptions = [6, 12, 24, 48]

  // Debounced search
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState(searchTerm)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm)
    }, 500)
    return () => clearTimeout(timer)
  }, [searchTerm])

  // Fetch areas for filtering based on selected city (or all areas if no city selected)
  const fetchAreas = useCallback(async () => {
    try {
      // Get all area-businesses data to find areas with businesses
      const response = await axios.get('/api/v1/area-businesses', {
        params: {
          page: 1,
          limit: 100 // Get first page with max records
        },
        headers: {
          Authorization: `Bearer ${localStorage.getItem('admin_token')}`
        }
      })
      
      if (response.data.success) {
        let areaBusinesses = response.data.area_businesses
        
        // Check if there are more pages and fetch them
        if (response.data.pagination && response.data.pagination.pages > 1) {
          for (let page = 2; page <= response.data.pagination.pages; page++) {
            try {
              const nextPageResponse = await axios.get('/api/v1/area-businesses', {
                params: {
                  page,
                  limit: 100
                },
                headers: {
                  Authorization: `Bearer ${localStorage.getItem('admin_token')}`
                }
              })
              
              if (nextPageResponse.data.success) {
                areaBusinesses = [...areaBusinesses, ...nextPageResponse.data.area_businesses]
              }
            } catch (pageError) {
              console.error(`Failed to fetch page ${page}:`, pageError)
            }
          }
        }
        
        console.log('Total area-businesses records fetched:', areaBusinesses.length)
        
        // Filter by city only if a city is selected
        let filteredAreas = areaBusinesses
        if (selectedCity) {
          filteredAreas = filteredAreas.filter((ab: any) => ab.city_id === selectedCity)
        }
        
        // Extract unique areas from filtered data
        const uniqueAreas = filteredAreas
          .reduce((acc: any[], ab: any) => {
            if (!acc.find((a: any) => a.id === ab.area_id)) {
              acc.push({
                id: ab.area_id,
                name: ab.location_name || ab.area_name || `Area ${ab.area_id}`
              })
            }
            return acc
          }, [])
        
        // Sort areas by name
        uniqueAreas.sort((a: any, b: any) => a.name.localeCompare(b.name))
        
        console.log('Total unique areas found:', uniqueAreas.length)
        console.log('Areas:', uniqueAreas.map(a => ({ id: a.id, name: a.name })))
        
        setAreas(uniqueAreas)
      }
    } catch (error) {
      console.error('Failed to fetch areas:', error)
      
      // Fallback: Use current location if it matches the city or use empty array
      if (selectedLocation && (!selectedCity || selectedLocation.city_id === selectedCity)) {
        setAreas([{
          id: selectedLocation.id,
          name: selectedLocation.name
        }])
      } else {
        setAreas([])
      }
    }
  }, [selectedCity, selectedLocation])

  // Fetch businesses for filtering using area-businesses API
  const fetchBusinesses = useCallback(async () => {
    try {
      let allAreaBusinesses: any[] = []
      let page = 1
      const maxLimit = 100 // API max limit per page
      let hasMore = true

      // Fetch all pages to get complete business list
      while (hasMore) {
        const params: any = {
          page,
          limit: maxLimit
        }

        const response = await axios.get('/api/v1/area-businesses', {
          params,
          headers: {
            Authorization: `Bearer ${localStorage.getItem('admin_token')}`
          }
        })
        
        if (response.data.success) {
          allAreaBusinesses = [...allAreaBusinesses, ...response.data.area_businesses]
          
          // Check if there are more pages
          const pagination = response.data.pagination
          if (pagination && pagination.pages > page) {
            page++
          } else {
            hasMore = false
          }
        } else {
          hasMore = false
        }
      }
      
      // Filter the results
      let areaBusinesses = allAreaBusinesses
      
      // Only filter by area if a specific area is selected
      if (selectedArea) {
        areaBusinesses = areaBusinesses.filter((ab: any) => ab.area_id === selectedArea)
      }
      // Only filter by city if city is selected but no area is selected
      else if (selectedCity) {
        areaBusinesses = areaBusinesses.filter((ab: any) => ab.city_id === selectedCity)
      }
      // If neither area nor city is selected, show all businesses
      
      // Extract unique businesses from area_businesses
      const uniqueBusinesses = areaBusinesses.reduce((acc: any[], ab: any) => {
        if (!acc.find(b => b.id === ab.business_id)) {
          acc.push({
            id: ab.business_id,
            name: ab.name,
            email: ab.email
          })
        }
        return acc
      }, [])
      
      // Sort businesses by name
      uniqueBusinesses.sort((a: any, b: any) => a.name.localeCompare(b.name))
      
      setBusinesses(uniqueBusinesses)
    } catch (error: any) {
      console.error('Failed to fetch businesses from area-businesses:', error)
      
      // Fallback: Try to get businesses from categories
      try {
        const params: any = {
          page: 1,
          limit: 1000
        }
        
        const categoriesResponse = await axios.get('http://localhost:3004/api/v1/admin/business-categories', {
          params,
          headers: {
            Authorization: `Bearer ${localStorage.getItem('admin_token')}`
          }
        })
        
        if (categoriesResponse.data.success) {
          let allCategories = categoriesResponse.data.categories
          
          // If area or city is selected, filter categories by area businesses
          if (selectedArea || selectedCity) {
            try {
              const areaParams: any = { limit: 1000 }
              if (selectedArea) areaParams.area_id = selectedArea
              
              const areaBusinessesResponse = await axios.get('/api/v1/area-businesses', {
                params: areaParams,
                headers: {
                  Authorization: `Bearer ${localStorage.getItem('admin_token')}`
                }
              })
              
              if (areaBusinessesResponse.data.success) {
                let businessIds = areaBusinessesResponse.data.area_businesses.map((ab: any) => ab.business_id)
                
                // Filter by city if selected (but only when showing all areas)
                if (selectedCity && !selectedArea) {
                  const cityBusinessIds = areaBusinessesResponse.data.area_businesses
                    .filter((ab: any) => ab.city_id === selectedCity)
                    .map((ab: any) => ab.business_id)
                  businessIds = cityBusinessIds
                }
                
                allCategories = allCategories.filter((category: any) => businessIds.includes(category.business_id))
              }
            } catch (areaError) {
              console.error('Failed to filter by area/city in fallback:', areaError)
            }
          }
          
          // Extract unique businesses from categories
          const uniqueBusinesses = allCategories.reduce((acc: any[], category: any) => {
            if (!acc.find(b => b.id === category.business_id)) {
              acc.push({
                id: category.business_id,
                name: category.business_name,
                email: category.business_email
              })
            }
            return acc
          }, [])
          
          // Sort businesses by name
          uniqueBusinesses.sort((a: any, b: any) => a.name.localeCompare(b.name))
          
          setBusinesses(uniqueBusinesses)
        }
      } catch (fallbackError) {
        console.error('Fallback also failed:', fallbackError)
      }
    }
  }, [selectedCity, selectedArea])

  // Fetch categories
  const fetchCategories = useCallback(async (page = 1) => {
    setLoading(true)
    setError('')
    try {
      const params: any = {
        page,
        limit: pageSize,
        search: debouncedSearchTerm
      }

      // Filter by selected area
      if (selectedArea) {
        params.area_id = selectedArea
      }

      if (selectedBusiness) {
        params.business_id = selectedBusiness
      }

      if (selectedStatus) {
        params.status = selectedStatus
      }

      const response = await axios.get('http://localhost:3004/api/v1/admin/business-categories', {
        params,
        headers: {
          Authorization: `Bearer ${localStorage.getItem('admin_token')}`
        }
      })

      if (response.data.success) {
        console.log('Categories fetched:', response.data)
        setCategories(response.data.categories)
        setTotalRecords(response.data.pagination.total)
        setTotalPages(response.data.pagination.pages)
        setCurrentPage(page)
      } else {
        console.error('API returned success: false', response.data)
        setError('Failed to fetch categories')
      }
    } catch (err: any) {
      console.error('Fetch categories error:', err)
      setError(err.response?.data?.error || 'Failed to fetch categories')
    } finally {
      setLoading(false)
    }
  }, [pageSize, debouncedSearchTerm, selectedBusiness, selectedStatus, selectedArea])

  // Load data on mount and when filters change
  useEffect(() => {
    fetchAreas()
  }, [fetchAreas])

  useEffect(() => {
    fetchBusinesses()
  }, [fetchBusinesses])

  // Fetch categories on mount
  useEffect(() => {
    fetchCategories(1)
  }, [fetchCategories])

  // Fetch categories when filters change
  useEffect(() => {
    setCurrentPage(1)
    fetchCategories(1)
  }, [debouncedSearchTerm, selectedBusiness, selectedStatus, pageSize, selectedArea, fetchCategories])

  // Handle pagination
  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    fetchCategories(page)
  }

  const handlePageSizeChange = (size: number) => {
    setPageSize(size)
    setCurrentPage(1)
    fetchCategories(1)
  }

  // Handle filters
  const handleSearchChange = (value: string) => {
    setSearchTerm(value)
    setCurrentPage(1)
  }

  const handleCityFilterChange = (cityId: number | null) => {
    setSelectedCity(cityId)
    setSelectedArea(null) // Reset area when city changes
    setSelectedBusiness(null) // Reset business when city changes
    setCurrentPage(1)
  }

  const handleAreaFilterChange = (areaId: number | null) => {
    setSelectedArea(areaId)
    setSelectedBusiness(null) // Reset business filter when area changes
    setCurrentPage(1)
  }

  const handleBusinessFilterChange = (businessId: number | null) => {
    setSelectedBusiness(businessId)
    setCurrentPage(1)
  }

  const handleStatusFilterChange = (status: string) => {
    setSelectedStatus(status)
    setCurrentPage(1)
  }

  // Handle CRUD operations
  const handleCreate = () => {
    setEditingCategory(null)
    setShowAddModal(true)
  }

  const handleEdit = (category: BusinessCategory) => {
    setEditingCategory(category)
    setShowEditModal(true)
  }

  const handleDelete = async (categoryId: number) => {
    if (!window.confirm('Are you sure you want to delete this business category?')) {
      return
    }

    try {
      await axios.delete(`http://localhost:3004/api/v1/admin/business-categories/${categoryId}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('admin_token')}`
        }
      })
      setDeleteError(null)
      fetchCategories(currentPage)
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.response?.data?.error || 'Failed to delete category'
      setDeleteError({
        message: errorMessage,
        categoryId
      })
      // Auto-clear error after 5 seconds
      setTimeout(() => setDeleteError(null), 5000)
    }
  }

  const handleSubmit = async (data: any) => {
    try {
      const submitData = {
        business_id: parseInt(data.business_id),
        name: data.name,
        description: data.description || null,
        icon: data.icon || null,
        color: data.color,
        is_active: data.is_active
      }

      if (editingCategory) {
        await axios.put(`http://localhost:3004/api/v1/admin/business-categories/${editingCategory.id}`, submitData, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('admin_token')}`
          }
        })
      } else {
        await axios.post('http://localhost:3004/api/v1/admin/business-categories', submitData, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('admin_token')}`
          }
        })
      }
      
      fetchCategories(editingCategory ? currentPage : 1)
      setShowAddModal(false)
      setShowEditModal(false)
      setEditingCategory(null)
    } catch (error: any) {
      alert(error.response?.data?.error || 'Operation failed')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Business Categories</h1>
          <p className="text-gray-600">Manage categories for all businesses</p>
        </div>
        <button
          onClick={handleCreate}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Category
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Categories</p>
              <p className="text-2xl font-bold text-gray-900">
                {loading ? '...' : totalRecords}
              </p>
            </div>
            <Package className="w-8 h-8 text-indigo-600" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Businesses</p>
              <p className="text-2xl font-bold text-green-600">
                {businesses.length}
              </p>
            </div>
            <Eye className="w-8 h-8 text-green-600" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Current Location</p>
              <p className="text-base font-bold text-blue-600">
                {selectedLocation?.name || 'All Locations'}
              </p>
              {selectedLocation && (
                <p className="text-xs text-gray-500">ID: {selectedLocation.id}</p>
              )}
            </div>
            <Building className="w-8 h-8 text-blue-600" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          {/* Search Input - Wider */}
          <div className="lg:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">Search Categories</label>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name, business, description..."
                value={searchTerm}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Business</label>
            <select
              value={selectedBusiness || ''}
              onChange={(e) => handleBusinessFilterChange(e.target.value ? parseInt(e.target.value) : null)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            >
              <option value="">All Businesses</option>
              {businesses.map(business => (
                <option key={business.id} value={business.id}>
                  {business.name}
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
          <div className="flex items-end">
            <button
              onClick={() => {
                setSearchTerm('')
                setSelectedBusiness(null)
                setSelectedStatus('')
              }}
              className="w-full px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* Categories Grid */}
      <div className="bg-white rounded-lg shadow">
        {error && (
          <div className="p-4 bg-red-50 border-l-4 border-red-400">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {loading ? (
          <div className="p-8 text-center">
            <div className="inline-block w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="mt-2 text-gray-600">Loading categories...</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 p-6">
              {categories.map(category => (
                <div key={category.id} className="relative">
                  {deleteError && deleteError.categoryId === category.id && (
                    <div className="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 bg-red-500 text-white px-3 py-2 rounded-lg text-sm z-50 shadow-lg whitespace-nowrap">
                      {deleteError.message}
                      <div className="absolute -top-1 left-1/2 transform -translate-x-1/2 w-2 h-2 bg-red-500 rotate-45"></div>
                    </div>
                  )}
                  <div className={`bg-white border rounded-lg p-5 hover:shadow-lg transition-all duration-200 ${
                    deleteError && deleteError.categoryId === category.id ? 'border-red-300' : 'border-gray-200'
                  }`}>
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3 flex-1">
                        <div
                          className="w-14 h-14 rounded-full flex items-center justify-center flex-shrink-0"
                          style={{ backgroundColor: category.color || '#1890ff' }}
                        >
                          {(() => {
                            const emoji = getEmojiForCategory(category)
                            const isEmoji = /\p{Emoji}/u.test(emoji)
                            return isEmoji ? (
                              <span className="text-2xl">{emoji}</span>
                            ) : (
                              <span className="text-lg text-white font-semibold">{emoji}</span>
                            )
                          })()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-gray-900 truncate">{category.name}</h3>
                          <p className="text-sm text-gray-600 truncate">{category.business_name}</p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {category.description && (
                        <p className="text-sm text-gray-600 line-clamp-2">{category.description}</p>
                      )}
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">
                          {category.product_count} products
                        </span>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          category.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {category.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                      <div className="text-xs text-gray-500 pt-2 border-t border-gray-100">
                        Created: {new Date(category.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>

                  {/* Dropdown Menu - Outside Card */}
                  <button
                    onClick={() => setOpenDropdownId(openDropdownId === category.id ? null : category.id)}
                    className="absolute top-2 right-2 p-2 text-gray-400 hover:bg-gray-100 rounded transition-colors z-20"
                  >
                    <MoreVertical className="w-5 h-5" />
                  </button>

                  {openDropdownId === category.id && (
                    <div className="absolute top-10 right-2 w-40 bg-white border border-gray-200 rounded-lg shadow-lg z-30">
                      <button
                        onClick={() => {
                          handleEdit(category)
                          setOpenDropdownId(null)
                        }}
                        className="w-full flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-50 border-b border-gray-100"
                      >
                        <Edit className="w-4 h-4 text-blue-600" />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => {
                          handleDelete(category.id)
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
              ))}
            </div>

            {categories.length === 0 && !loading && (
              <div className="p-8 text-center">
                <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No categories found</h3>
                <p className="text-gray-600">Try adjusting your filters or create a new category.</p>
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

      {/* Add/Edit Modal */}
      {(showAddModal || showEditModal) && (
        <CategoryModal
          isOpen={showAddModal || showEditModal}
          onClose={() => {
            setShowAddModal(false)
            setShowEditModal(false)
            setEditingCategory(null)
          }}
          onSubmit={handleSubmit}
          category={editingCategory}
          isEditing={showEditModal}
          businesses={businesses}
        />
      )}
    </div>
  )
}

// Category Modal Component - Right Side Canvas
const CategoryModal = ({ isOpen, onClose, onSubmit, category, isEditing, businesses }: {
  isOpen: boolean
  onClose: () => void
  onSubmit: (values: any) => void
  category: BusinessCategory | null
  isEditing: boolean
  businesses?: any[]
}) => {
  const [formData, setFormData] = useState({
    business_id: category?.business_id.toString() || '',
    name: category?.name || '',
    description: category?.description || '',
    icon: category?.icon || '',
    color: category?.color || '#3B82F6',
    is_active: category?.is_active ?? true
  })

  useEffect(() => {
    if (category) {
      setFormData({
        business_id: category.business_id.toString(),
        name: category.name,
        description: category.description || '',
        icon: category.icon || '',
        color: category.color || '#3B82F6',
        is_active: category.is_active
      })
    } else {
      setFormData({
        business_id: '',
        name: '',
        description: '',
        icon: '',
        color: '#3B82F6',
        is_active: true
      })
    }
  }, [category])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.business_id || !formData.name) {
      alert('Business and category name are required')
      return
    }
    onSubmit(formData)
  }

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 z-30 transition-opacity"
        onClick={onClose}
      />
      
      {/* Right Side Canvas */}
      <div className="fixed top-0 right-0 h-full w-full max-w-md bg-white shadow-2xl z-40 overflow-y-auto transition-transform duration-300 ease-out">
        <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex items-center justify-between z-30">
          <h2 className="text-lg font-semibold text-gray-900">
            {isEditing ? 'Edit Category' : 'Add New Category'}
          </h2>
          <button 
            onClick={onClose} 
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Business *</label>
            <select
              value={formData.business_id}
              onChange={(e) => setFormData(prev => ({ ...prev, business_id: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              required
              disabled={isEditing}
            >
              <option value="">Select a business</option>
              {businesses && businesses.map(business => (
                <option key={business.id} value={business.id}>
                  {business.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Category Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              placeholder="Enter category name"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Icon *</label>
            <div className="flex items-center gap-3">
              <input
                type="text"
                value={formData.icon}
                onChange={(e) => setFormData(prev => ({ ...prev, icon: e.target.value }))}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="📦"
                maxLength={2}
                required
              />
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center text-lg flex-shrink-0"
                style={{ backgroundColor: formData.color }}
              >
                <span className="text-xl">{formData.icon || '📦'}</span>
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-1">Use emoji icons (e.g., 🍕, 🍔, 🥐, 🍰)</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              placeholder="Enter category description"
              rows={3}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Color</label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={formData.color}
                onChange={(e) => setFormData(prev => ({ ...prev, color: e.target.value }))}
                className="w-20 h-10 px-1 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent cursor-pointer"
              />
              <input
                type="text"
                value={formData.color}
                onChange={(e) => setFormData(prev => ({ ...prev, color: e.target.value }))}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="#1890ff"
                pattern="^#[0-9A-Fa-f]{6}$"
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">Choose a background color for the icon</p>
          </div>

          {isEditing && (
            <div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
                  className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-sm font-medium text-gray-700">Active</span>
              </label>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors"
            >
              {isEditing ? 'Update Category' : 'Create Category'}
            </button>
          </div>
        </form>
      </div>
    </>
  )
}

export default BusinessCategories
