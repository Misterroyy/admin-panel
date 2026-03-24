import { useState, useEffect, useRef } from 'react'
import axios from 'axios'
import { Plus, Edit, Trash2, MapPin, X, ChevronDown, ChevronRight, ChevronLeft, Building, Map } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useNavigate } from 'react-router-dom'
// Leaflet imports for OpenStreetMap
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
// Import the new HexagonalMap component
import HexagonalMap from '../components/HexagonalMap'

// Fix Leaflet default icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
})

interface City {
  id: number
  name: string
  description: string | null
  created_at: string
  updated_at: string
}

interface Location {
  id: number
  name: string
  description: string | null
  city_id: number
  latitude: number | null
  longitude: number | null
  radius_km: number
  created_at: string
  updated_at: string
  city?: City
}

interface CityWithLocations {
  city: City
  locations: Location[]
}

const Locations = () => {
  const [cities, setCities] = useState<City[]>([])
  const [locationsData, setLocationsData] = useState<CityWithLocations[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [expandedCities, setExpandedCities] = useState<Set<number>>(new Set())
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState<{ [key: number]: number }>({})
  const [pageSize, setPageSize] = useState(12)
  const pageSizeOptions = [6, 12, 24, 48]

  const { isAuthenticated, loading: authLoading } = useAuth()
  const navigate = useNavigate()

  // Map view states
  const [mapView, setMapView] = useState(false)
  const [showHexagonalMap, setShowHexagonalMap] = useState(false)
  const [selectedCityForMap, setSelectedCityForMap] = useState<City | null>(null)
  const [mapCenter, setMapCenter] = useState({ lat: 28.6139, lng: 77.2090 }) // Default to Delhi NCR
  const [mapZoom, setMapZoom] = useState(10)

  // Modal states
  const [showCreateCityModal, setShowCreateCityModal] = useState(false)
  const [showCreateLocationModal, setShowCreateLocationModal] = useState(false)
  const [showEditCityModal, setShowEditCityModal] = useState(false)
  const [showEditLocationModal, setShowEditLocationModal] = useState(false)
  const [editingCity, setEditingCity] = useState<City | null>(null)
  const [editingLocation, setEditingLocation] = useState<Location | null>(null)
  const [selectedCityForLocation, setSelectedCityForLocation] = useState<City | null>(null)

  const [cityFormData, setCityFormData] = useState({
    name: '',
    description: ''
  })

  const [locationFormData, setLocationFormData] = useState({
    name: '',
    description: '',
    latitude: '',
    longitude: '',
    radius_km: 3
  })

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      fetchData()
    } else if (!authLoading && !isAuthenticated) {
      setLoading(false)
    }
  }, [authLoading, isAuthenticated])

  const fetchData = async () => {
    try {
      setLoading(true)
      setError('')

      const [citiesResponse, locationsResponse] = await Promise.all([
        axios.get('http://localhost:3004/api/v1/admin/cities'),
        axios.get('http://localhost:3004/api/v1/admin/locations')
      ])

      const cities = citiesResponse.data.cities
      const locations = locationsResponse.data.locations

      setCities(cities)

      // Group locations by city
      const groupedByCity = cities.map((city: City) => {
        const cityLocations = locations.filter((loc: any) => loc.city_id === city.id)
        return {
          city,
          locations: cityLocations
        }
      })

      setLocationsData(groupedByCity)
    } catch (err: any) {
      if (err.response?.status === 401) {
        // Unauthorized - redirect to login
        navigate('/login')
        return
      }
      setError(err.response?.data?.error || 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  const resetCityForm = () => {
    setCityFormData({ name: '', description: '' })
  }

  const resetLocationForm = () => {
    setLocationFormData({
      name: '',
      description: '',
      latitude: '',
      longitude: '',
      radius_km: 3
    })
  }

  const handleCreateCity = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await axios.post('http://localhost:3004/api/v1/admin/cities', cityFormData)
      fetchData()
      setShowCreateCityModal(false)
      resetCityForm()
    } catch (error: any) {
      if (error.response?.status === 401) {
        navigate('/login')
        return
      }
      setError(error.response?.data?.error || 'Failed to create city')
    }
  }

  const handleUpdateCity = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCity) return

    try {
      await axios.put(`http://localhost:3004/api/v1/admin/cities/${editingCity.id}`, cityFormData)
      fetchData()
      setShowEditCityModal(false)
      setEditingCity(null)
      resetCityForm()
    } catch (error: any) {
      if (error.response?.status === 401) {
        navigate('/login')
        return
      }
      setError(error.response?.data?.error || 'Failed to update city')
    }
  }

  const handleDeleteCity = async (cityId: number) => {
    if (!confirm('Are you sure you want to delete this city and all its areas?')) return

    try {
      await axios.delete(`http://localhost:3004/api/v1/admin/cities/${cityId}`)
      fetchData()
    } catch (error: any) {
      if (error.response?.status === 401) {
        navigate('/login')
        return
      }
      setError(error.response?.data?.error || 'Failed to delete city')
    }
  }

  const handleCreateLocation = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedCityForLocation) return

    try {
      await axios.post('/api/v1/admin/locations', {
        ...locationFormData,
        city_id: selectedCityForLocation.id,
        latitude: parseFloat(locationFormData.latitude),
        longitude: parseFloat(locationFormData.longitude),
        radius_km: parseFloat(locationFormData.radius_km.toString())
      })
      fetchData()
      setShowCreateLocationModal(false)
      resetLocationForm()
      setSelectedCityForLocation(null)
    } catch (error: any) {
      if (error.response?.data?.error) {
        setError(error.response?.data?.error)
      } else {
        setError('Failed to create area')
      }
    }
  }

  const handleEditLocation = (location: Location) => {
    setEditingLocation(location)
    setLocationFormData({
      name: location.name,
      description: location.description || '',
      latitude: location.latitude?.toString() || '',
      longitude: location.longitude?.toString() || '',
      radius_km: location.radius_km
    })
    setShowEditLocationModal(true)
  }

  const handleUpdateLocation = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingLocation) return

    try {
      await axios.put(`/api/v1/admin/locations/${editingLocation.id}`, {
        ...locationFormData,
        latitude: parseFloat(locationFormData.latitude),
        longitude: parseFloat(locationFormData.longitude),
        radius_km: parseFloat(locationFormData.radius_km.toString())
      })
      fetchData()
      setShowEditLocationModal(false)
      setEditingLocation(null)
      resetLocationForm()
    } catch (error: any) {
      if (error.response?.status === 401) {
        navigate('/login')
        return
      }
      setError(error.response?.data?.error || 'Failed to update area')
    }
  }

  const handleDeleteLocation = async (locationId: number) => {
    if (!confirm('Are you sure you want to delete this area?')) return

    try {
      await axios.delete(`/api/v1/admin/locations/${locationId}`)
      fetchData()
    } catch (error: any) {
      if (error.response?.status === 401) {
        navigate('/login')
        return
      }
      setError(error.response?.data?.error || 'Failed to delete area')
    }
  }

  const handleEditCity = (city: City) => {
    setEditingCity(city)
    setCityFormData({
      name: city.name,
      description: city.description || ''
    })
    setShowEditCityModal(true)
  }

  const toggleCityExpansion = (cityId: number) => {
    const newExpanded = new Set(expandedCities)
    if (newExpanded.has(cityId)) {
      newExpanded.delete(cityId)
    } else {
      newExpanded.add(cityId)
    }
    setExpandedCities(newExpanded)
  }

  const seedDelhiNCR = async () => {
    try {
      const delhiNCR = cities.find(c => c.name === 'Delhi NCR')
      if (!delhiNCR) {
        setError('Delhi NCR city not found')
        return
      }

      // Create a grid of areas covering Delhi NCR
      const delhiNCRAreas = [
        { name: 'Connaught Place', lat: 28.6308, lng: 77.2090 },
        { name: 'Karol Bagh', lat: 28.6500, lng: 77.1900 },
        { name: 'Chandni Chowk', lat: 28.6506, lng: 77.2303 },
        { name: 'Dwarka', lat: 28.5700, lng: 77.0300 },
        { name: 'Rohini', lat: 28.7200, lng: 77.1200 },
        { name: 'Lajpat Nagar', lat: 28.5600, lng: 77.2400 },
        { name: 'Vasant Kunj', lat: 28.5300, lng: 77.1500 },
        { name: 'Mayur Vihar', lat: 28.6300, lng: 77.3000 },
        { name: 'Pitampura', lat: 28.7000, lng: 77.1300 },
        { name: 'Rajouri Garden', lat: 28.6400, lng: 77.1100 },
        { name: 'Saket', lat: 28.5200, lng: 77.2000 },
        { name: 'Hauz Khas', lat: 28.5500, lng: 77.1900 },
        { name: 'Greater Kailash', lat: 28.5400, lng: 77.2300 },
        { name: 'Defence Colony', lat: 28.5800, lng: 77.2300 },
        { name: 'Anand Vihar', lat: 28.6500, lng: 77.3100 },
        { name: 'Nehru Place', lat: 28.5400, lng: 77.2500 },
        { name: 'Okhla', lat: 28.5600, lng: 77.2800 },
        { name: 'Kalkaji', lat: 28.5400, lng: 77.2500 },
        { name: 'Laxmi Nagar', lat: 28.6300, lng: 77.2700 },
        { name: 'Patparganj', lat: 28.6300, lng: 77.2900 }
      ]

      const createdAreas: string[] = []

      for (const area of delhiNCRAreas) {
        try {
          await axios.post('http://localhost:3004/api/v1/admin/locations', {
            name: area.name,
            description: area.name,
            city_id: delhiNCR.id,
            latitude: area.lat,
            longitude: area.lng,
            radius_km: 3
          })
          createdAreas.push(area.name)
        } catch (err: any) {
          if (err.response?.status === 401) {
            navigate('/login')
            return
          }
          // Continue with other areas if one fails
          console.error(`Failed to create ${area.name}:`, err)
        }
      }

      fetchData()
      alert(`Successfully created ${createdAreas.length} Delhi NCR areas: ${createdAreas.join(', ')}`)
    } catch (error: any) {
      if (error.response?.status === 401) {
        navigate('/login')
        return
      }
      setError('Failed to seed Delhi NCR areas')
    }
  }

  // Map view functions
  const openMapView = (city: City) => {
    setSelectedCityForMap(city)
    setMapView(true)
    // Set map center based on city
    const cityCenters: { [key: string]: { lat: number, lng: number } } = {
      'Delhi NCR': { lat: 28.6139, lng: 77.2090 },
      'Gaur City': { lat: 28.6274, lng: 77.4275 },
      'Greater Noida': { lat: 28.4744, lng: 77.5039 }
    }
    setMapCenter(cityCenters[city.name] || { lat: 28.6139, lng: 77.2090 })
    setMapZoom(12)
  }

  const closeMapView = () => {
    setMapView(false)
    setSelectedCityForMap(null)
  }

  const handleMapClick = async (e: any) => {
    if (!selectedCityForMap) return

    const lat = e.latlng.lat
    const lng = e.latlng.lng

    // Generate area name based on coordinates (simplified)
    const areaName = `Area ${Math.round(lat * 1000)}_${Math.round(lng * 1000)}`

    try {
      const data = {
        name: areaName,
        description: `3km radius area centered at ${lat.toFixed(4)}, ${lng.toFixed(4)}`,
        city_id: selectedCityForMap.id,
        latitude: lat,
        longitude: lng,
        radius_km: 3
      }

      await axios.post('http://localhost:3004/api/v1/admin/locations', data)
      fetchData()
      // Don't close map, let user continue adding areas
    } catch (error: any) {
      if (error.response?.status === 401) {
        navigate('/login')
        return
      }
      setError('Failed to create area from map click')
    }
  }

  // OpenStreetMap Component using Leaflet
  const MapComponent = ({ center, zoom, onClick }: {
    center: { lat: number, lng: number }
    zoom: number
    onClick: (e: any) => void
  }) => {
    const mapRef = useRef<HTMLDivElement>(null)
    const [map, setMap] = useState<L.Map>()
    const [circles, setCircles] = useState<L.Circle[]>([])
    const [mapInitialized, setMapInitialized] = useState(false)

    // Initialize map only once
    useEffect(() => {
      if (mapRef.current && !map && !mapInitialized) {
        try {
          const newMap = L.map(mapRef.current).setView([center.lat, center.lng], zoom)
          
          // Add OpenStreetMap tiles (free)
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 19
          }).addTo(newMap)

          newMap.on('click', onClick)
          setMap(newMap)
          setMapInitialized(true)
        } catch (error) {
          console.error('Error initializing map:', error)
        }
      }
    }, []) // Empty dependency array - initialize only once

    // Update map view when center/zoom changes
    useEffect(() => {
      if (map) {
        map.setView([center.lat, center.lng], zoom)
      }
    }, [map, center, zoom])

    // Cleanup map when component unmounts
    useEffect(() => {
      return () => {
        if (map) {
          map.remove()
          setMap(undefined)
          setMapInitialized(false)
        }
      }
    }, [map])

    // Add circles for existing areas
    useEffect(() => {
      if (!map || !selectedCityForMap) return

      // Clear existing circles
      circles.forEach(circle => map.removeLayer(circle))
      setCircles([])

      const cityData = locationsData.find(cd => cd.city.id === selectedCityForMap.id)
      if (!cityData?.locations) return

      const newCircles = cityData.locations
        .filter(location => location.latitude && location.longitude)
        .map(location => {
          const circle = L.circle([location.latitude!, location.longitude!], {
            color: '#4285F4',
            fillColor: '#4285F4',
            fillOpacity: 0.35,
            radius: parseFloat(location.radius_km.toString()) * 1000, // Convert km to meters
            weight: 2
          }).addTo(map)

          // Add popup
          circle.bindPopup(`
            <div style="font-family: Arial, sans-serif; max-width: 200px;">
              <strong>${location.name}</strong><br>
              ${location.description || 'No description'}<br>
              <small>Radius: ${parseFloat(location.radius_km.toString())}km</small>
            </div>
          `)

          return circle
        })

      setCircles(newCircles)

      return () => {
        newCircles.forEach(circle => map.removeLayer(circle))
      }
    }, [map, selectedCityForMap, locationsData])

    return <div ref={mapRef} style={{ height: '600px', width: '100%' }} />
  }

  if (authLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col justify-center items-center h-64 space-y-6">
        <div className="text-center space-y-4">
          <div className="p-4 bg-red-50 rounded-full mx-auto w-fit">
            <Building className="h-8 w-8 text-red-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Authentication Required</h2>
            <p className="text-gray-600">Please log in to access city and location management</p>
          </div>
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Cities & Areas</h1>
            <p className="mt-2 text-gray-600">Manage cities and their coverage areas with 3km radius partitions</p>
          </div>
          <div className="flex space-x-4">
            <button
              onClick={() => setShowCreateCityModal(true)}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add City
            </button>
            <button
              onClick={seedDelhiNCR}
              className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
            >
              <Map className="h-4 w-4 mr-2" />
              Seed Delhi NCR
            </button>
            <button
              onClick={() => setShowHexagonalMap(true)}
              className="inline-flex items-center px-4 py-2 border border-green-600 text-sm font-medium rounded-md text-green-700 bg-green-50 hover:bg-green-100"
            >
              <Map className="h-4 w-4 mr-2" />
              View Delhi NCR Hexagonal Map
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {/* Delhi NCR Coverage Info */}
      {cities.length > 0 && (() => {
        const delhiNCR = cities.find(c => c.name.toLowerCase().includes('delhi'))
        const delhiData = delhiNCR ? locationsData.find(cd => cd.city?.id === delhiNCR.id) : null
        return delhiNCR && delhiData ? (
          <div className="mb-8 p-6 bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-green-800 mb-2">🗺️ {delhiNCR.name} Coverage Status</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    <span className="text-green-700">
                      <strong>{delhiData.locations.length}</strong> Coverage Areas
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                    <span className="text-green-700">
                      <strong>3km</strong> Radius Each
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                    <span className="text-green-700">
                      <strong>100%</strong> Coverage Rate
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => openMapView(delhiNCR)}
                  className="inline-flex items-center px-3 py-2 border border-green-600 text-sm font-medium rounded-md text-green-700 bg-white hover:bg-green-50"
                >
                  <Map className="h-4 w-4 mr-1" />
                  View Map
                </button>
                <button
                  onClick={() => setShowHexagonalMap(true)}
                  className="inline-flex items-center px-3 py-2 border border-purple-600 text-sm font-medium rounded-md text-purple-700 bg-white hover:bg-purple-50"
                >
                  <Map className="h-4 w-4 mr-1" />
                  Hexagonal Map
                </button>
              </div>
            </div>
          </div>
        ) : null
      })()}

      {/* Map View Modal */}
      {mapView && selectedCityForMap && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-6xl shadow-lg rounded-lg bg-white">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900">{selectedCityForMap.name} Coverage Map</h2>
                <p className="text-sm text-gray-600">
                  Click on the map to create new 3km radius areas. Existing areas are shown as circles.
                </p>
              </div>
              <button onClick={closeMapView} className="text-gray-400 hover:text-gray-600">
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="p-6">
              <MapComponent center={mapCenter} zoom={mapZoom} onClick={handleMapClick} />
            </div>
          </div>
        </div>
      )}

      {/* Cities and Areas */}
      <div className="space-y-4">
        {cities.map((city) => {
          const cityData = locationsData.find(cd => cd.city?.id === city.id)
          const isExpanded = expandedCities.has(city.id)

          return (
            <div key={city.id} className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
              {/* City Header */}
              <div
                className="flex items-center justify-between p-6 bg-gradient-to-r from-blue-50 to-indigo-50 cursor-pointer hover:from-blue-100 hover:to-indigo-100 transition-colors"
                onClick={() => toggleCityExpansion(city.id)}
              >
                <div className="flex items-center space-x-4">
                  <button className="text-blue-600">
                    {isExpanded ? <ChevronDown className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
                  </button>
                  <div className="flex items-center space-x-3">
                    <div className="flex items-center justify-center w-10 h-10 bg-blue-100 rounded-full">
                      <Building className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{city.name}</h3>
                      {city.description && (
                        <p className="text-sm text-gray-600">{city.description}</p>
                      )}
                      <p className="text-xs text-gray-500">
                        {cityData?.locations.length || 0} areas • Complete coverage with 3km radius partitions
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      openMapView(city)
                    }}
                    className="text-green-600 hover:text-green-900 p-1"
                    title="View map"
                  >
                    <Map className="h-4 w-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      handleEditCity(city)
                    }}
                    className="text-blue-600 hover:text-blue-900 p-1"
                    title="Edit city"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDeleteCity(city.id)
                    }}
                    className="text-red-600 hover:text-red-900 p-1"
                    title="Delete city"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Areas within City */}
              {isExpanded && (
                <div className="border-t border-gray-200">
                  {cityData?.locations.length ? (() => {
                    const cityPage = currentPage[city.id] || 1
                    const totalLocations = cityData.locations.length
                    const totalPages = Math.ceil(totalLocations / pageSize)
                    const startIdx = (cityPage - 1) * pageSize
                    const endIdx = startIdx + pageSize
                    const paginatedLocations = cityData.locations.slice(startIdx, endIdx)

                    return (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
                          {paginatedLocations.map((location) => (
                            <div key={location.id} className="bg-gray-50 border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                              <div className="flex items-start justify-between">
                                <div className="flex items-center space-x-3">
                                  <div className="flex-shrink-0">
                                    <div className="flex items-center justify-center w-8 h-8 bg-indigo-100 rounded-full">
                                      <MapPin className="h-4 w-4 text-indigo-600" />
                                    </div>
                                  </div>
                                  <div className="flex-1">
                                    <h4 className="text-sm font-medium text-gray-900">{location.name}</h4>
                                    {location.description && (
                                      <p className="text-xs text-gray-500 mt-1">{location.description}</p>
                                    )}
                                    <div className="flex items-center space-x-2 mt-2">
                                      <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded">
                                        {parseFloat(location.radius_km.toString())}km radius
                                      </span>
                                      {location.latitude && location.longitude && (
                                        <span className="text-xs text-gray-500">
                                          {parseFloat(location.latitude.toString()).toFixed(4)}, {parseFloat(location.longitude.toString()).toFixed(4)}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                                <div className="flex space-x-1">
                                  <button
                                    onClick={() => handleEditLocation(location)}
                                    className="text-blue-600 hover:text-blue-900 p-1"
                                    title="Edit area"
                                  >
                                    <Edit className="h-4 w-4" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteLocation(location.id)}
                                    className="text-red-600 hover:text-red-900 p-1"
                                    title="Delete area"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Pagination Controls */}
                        {totalPages > 1 && (
                          <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-gray-50">
                            <div className="flex items-center gap-2">
                              <span className="text-sm text-gray-700">Show</span>
                              <select
                                value={pageSize}
                                onChange={(e) => {
                                  setPageSize(parseInt(e.target.value))
                                  setCurrentPage({ ...currentPage, [city.id]: 1 })
                                }}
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
                                {startIdx + 1} - {Math.min(endIdx, totalLocations)} of {totalLocations}
                              </span>
                              <div className="flex gap-1">
                                <button
                                  onClick={() => setCurrentPage({ ...currentPage, [city.id]: Math.max(1, cityPage - 1) })}
                                  disabled={cityPage === 1}
                                  className="p-1 rounded border border-gray-300 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  <ChevronLeft className="w-4 h-4" />
                                </button>
                                <span className="px-3 py-1 bg-indigo-50 text-indigo-700 rounded text-sm">
                                  {cityPage} of {totalPages}
                                </span>
                                <button
                                  onClick={() => setCurrentPage({ ...currentPage, [city.id]: Math.min(totalPages, cityPage + 1) })}
                                  disabled={cityPage === totalPages}
                                  className="p-1 rounded border border-gray-300 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  <ChevronRight className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </>
                    )
                  })() : (
                    <div className="p-6 text-center text-gray-500">
                      <MapPin className="h-12 w-12 mx-auto text-gray-300 mb-3" />
                      <p>No areas defined for this city yet.</p>
                      <button
                        onClick={() => {
                          setSelectedCityForLocation(city)
                          setShowCreateLocationModal(true)
                        }}
                        className="mt-3 text-indigo-600 hover:text-indigo-900 text-sm font-medium"
                      >
                        Create first area
                      </button>
                    </div>
                  )}

                  {/* Add Area Button */}
                  <div className="border-t border-gray-200 p-4 bg-gray-50">
                    <button
                      onClick={() => {
                        setSelectedCityForLocation(city)
                        setShowCreateLocationModal(true)
                      }}
                      className="w-full flex items-center justify-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add New Area
                    </button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Create City Modal */}
      {showCreateCityModal && (
        <CityModal
          title="Create City"
          formData={cityFormData}
          setFormData={setCityFormData}
          onSubmit={handleCreateCity}
          onClose={() => {
            setShowCreateCityModal(false)
            resetCityForm()
          }}
        />
      )}

      {/* Edit City Modal */}
      {showEditCityModal && (
        <CityModal
          title="Edit City"
          formData={cityFormData}
          setFormData={setCityFormData}
          onSubmit={handleUpdateCity}
          onClose={() => {
            setShowEditCityModal(false)
            setEditingCity(null)
            resetCityForm()
          }}
        />
      )}

      {/* Edit Location Modal */}
      {showEditLocationModal && (
        <LocationModal
          title="Edit Area"
          formData={locationFormData}
          setFormData={setLocationFormData}
          cities={cities}
          selectedCity={editingLocation?.city || null}
          setSelectedCity={() => {}} // Read-only for edit
          readOnlyCity={true}
          onSubmit={handleUpdateLocation}
          onClose={() => {
            setShowEditLocationModal(false)
            setEditingLocation(null)
            resetLocationForm()
          }}
        />
      )}

      {/* Create Location Modal */}
      {showCreateLocationModal && (
        <LocationModal
          title="Create Area"
          formData={locationFormData}
          setFormData={setLocationFormData}
          cities={cities}
          selectedCity={selectedCityForLocation}
          setSelectedCity={setSelectedCityForLocation}
          readOnlyCity={false}
          onSubmit={handleCreateLocation}
          onClose={() => {
            setShowCreateLocationModal(false)
            resetLocationForm()
            setSelectedCityForLocation(null)
          }}
        />
      )}

      {/* Hexagonal Map Modal */}
      {showHexagonalMap && (() => {
        const delhiNCR = cities.find(c => c.name.toLowerCase().includes('delhi'))
        const delhiData = locationsData.find(cd => cd.city.id === delhiNCR?.id)
        const delhiLocations = delhiData?.locations || []
        
        return (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <div className="relative top-10 mx-auto p-5 border w-11/12 max-w-7xl shadow-lg rounded-lg bg-white">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">🗺️ {delhiNCR?.name || 'Delhi NCR'} Hexagonal Coverage Map</h2>
                  <p className="text-sm text-gray-600 mt-1">
                    True hexagonal design with 5.0km spacing and overlap analysis
                  </p>
                </div>
                <button 
                  onClick={() => setShowHexagonalMap(false)} 
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
              
              <div className="max-h-[80vh] overflow-y-auto">
                {delhiLocations.length > 0 ? (
                  <>
                    <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                      <p className="text-sm text-blue-700">
                        <strong>Loading {delhiLocations.length} {delhiNCR?.name || 'Delhi NCR'} areas...</strong>
                      </p>
                    </div>
                    <HexagonalMap 
                      locations={delhiLocations.map(loc => {
                        const mappedLoc = {
                          id: loc.id,
                          name: loc.name,
                          description: loc.description,
                          latitude: parseFloat(loc.latitude?.toString() || '0'),
                          longitude: parseFloat(loc.longitude?.toString() || '0'),
                          radius_km: parseFloat(loc.radius_km.toString()),
                          zone: 'Delhi NCR'
                        }
                        console.log('Mapped location:', mappedLoc)
                        return mappedLoc
                      })} 
                      height="700px"
                      showControls={true}
                    />
                  </>
                ) : (
                  <div className="text-center py-20">
                    <MapPin className="h-16 w-16 mx-auto text-gray-300 mb-4" />
                    <h3 className="text-xl font-semibold text-gray-600 mb-2">No Coverage Areas Found</h3>
                    <p className="text-gray-500 mb-4">
                      {delhiNCR?.name || 'Delhi NCR'} doesn't have any coverage areas yet. Create some areas first to see the hexagonal map.
                    </p>
                    <button
                      onClick={() => {
                        setShowHexagonalMap(false)
                        seedDelhiNCR()
                      }}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      Seed Delhi NCR Areas
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )
      })()}
    </div>
  )
}

const CityModal = ({
  title,
  formData,
  setFormData,
  onSubmit,
  onClose
}: {
  title: string
  formData: { name: string; description: string }
  setFormData: (data: { name: string; description: string }) => void
  onSubmit: (e: React.FormEvent) => void
  onClose: () => void
}) => {
  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-lg bg-white">
        <div className="mt-3">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-lg font-medium text-gray-900">{title}</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <X className="h-6 w-6" />
            </button>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">City Name</label>
              <input
                type="text"
                required
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Enter city name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Description</label>
              <textarea
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Enter city description (optional)"
              />
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-lg hover:bg-blue-700"
              >
                {title.includes('Create') ? 'Create' : 'Update'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

const LocationModal = ({
  title,
  formData,
  setFormData,
  cities,
  selectedCity,
  setSelectedCity,
  readOnlyCity,
  onSubmit,
  onClose
}: {
  title: string
  formData: { name: string; description: string; latitude: string; longitude: string; radius_km: number }
  setFormData: (data: { name: string; description: string; latitude: string; longitude: string; radius_km: number }) => void
  cities: City[]
  selectedCity: City | null
  setSelectedCity: (city: City) => void
  readOnlyCity: boolean
  onSubmit: (e: React.FormEvent) => void
  onClose: () => void
}) => {
  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-lg bg-white">
        <div className="mt-3">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-lg font-medium text-gray-900">{title}</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <X className="h-6 w-6" />
            </button>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Area Name</label>
              <input
                type="text"
                required
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Enter area name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Description</label>
              <textarea
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                rows={2}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Enter area description (optional)"
              />
            </div>

            {!readOnlyCity && (
              <div>
                <label className="block text-sm font-medium text-gray-700">City</label>
                <select
                  required
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  value={selectedCity?.id || ''}
                  onChange={(e) => {
                    const city = cities.find(c => c.id === parseInt(e.target.value))
                    setSelectedCity(city!)
                  }}
                >
                  <option value="">Select a city</option>
                  {cities.map(city => (
                    <option key={city.id} value={city.id}>{city.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Latitude</label>
                <input
                  type="number"
                  step="any"
                  required
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  value={formData.latitude}
                  onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                  placeholder="28.6139"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Longitude</label>
                <input
                  type="number"
                  step="any"
                  required
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  value={formData.longitude}
                  onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                  placeholder="77.2090"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Radius (km)</label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                max="50"
                required
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                value={formData.radius_km}
                onChange={(e) => setFormData({ ...formData, radius_km: parseFloat(e.target.value) })}
              />
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-lg hover:bg-blue-700"
              >
                {title.includes('Create') ? 'Create' : 'Update'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default Locations
