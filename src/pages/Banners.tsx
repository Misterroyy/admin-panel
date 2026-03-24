import { useState, useEffect } from 'react'
import axios from 'axios'
import { Edit, Trash2, Plus, Search, Eye, EyeOff } from 'lucide-react'
import { useLocation } from '../contexts/LocationContext'

interface Banner {
  id: number
  title: string
  subtitle: string | null
  image_url: string
  link_url: string | null
  is_active: boolean
  sort_order: number
  city_id?: number | null
  location_id?: number | null
  city_name?: string | null
  location_name?: string | null
  created_at: string
  updated_at: string
}

const Banners = () => {
  const [banners, setBanners] = useState<Banner[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)

  // Get location context
  const { selectedLocation, selectedCity } = useLocation()

  useEffect(() => {
    fetchBanners()
  }, [searchTerm, selectedCity, selectedLocation])

  const fetchBanners = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (searchTerm) params.append('search', searchTerm)
      if (selectedCity && selectedCity.id) {
        params.append('city', selectedCity.id.toString())
      }
      if (selectedLocation && selectedLocation.id) {
        params.append('location_id', selectedLocation.id.toString())
      }

      const response = await axios.get(`http://localhost:3004/api/v1/admin/banners?${params}`)
      setBanners(response.data.banners)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load banners')
    } finally {
      setLoading(false)
    }
  }

  const handleAdd = () => {
    setShowAddModal(true)
  }

  const handleEdit = (banner: Banner) => {
    setEditingBanner(banner)
    setShowEditModal(true)
  }

  const handleDelete = async (bannerId: number) => {
    if (!confirm('Are you sure you want to delete this banner?')) return

    try {
      await axios.delete(`http://localhost:3004/api/v1/admin/banners/${bannerId}`)
      setBanners(banners.filter(banner => banner.id !== bannerId))
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to delete banner')
    }
  }

  const handleToggleActive = async (banner: Banner) => {
    try {
      await axios.put(`http://localhost:3004/api/v1/admin/banners/${banner.id}`, {
        is_active: !banner.is_active
      })
      setBanners(banners.map(b =>
        b.id === banner.id ? { ...b, is_active: !b.is_active } : b
      ))
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to update banner status')
    }
  }

  const handleSaveAdd = async (newBanner: Omit<Banner, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      const response = await axios.post('http://localhost:3004/api/v1/admin/banners', newBanner)
      setBanners([...banners, { ...newBanner, id: response.data.bannerId, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }])
      setShowAddModal(false)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to add banner')
    }
  }

  const handleSaveEdit = async (updatedBanner: Partial<Banner>) => {
    if (!editingBanner) return

    try {
      await axios.put(`http://localhost:3004/api/v1/admin/banners/${editingBanner.id}`, updatedBanner)
      setBanners(banners.map(banner =>
        banner.id === editingBanner.id ? { ...banner, ...updatedBanner } : banner
      ))
      setShowEditModal(false)
      setEditingBanner(null)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to update banner')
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
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Banners Management</h1>
        <p className="mt-1 text-sm text-gray-600">
          Manage homepage banners and promotions
        </p>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-md p-4">
          <div className="text-sm text-red-700">{error}</div>
        </div>
      )}

      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex-1 max-w-md">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="Search banners..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        <button
          onClick={handleAdd}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Banner
        </button>
      </div>

      {/* Banners Grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {banners.map((banner) => (
          <div key={banner.id} className="bg-white overflow-hidden shadow rounded-lg">
            <div className="relative">
              <img
                className="w-full h-48 object-cover"
                src={banner.image_url}
                alt={banner.title}
                onError={(e) => {
                  const target = e.target as HTMLImageElement
                  target.src = 'https://via.placeholder.com/400x200?text=No+Image'
                }}
              />
              <div className="absolute top-2 right-2 flex space-x-1">
                <button
                  onClick={() => handleToggleActive(banner)}
                  className={`p-1 rounded-full ${banner.is_active ? 'bg-green-500 text-white' : 'bg-gray-500 text-white'}`}
                  title={banner.is_active ? 'Deactivate banner' : 'Activate banner'}
                >
                  {banner.is_active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h3 className="text-lg font-medium text-gray-900">{banner.title}</h3>
                  {banner.subtitle && (
                    <p className="text-sm text-gray-500 mt-1">{banner.subtitle}</p>
                  )}
                  <div className="mt-2 flex items-center text-sm text-gray-500">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${banner.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                      {banner.is_active ? 'Active' : 'Inactive'}
                    </span>
                    <span className="ml-2">Order: {banner.sort_order}</span>
                  </div>
                  {(banner.city_name || banner.location_name) && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {banner.city_name && (
                        <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-800">
                          📍 {banner.city_name}
                        </span>
                      )}
                      {banner.location_name && (
                        <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-800">
                          🏘️ {banner.location_name}
                        </span>
                      )}
                    </div>
                  )}
                  {banner.link_url && (
                    <p className="text-xs text-indigo-600 mt-1 truncate">
                      Link: {banner.link_url}
                    </p>
                  )}
                </div>
                <div className="flex items-center space-x-2 ml-4">
                  <button
                    onClick={() => handleEdit(banner)}
                    className="text-indigo-600 hover:text-indigo-900 p-1"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(banner.id)}
                    className="text-red-600 hover:text-red-900 p-1"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="mt-4 text-xs text-gray-500">
                Created: {new Date(banner.created_at).toLocaleDateString()}
              </div>
            </div>
          </div>
        ))}
      </div>

      {banners.length === 0 && !loading && (
        <div className="text-center py-12">
          <p className="text-gray-500">No banners found</p>
        </div>
      )}

      {/* Add Modal */}
      {showAddModal && (
        <BannerModal
          title="Add Banner"
          onSave={handleSaveAdd}
          onClose={() => setShowAddModal(false)}
        />
      )}

      {/* Edit Modal */}
      {showEditModal && editingBanner && (
        <BannerModal
          title="Edit Banner"
          banner={editingBanner}
          onSave={handleSaveEdit}
          onClose={() => {
            setShowEditModal(false)
            setEditingBanner(null)
          }}
        />
      )}
    </div>
  )
}

