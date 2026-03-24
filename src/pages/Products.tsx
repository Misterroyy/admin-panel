import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import { Edit, Trash2, Search, Package, ChevronLeft, ChevronRight, Plus, MoreVertical, X } from 'lucide-react'
import { useLocation } from '../contexts/LocationContext'

interface Product {
  id: number
  name: string
  description: string | null
  price: number
  business_category_id: number
  business_id: number
  stock_quantity: number
  image_url: string | null
  is_active: boolean
  category_name: string
  business_name: string
  created_at: string
  updated_at: string
}

interface Business {
  id: number
  name: string
}

interface BusinessCategory {
  id: number
  name: string
  business_id: number
}

const Products = () => {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [totalRecords, setTotalRecords] = useState(0)
  const [pageSize, setPageSize] = useState(12)
  const [totalPages, setTotalPages] = useState(0)

  // Filtering state
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedArea, setSelectedArea] = useState<number | null>(null)
  const [selectedBusiness, setSelectedBusiness] = useState<number | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null)

  // UI state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [openDropdownId, setOpenDropdownId] = useState<number | null>(null)

  // Filter data state
  const [businesses, setBusinesses] = useState<Business[]>([])
  const [categories, setCategories] = useState<BusinessCategory[]>([])

  const pageSizeOptions = [6, 12, 24, 48]

  // Get location context
  const { selectedLocation } = useLocation()

  // Update selected area from context
  useEffect(() => {
    if (selectedLocation?.id) {
      setSelectedArea(selectedLocation.id)
    }
  }, [selectedLocation])

  // Debounced search
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState(searchTerm)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm)
    }, 500)
    return () => clearTimeout(timer)
  }, [searchTerm])

  // Fetch businesses by area
  const fetchBusinesses = useCallback(async () => {
    if (!selectedArea) {
      setBusinesses([])
      return
    }
    try {
      const response = await axios.get(`http://localhost:3004/api/v1/admin/businesses?limit=1000&offset=0&area=${selectedArea}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('admin_token')}` }
      })
      setBusinesses(response.data.businesses || [])
      setSelectedBusiness(null)
      setCategories([])
    } catch (err: any) {
      console.error('Failed to load businesses:', err)
    }
  }, [selectedArea])

  // Fetch categories by business
  const fetchCategories = useCallback(async () => {
    if (!selectedBusiness) {
      setCategories([])
      return
    }
    try {
      const response = await axios.get(`http://localhost:3004/api/v1/admin/business-categories?business_id=${selectedBusiness}&limit=1000`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('admin_token')}` }
      })
      setCategories(response.data.categories || [])
      setSelectedCategory(null)
    } catch (err: any) {
      console.error('Failed to load categories:', err)
    }
  }, [selectedBusiness])

  // Fetch products
  const fetchProducts = useCallback(async (resetPage = false) => {
    try {
      setLoading(true)
      setError('')

      const params: any = {
        page: resetPage ? 1 : currentPage,
        limit: pageSize
      }

      if (debouncedSearchTerm) params.search = debouncedSearchTerm
      if (selectedBusiness) params.business_id = selectedBusiness
      if (selectedCategory) params.business_category_id = selectedCategory

      const response = await axios.get('http://localhost:3004/api/v1/admin/products', {
        params,
        headers: { Authorization: `Bearer ${localStorage.getItem('admin_token')}` }
      })

      setProducts(response.data.products || [])
      setTotalRecords(response.data.pagination?.total || 0)
      setTotalPages(response.data.pagination?.pages || 0)

      if (resetPage) setCurrentPage(1)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load products')
    } finally {
      setLoading(false)
    }
  }, [currentPage, pageSize, debouncedSearchTerm, selectedBusiness, selectedCategory])

  // Load data on mount
  useEffect(() => {
    fetchBusinesses()
  }, [fetchBusinesses])

  useEffect(() => {
    fetchCategories()
  }, [fetchCategories])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  // Handle filter changes
  useEffect(() => {
    setCurrentPage(1)
    fetchProducts(true)
  }, [debouncedSearchTerm, selectedBusiness, selectedCategory])

  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize)
    setCurrentPage(1)
  }

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
  }

  const handleEdit = (product: Product) => {
    setEditingProduct(product)
    setShowEditModal(true)
  }

  const handleDelete = async (productId: number) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return

    try {
      await axios.delete(`http://localhost:3004/api/v1/admin/products/${productId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('admin_token')}` }
      })
      setProducts(products.filter(product => product.id !== productId))
      setTotalRecords(totalRecords - 1)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to delete product')
    }
  }

  const handleSaveEdit = async (updatedProduct: Partial<Product>) => {
    if (!editingProduct) return

    try {
      await axios.put(`http://localhost:3004/api/v1/admin/products/${editingProduct.id}`, updatedProduct, {
        headers: { Authorization: `Bearer ${localStorage.getItem('admin_token')}` }
      })
      setProducts(products.map(product =>
        product.id === editingProduct.id ? { ...product, ...updatedProduct } : product
      ))
      setShowEditModal(false)
      setEditingProduct(null)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to update product')
    }
  }

  const handleAddProduct = async (newProduct: any) => {
    try {
      await axios.post('http://localhost:3004/api/v1/admin/products', newProduct, {
        headers: { Authorization: `Bearer ${localStorage.getItem('admin_token')}` }
      })
      setShowAddModal(false)
      fetchProducts(true)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to add product')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Products Management</h1>
          <p className="text-gray-600">Manage products by area, shop, and category</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Product
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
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
              <p className="text-sm font-medium text-gray-600">Total Products</p>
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
              <p className="text-sm font-medium text-gray-600">Selected Shop</p>
              <p className="text-lg font-bold text-green-600">
                {selectedBusiness ? businesses.find(b => b.id === selectedBusiness)?.name || 'N/A' : 'None'}
              </p>
            </div>
            <MoreVertical className="w-8 h-8 text-green-600" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Selected Category</p>
              <p className="text-lg font-bold text-purple-600">
                {selectedCategory ? categories.find(c => c.id === selectedCategory)?.name || 'N/A' : 'None'}
              </p>
            </div>
            <Package className="w-8 h-8 text-purple-600" />
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border-l-4 border-red-400">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          {/* Search */}
          <div className="lg:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">Search Products</label>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name or description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Shop Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Shop {selectedArea && `(${businesses.length} in area)`}
            </label>
            <select
              value={selectedBusiness || ''}
              onChange={(e) => setSelectedBusiness(e.target.value ? parseInt(e.target.value) : null)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              disabled={!selectedArea || businesses.length === 0}
            >
              <option value="">
                {!selectedArea ? 'Select Area First' : businesses.length === 0 ? 'No Shops in Area' : 'Select Shop'}
              </option>
              {businesses.map(business => (
                <option key={business.id} value={business.id}>
                  {business.name}
                </option>
              ))}
            </select>
          </div>

          {/* Category Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
            <select
              value={selectedCategory || ''}
              onChange={(e) => setSelectedCategory(e.target.value ? parseInt(e.target.value) : null)}
              disabled={!selectedBusiness}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:bg-gray-100"
            >
              <option value="">Select Category</option>
              {categories.map(category => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Products Grid */}
      <div className="bg-white rounded-lg shadow">
        {loading ? (
          <div className="p-8 text-center">
            <div className="inline-block w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="mt-2 text-gray-600">Loading products...</p>
          </div>
        ) : products.length === 0 ? (
          <div className="p-8 text-center">
            <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No products found</h3>
            <p className="text-gray-600">Try adjusting your filters or create a new product.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 p-6">
              {products.map(product => (
                <div key={product.id} className="relative">
                  <div className="bg-white border border-gray-200 rounded-lg p-5 hover:shadow-lg transition-all duration-200">
                    {/* Product Image */}
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="w-full h-40 object-cover rounded-lg mb-4"
                      />
                    ) : (
                      <div className="w-full h-40 bg-gray-200 rounded-lg mb-4 flex items-center justify-center">
                        <Package className="w-8 h-8 text-gray-400" />
                      </div>
                    )}

                    {/* Product Info */}
                    <h3 className="font-semibold text-gray-900 truncate">{product.name}</h3>
                    <p className="text-sm text-gray-600 truncate">{product.business_name}</p>
                    <p className="text-sm text-gray-500 truncate">{product.category_name}</p>

                    {/* Price and Stock */}
                    <div className="mt-4 space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-lg font-bold text-indigo-600">${product.price}</span>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          product.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {product.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">Stock: {product.stock_quantity}</p>
                    </div>

                    {/* Description */}
                    {product.description && (
                      <p className="text-sm text-gray-600 line-clamp-2 mt-2">{product.description}</p>
                    )}
                  </div>

                  {/* Dropdown Menu */}
                  <button
                    onClick={() => setOpenDropdownId(openDropdownId === product.id ? null : product.id)}
                    className="absolute top-2 right-2 p-2 text-gray-400 hover:bg-gray-100 rounded transition-colors z-20"
                  >
                    <MoreVertical className="w-5 h-5" />
                  </button>

                  {openDropdownId === product.id && (
                    <div className="absolute top-10 right-2 w-40 bg-white border border-gray-200 rounded-lg shadow-lg z-30">
                      <button
                        onClick={() => {
                          handleEdit(product)
                          setOpenDropdownId(null)
                        }}
                        className="w-full flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-50 border-b border-gray-100"
                      >
                        <Edit className="w-4 h-4 text-blue-600" />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => {
                          handleDelete(product.id)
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
        <ProductModal
          isOpen={showAddModal || showEditModal}
          onClose={() => {
            setShowAddModal(false)
            setShowEditModal(false)
            setEditingProduct(null)
          }}
          onSubmit={editingProduct ? handleSaveEdit : handleAddProduct}
          product={editingProduct}
          isEditing={showEditModal}
          businesses={businesses}
          categories={categories}
          selectedBusiness={selectedBusiness}
        />
      )}
    </div>
  )
}

// Product Modal Component
const ProductModal = ({
  isOpen,
  onClose,
  onSubmit,
  product,
  isEditing,
  businesses,
  categories,
  selectedBusiness
}: {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: any) => void
  product: any | null
  isEditing: boolean
  businesses: any[]
  categories: any[]
  selectedBusiness: number | null
}) => {
  const [formData, setFormData] = useState({
    name: product?.name || '',
    description: product?.description || '',
    price: product?.price || '',
    business_id: product?.business_id || selectedBusiness || '',
    business_category_id: product?.business_category_id || '',
    stock_quantity: product?.stock_quantity || '',
    image_url: product?.image_url || ''
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name || !formData.business_id || !formData.business_category_id || !formData.price || !formData.stock_quantity) {
      alert('Please fill in all required fields')
      return
    }
    onSubmit({
      name: formData.name,
      description: formData.description || null,
      price: parseFloat(formData.price),
      business_id: parseInt(formData.business_id),
      business_category_id: parseInt(formData.business_category_id),
      stock_quantity: parseInt(formData.stock_quantity),
      image_url: formData.image_url || null
    })
  }

  if (!isOpen) return null

  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-50 z-30" onClick={onClose} />
      <div className="fixed top-0 right-0 h-full w-full max-w-md bg-white shadow-2xl z-40 overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">
            {isEditing ? 'Edit Product' : 'Add New Product'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Shop *</label>
            <select
              value={formData.business_id}
              onChange={(e) => setFormData(prev => ({ ...prev, business_id: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              required
              disabled={isEditing}
            >
              <option value="">Select Shop</option>
              {businesses.map(business => (
                <option key={business.id} value={business.id}>
                  {business.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Category *</label>
            <select
              value={formData.business_category_id}
              onChange={(e) => setFormData(prev => ({ ...prev, business_category_id: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              required
            >
              <option value="">Select Category</option>
              {categories.map(category => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Product Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              rows={3}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Price *</label>
            <input
              type="number"
              step="0.01"
              value={formData.price}
              onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Stock Quantity *</label>
            <input
              type="number"
              value={formData.stock_quantity}
              onChange={(e) => setFormData(prev => ({ ...prev, stock_quantity: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Image URL</label>
            <input
              type="url"
              value={formData.image_url}
              onChange={(e) => setFormData(prev => ({ ...prev, image_url: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-lg hover:bg-gray-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-lg hover:bg-indigo-700"
            >
              {isEditing ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </>
  )
}

export default Products
