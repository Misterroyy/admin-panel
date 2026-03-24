import { useState, useEffect } from 'react'
import axios from 'axios'
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Tag,
  Palette,
  X,
  CheckCircle,
  ChevronLeft,
  ChevronRight
} from 'lucide-react'
import { useLocation } from '../contexts/LocationContext'

interface Category {
  id: number
  name: string
  description?: string
  icon?: string
  color: string
  city_id?: number
  location_id?: number
  is_active: boolean
  created_at: string
  updated_at: string
}

interface FormData {
  name: string
  description: string
  icon: string
  color: string
  city_id: string
  location_id: string
}

const Categories = () => {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [formData, setFormData] = useState<FormData>({
    name: '',
    description: '',
    icon: '',
    color: '#3B82F6',
    city_id: '',
    location_id: ''
  })

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(12)
  const [totalRecords, setTotalRecords] = useState(0)

  // Get location context
  const { selectedLocation, selectedCity } = useLocation()

  useEffect(() => {
    if (selectedLocation) {
      fetchCategories()
    }
  }, [selectedLocation, currentPage, pageSize])

  const fetchCategories = async () => {
    if (!selectedLocation) return

    try {
      setLoading(true)
      const params = new URLSearchParams()
      params.append('limit', pageSize.toString())
      params.append('offset', ((currentPage - 1) * pageSize).toString())
      params.append('location', selectedLocation.id.toString())
      
      if (selectedCity) {
        params.append('city', selectedCity.id.toString())
      }

      const response = await axios.get(`http://localhost:3004/api/v1/admin/categories?${params}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('admin_token')}`
        }
      })
      setCategories(response.data.categories || [])
      setTotalRecords(response.data.pagination?.total || 0)
    } catch (error) {
      console.error('Error fetching categories:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAddCategory = async () => {
    try {
      setIsSaving(true)

      const categoryData = {
        name: formData.name,
        description: formData.description || undefined,
        icon: formData.icon || undefined,
        color: formData.color,
        city_id: formData.city_id ? parseInt(formData.city_id) : undefined,
        location_id: formData.location_id ? parseInt(formData.location_id) : undefined
      }

      await axios.post('http://localhost:3004/api/v1/admin/categories', categoryData, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('admin_token')}`
        }
      })

      setFormData({
        name: '',
        description: '',
        icon: '',
        color: '#3B82F6',
        city_id: '',
        location_id: ''
      })
      setShowAddModal(false)
      fetchCategories()

      alert('Category added successfully!')
    } catch (error: any) {
      console.error('Error adding category:', error)
      alert(error.response?.data?.message || 'Error adding category')
    } finally {
      setIsSaving(false)
    }
  }

  const handleEdit = (category: Category) => {
    setEditingCategory(category)
    setFormData({
      name: category.name,
      description: category.description || '',
      icon: category.icon || '',
      color: category.color,
      city_id: category.city_id?.toString() || '',
      location_id: category.location_id?.toString() || ''
    })
    setShowAddModal(true)
  }

  const handleUpdate = async () => {
    if (!editingCategory) return

    try {
      setIsSaving(true)

      const categoryData = {
        name: formData.name,
        description: formData.description || undefined,
        icon: formData.icon || undefined,
        color: formData.color,
        city_id: formData.city_id ? parseInt(formData.city_id) : undefined,
        location_id: formData.location_id ? parseInt(formData.location_id) : undefined
      }

      await axios.put(`http://localhost:3004/api/v1/admin/categories/${editingCategory.id}`, categoryData, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('admin_token')}`
        }
      })

      setFormData({
        name: '',
        description: '',
        icon: '',
        color: '#3B82F6',
        city_id: '',
        location_id: ''
      })
      setShowAddModal(false)
      setEditingCategory(null)
      fetchCategories()

      alert('Category updated successfully!')
    } catch (error: any) {
      console.error('Error updating category:', error)
      alert(error.response?.data?.message || 'Error updating category')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (categoryId: number) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return

    try {
      await axios.delete(`http://localhost:3004/api/v1/admin/categories/${categoryId}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('admin_token')}`
        }
      })
      fetchCategories()
      alert('Category deleted successfully!')
    } catch (error: any) {
      console.error('Error deleting category:', error)
      alert(error.response?.data?.message || 'Error deleting category')
    }
  }

  const handleCancel = () => {
    setShowAddModal(false)
    setEditingCategory(null)
    setFormData({
      name: '',
      description: '',
      icon: '',
      color: '#3B82F6',
      city_id: '',
      location_id: ''
    })
  }

  const filteredCategories = categories.filter(category =>
    category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    category.description?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const totalPages = Math.ceil(totalRecords / pageSize)

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
  }

  const colorOptions = [
    '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
    '#EC4899', '#14B8A6', '#F97316', '#22C55E', '#DC2626'
  ]

  const commonEmojis = [
    '🍕', '🍔', '🍟', '🍗', '🍜', '🍱', '🍛', '🍝',
    '🛒', '🛍️', '👕', '👗', '👠', '👜', '💄', '💍',
    '📱', '💻', '⌚', '📷', '🎮', '🎧', '📺', '🖥️',
    '🏠', '🛋️', '🛏️', '🚗', '🏍️', '🚲', '✈️', '🏨',
    '📚', '✏️', '🎨', '🎭', '🎪', '🎬', '🎵', '🎸',
    '⚽', '🏀', '🎾', '🏐', '🏋️', '🧘', '🏃', '🚴',
    '💊', '🏥', '💉', '🩺', '🦷', '👓', '🧴', '🧼',
    '🌸', '🌺', '🌻', '🌷', '🌹', '🎁', '🎀', '🎂'
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Categories</h1>
          <p className="text-gray-600 mt-1">
            {selectedLocation ? `Showing categories for ${selectedLocation.name}` : 'Select a location to view categories'}
          </p>
          {selectedLocation && (
            <p className="text-sm text-gray-500 mt-1">
              Page {currentPage} of {totalPages || 1} • {totalRecords} total categories
            </p>
          )}
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Category
        </button>
      </div>

      {/* Search and Stats */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search categories..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div className="flex items-center text-sm text-gray-600">
          <Tag className="h-4 w-4 mr-1" />
          {filteredCategories.length} of {totalRecords} categories
        </div>
      </div>

      {/* Categories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredCategories.map((category) => (
          <div key={category.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center">
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center mr-3"
                  style={{ backgroundColor: category.color + '20' }}
                >
                  {category.icon ? (
                    <span className="text-xl">{category.icon}</span>
                  ) : (
                    <Tag
                      className="h-5 w-5"
                      style={{ color: category.color }}
                    />
                  )}
                </div>
                <div>
                  <h3 className="font-medium text-gray-900">{category.name}</h3>
                  {category.description && (
                    <p className="text-sm text-gray-600 mt-1">{category.description}</p>
                  )}
                </div>
              </div>
              <div className="flex items-center space-x-1">
                <button
                  onClick={() => handleEdit(category)}
                  className="p-1 text-gray-400 hover:text-indigo-600 transition-colors"
                >
                  <Edit className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(category.id)}
                  className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-gray-500">
              <div className="flex items-center">
                <Palette className="h-3 w-3 mr-1" />
                <span>{category.color}</span>
              </div>
              <div className="flex items-center">
                <CheckCircle className="h-3 w-3 mr-1" />
                <span>Active</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredCategories.length === 0 && (
        <div className="text-center py-12">
          <Tag className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">
            {!selectedLocation ? 'Please select a location from the header' : searchTerm ? 'No categories found matching your search' : 'No categories yet'}
          </p>
          <p className="text-sm text-gray-500 mt-2">
            {!selectedLocation ? 'Choose a city and area to view categories' : searchTerm ? 'Try a different search term' : 'Add your first category to get started'}
          </p>
        </div>
      )}

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <div className="flex items-center justify-between bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="text-sm text-gray-600">
            Showing {Math.max(1, (currentPage - 1) * pageSize + 1)} to {Math.min(currentPage * pageSize, totalRecords)} of {totalRecords} results
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center space-x-1">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum = i + 1
                if (totalPages > 5) {
                  if (currentPage <= 3) pageNum = i + 1
                  else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i
                  else pageNum = currentPage - 2 + i
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => handlePageChange(pageNum)}
                    className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                      currentPage === pageNum
                        ? 'bg-indigo-600 text-white'
                        : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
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
              className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value))
                setCurrentPage(1)
              }}
              className="ml-4 px-3 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            >
              <option value="6">6 per page</option>
              <option value="12">12 per page</option>
              <option value="24">24 per page</option>
              <option value="48">48 per page</option>
            </select>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-900">
                {editingCategory ? 'Edit Category' : 'Add New Category'}
              </h2>
              <button
                onClick={handleCancel}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="h-5 w-5 text-gray-500" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Category Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="e.g., Electronics, Clothing, Food"
                  required
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Optional description for this category"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">Icon (Emoji)</label>
                <div className="space-y-3">
                  <input
                    type="text"
                    maxLength={2}
                    value={formData.icon}
                    onChange={(e) => setFormData({...formData, icon: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-center text-2xl"
                    placeholder="🎯"
                  />
                  <div>
                    <p className="text-xs text-gray-500 mb-2">Quick select commonly used emojis:</p>
                    <div className="grid grid-cols-8 gap-2 max-h-48 overflow-y-auto p-2 border border-gray-200 rounded-lg">
                      {commonEmojis.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => setFormData({...formData, icon: emoji})}
                          className={`w-10 h-10 flex items-center justify-center text-2xl rounded-lg hover:bg-indigo-50 transition-colors ${
                            formData.icon === emoji ? 'bg-indigo-100 ring-2 ring-indigo-500' : 'bg-gray-50'
                          }`}
                          title={emoji}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
                <div className="grid grid-cols-10 gap-2">
                  {colorOptions.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setFormData({...formData, color})}
                      className={`w-full h-8 rounded border-2 ${
                        formData.color === color ? 'border-gray-800' : 'border-gray-300'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
                <input
                  type="text"
                  value={formData.color}
                  onChange={(e) => setFormData({...formData, color: e.target.value})}
                  className="w-full mt-2 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="#3B82F6"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-gray-200">
              <button
                onClick={handleCancel}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={editingCategory ? handleUpdate : handleAddCategory}
                disabled={isSaving || !formData.name.trim()}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
              >
                {isSaving ? 'Saving...' : (editingCategory ? 'Update' : 'Add Category')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Categories