const BannerModal = ({
  title,
  banner,
  onSave,
  onClose
}: {
  title: string
  banner?: Banner
  onSave: (bannerData: any) => void
  onClose: () => void
}) => {
  // Get location context for cities and locations
  const { cities, locations } = useLocation()
  
  const [formData, setFormData] = useState({
    title: banner?.title || '',
    subtitle: banner?.subtitle || '',
    image_url: banner?.image_url || '',
    link_url: banner?.link_url || '',
    is_active: banner?.is_active ?? true,
    sort_order: banner?.sort_order ?? 0,
    city_id: banner?.city_id || null,
    location_id: banner?.location_id || null
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(formData)
  }

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <h3 className="text-lg font-medium text-gray-900 mb-4">{title}</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Title</label>
              <input
                type="text"
                required
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Subtitle</label>
              <input
                type="text"
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                value={formData.subtitle}
                onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Image URL</label>
              <input
                type="url"
                required
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                value={formData.image_url}
                onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Link URL (Optional)</label>
              <input
                type="url"
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                value={formData.link_url}
                onChange={(e) => setFormData({ ...formData, link_url: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Sort Order</label>
              <input
                type="number"
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                value={formData.sort_order}
                onChange={(e) => setFormData({ ...formData, sort_order: parseInt(e.target.value) || 0 })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">City</label>
              <select
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                value={formData.city_id || ''}
                onChange={(e) => setFormData({ 
                  ...formData, 
                  city_id: e.target.value ? parseInt(e.target.value) : null, 
                  location_id: null 
                })}
              >
                <option value="">Select City (Optional)</option>
                {cities.map(city => (
                  <option key={city.id} value={city.id}>{city.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Area</label>
              <select
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                value={formData.location_id || ''}
                onChange={(e) => setFormData({ ...formData, location_id: e.target.value ? parseInt(e.target.value) : null })}
                disabled={!formData.city_id}
              >
                <option value="">Select Area (Optional)</option>
                {locations
                  .filter(location => !formData.city_id || location.city_id === formData.city_id)
                  .map(location => (
                    <option key={location.id} value={location.id}>{location.name}</option>
                  ))}
              </select>
              <p className="mt-1 text-xs text-gray-500">
                {formData.city_id ? 'Select an area within the city' : 'Select a city first to choose an area'}
              </p>
            </div>
            <div className="flex items-center">
              <input
                id="is_active"
                type="checkbox"
                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
              />
              <label htmlFor="is_active" className="ml-2 block text-sm text-gray-900">
                Active
              </label>
            </div>
            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-md hover:bg-indigo-700"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default Banners
