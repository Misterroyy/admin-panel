import { useState, useEffect, useRef } from 'react'
import axios from 'axios'
import { Plus, Edit, Trash2, MapPin, X, ChevronDown, ChevronRight, Building, Map } from 'lucide-react'
import { Wrapper, Status } from "@googlemaps/react-wrapper"
import { useAuth } from '../contexts/AuthContext'
import { useNavigate } from 'react-router-dom'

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
  businesses_count?: number
  categories?: {
    [categoryName: string]: Array<{
      id: number
      name: string
    }>
  }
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

  const { isAuthenticated, loading: authLoading } = useAuth()
  const navigate = useNavigate()

  // Map view states
  const [mapView, setMapView] = useState(false)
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

      setCities(citiesResponse.data.cities)
      setLocationsData(locationsResponse.data.locations)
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

  const toggleCityExpansion = (cityId: number) => {
    const newExpanded = new Set(expandedCities)
    if (newExpanded.has(cityId)) {
      newExpanded.delete(cityId)
    } else {
      newExpanded.add(cityId)
    }
    setExpandedCities(newExpanded)
  }

  const handleCreateCity = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await axios.post('http://localhost:3004/api/v1/admin/cities', cityFormData)
      setShowCreateCityModal(false)
      setCityFormData({ name: '', description: '' })
      fetchData()
    } catch (err: any) {
      if (err.response?.status === 401) {
        navigate('/login')
        return
      }
      setError(err.response?.data?.error || 'Failed to create city')
    }
  }

  const handleCreateLocation = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedCityForLocation) return

    try {
      const data = {
        ...locationFormData,
        city_id: selectedCityForLocation.id,
        latitude: locationFormData.latitude ? parseFloat(locationFormData.latitude) : null,
        longitude: locationFormData.longitude ? parseFloat(locationFormData.longitude) : null
      }

      await axios.post('/api/v1/admin/locations', data)
      setShowCreateLocationModal(false)
      setLocationFormData({ name: '', description: '', latitude: '', longitude: '', radius_km: 3 })
      setSelectedCityForLocation(null)
      fetchData()
    } catch (err: any) {
      if (err.response?.status === 401) {
        navigate('/login')
        return
      }
      setError(err.response?.data?.error || 'Failed to create location')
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

  const handleUpdateCity = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCity) return

    try {
      await axios.put(`http://localhost:3004/api/v1/admin/cities/${editingCity.id}`, cityFormData)
      setShowEditCityModal(false)
      setEditingCity(null)
      setCityFormData({ name: '', description: '' })
      fetchData()
    } catch (err: any) {
      if (err.response?.status === 401) {
        navigate('/login')
        return
      }
      setError(err.response?.data?.error || 'Failed to update city')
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
      const data = {
        ...locationFormData,
        latitude: locationFormData.latitude ? parseFloat(locationFormData.latitude) : null,
        longitude: locationFormData.longitude ? parseFloat(locationFormData.longitude) : null
      }

      await axios.put(`http://localhost:3004/api/v1/admin/locations/${editingLocation.id}`, data)
      setShowEditLocationModal(false)
      setEditingLocation(null)
      setLocationFormData({ name: '', description: '', latitude: '', longitude: '', radius_km: 3 })
      fetchData()
    } catch (err: any) {
      if (err.response?.status === 401) {
        navigate('/login')
        return
      }
      setError(err.response?.data?.error || 'Failed to update location')
    }
  }

  const handleDeleteCity = async (cityId: number) => {
    if (!confirm('Are you sure you want to delete this city? This will also delete all locations within it.')) return

    try {
      await axios.delete(`http://localhost:3004/api/v1/admin/cities/${cityId}`)
      fetchData()
    } catch (err: any) {
      if (err.response?.status === 401) {
        navigate('/login')
        return
      }
      setError(err.response?.data?.error || 'Failed to delete city')
    }
  }

  const handleDeleteLocation = async (locationId: number) => {
    if (!confirm('Are you sure you want to delete this location?')) return

    try {
      await axios.delete(`http://localhost:3004/api/v1/admin/locations/${locationId}`)
      fetchData()
    } catch (err: any) {
      if (err.response?.status === 401) {
        navigate('/login')
        return
      }
      setError(err.response?.data?.error || 'Failed to delete location')
    }
  }

  const resetCityForm = () => {
    setCityFormData({ name: '', description: '' })
  }

  const resetLocationForm = () => {
    setLocationFormData({ name: '', description: '', latitude: '', longitude: '', radius_km: 3 })
  }

  // Seed Delhi NCR Areas
  const seedDelhiNCRAreas = async () => {
    const delhiNCR = cities.find(city => city.name === 'Delhi NCR')
    if (!delhiNCR) {
      setError('Delhi NCR city not found. Please create it first.')
      return
    }

    const delhiNCRAreas = [
      // Central Delhi Areas
      { name: 'Connaught Place', lat: 28.6315, lng: 77.2167, description: 'Central Business District, premium shopping and dining area' },
      { name: 'Karol Bagh', lat: 28.6517, lng: 77.1892, description: 'Commercial hub with markets and residential areas' },
      { name: 'Lajpat Nagar', lat: 28.5701, lng: 77.2432, description: 'Popular shopping district with Central Market' },

      // South Delhi Areas
      { name: 'Rajouri Garden', lat: 28.6456, lng: 77.1209, description: 'Residential and commercial area with Raja Garden market' },
      { name: 'Dwarka', lat: 28.5823, lng: 77.0500, description: 'Modern residential sector with malls and metro connectivity' },
      { name: 'Rohini', lat: 28.7164, lng: 77.1149, description: 'Large residential sector with shopping centers' },

      // East Delhi Areas
      { name: 'Shahdara', lat: 28.6733, lng: 77.2898, description: 'Industrial and residential area near river Yamuna' },
      { name: 'Preet Vihar', lat: 28.6406, lng: 77.2950, description: 'Residential colony with good connectivity' },
      { name: 'Vasant Kunj', lat: 28.5273, lng: 77.1518, description: 'Upscale residential area with Vasant Kunj Mall' },

      // West Delhi Areas
      { name: 'Hauz Khas', lat: 28.5494, lng: 77.2001, description: 'Cultural and educational hub with historic village' },
      { name: 'Saket', lat: 28.5244, lng: 77.2066, description: 'Modern commercial area with Select Citywalk mall' },
      { name: 'Mayur Vihar', lat: 28.6063, lng: 77.2986, description: 'Residential area with parks and metro station' },

      // North Delhi Areas
      { name: 'Nehru Place', lat: 28.5470, lng: 77.2515, description: 'IT and commercial hub in South Delhi' },
      { name: 'Laxmi Nagar', lat: 28.6306, lng: 77.2776, description: 'Residential area with Red Fort nearby' },
      { name: 'Patparganj', lat: 28.6239, lng: 77.3090, description: 'Industrial and residential area' }
    ]

    try {
      setError('')
      const createdAreas = []

      for (const area of delhiNCRAreas) {
        try {
          await axios.post('/api/v1/admin/locations', {
            name: area.name,
            description: area.description,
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

  const handleMapClick = async (event: google.maps.MapMouseEvent) => {
    if (!selectedCityForMap || !event.latLng) return

    const lat = event.latLng.lat()
    const lng = event.latLng.lng()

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

      await axios.post('/api/v1/admin/locations', data)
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

  // Google Maps Component
  const MapComponent = ({ center, zoom, onClick }: {
    center: google.maps.LatLngLiteral
    zoom: number
    onClick: (event: google.maps.MapMouseEvent) => void
  }) => {
    const ref = useRef<HTMLDivElement>(null)
    const [map, setMap] = useState<google.maps.Map>()
    const [circles, setCircles] = useState<google.maps.Circle[]>([])

    useEffect(() => {
      if (ref.current && !map) {
        const newMap = new google.maps.Map(ref.current, {
          center,
          zoom,
          mapTypeId: google.maps.MapTypeId.ROADMAP,
        })
        newMap.addListener('click', onClick)
        setMap(newMap)
      }
    }, [ref, map, center, zoom, onClick])

    useEffect(() => {
      if (map) {
        map.setCenter(center)
        map.setZoom(zoom)
      }
    }, [map, center, zoom])

    // Add circles for existing areas
    useEffect(() => {
      if (!map || !selectedCityForMap) return

      // Clear existing circles
      circles.forEach(circle => circle.setMap(null))
      setCircles([])

      const cityData = locationsData.find(cd => cd.city.id === selectedCityForMap.id)
      if (!cityData?.locations) return

      const newCircles = cityData.locations
        .filter(location => location.latitude && location.longitude)
        .map(location => {
          const circle = new google.maps.Circle({
            strokeColor: '#4285F4',
            strokeOpacity: 0.8,
            strokeWeight: 2,
            fillColor: '#4285F4',
            fillOpacity: 0.35,
            map,
            center: { lat: parseFloat(location.latitude!), lng: parseFloat(location.longitude!) },
            radius: parseFloat(location.radius_km) * 1000, // Convert km to meters
          })

          // Add info window
          const infoWindow = new google.maps.InfoWindow({
            content: `
              <div style="font-family: Arial, sans-serif; max-width: 200px;">
                <strong>${location.name}</strong><br>
                ${location.description || 'No description'}<br>
                <small>Radius: ${parseFloat(location.radius_km)}km</small>
              </div>
            `
          })

          circle.addListener('click', () => {
            infoWindow.setPosition(circle.getCenter())
            infoWindow.open(map)
          })

          return circle
        })

      setCircles(newCircles)

      return () => {
        newCircles.forEach(circle => circle.setMap(null))
      }
    }, [map, selectedCityForMap, locationsData])

    return <div ref={ref} style={{ height: '600px', width: '100%' }} />
  }

  const renderMap = (status: Status) => {
    switch (status) {
      case Status.LOADING:
        return <div className="h-96 flex items-center justify-center">Loading map...</div>
      case Status.FAILURE:
        return <div className="h-96 flex items-center justify-center text-red-500">Error loading map</div>
      default:
        return <div className="h-96 flex items-center justify-center text-gray-500">Map unavailable</div>
    }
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center rounded-none border-b border-gray-200 pb-4 mb-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-gray-900">
            City & Area Management
          </h1>
          <p className="text-sm text-gray-600">
            Manage cities and their coverage areas (3km radius partitions)
          </p>
          <div className="flex items-center space-x-4 text-xs text-gray-500">
            <div className="flex items-center space-x-1">
              <Building className="h-3 w-3" />
              <span>Cities: {cities.length}</span>
            </div>
            <div className="flex items-center space-x-1">
              <MapPin className="h-3 w-3" />
              <span>Total Areas: {locationsData.reduce((sum, cityData) => sum + cityData.locations.length, 0)}</span>
            </div>
          </div>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={() => {
              resetLocationForm()
              setShowCreateLocationModal(true)
            }}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            <MapPin className="h-4 w-4 mr-2" />
            Add Area
          </button>
          <button
            onClick={() => seedDelhiNCRAreas()}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700"
          >
            <Map className="h-4 w-4 mr-2" />
            Seed Delhi NCR Areas
          </button>
          <button
            onClick={() => {
              resetCityForm()
              setShowCreateCityModal(true)
            }}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
          >
            <Building className="h-4 w-4 mr-2" />
            Add City
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-md p-4">
          <div className="text-sm text-red-700">{error}</div>
        </div>
      )}

      {/* Map View Toggle */}
      <div className="flex justify-between items-center">
        <div className="flex space-x-3">
          {cities.map((city) => (
            <button
              key={city.id}
              onClick={() => openMapView(city)}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              <Map className="h-4 w-4 mr-2" />
              View {city.name} Map
            </button>
          ))}
        </div>
        {mapView && (
          <button
            onClick={closeMapView}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            <X className="h-4 w-4 mr-2" />
            Close Map
          </button>
        )}
      </div>

      {/* Map View */}
      {mapView && selectedCityForMap && (
        <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center space-x-3">
              <Map className="h-6 w-6 text-blue-600" />
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  {selectedCityForMap.name} - Area Management Map
                </h3>
                <p className="text-sm text-gray-600">
                  Click on the map to create new 3km radius areas. Existing areas are shown as circles.
                </p>
              </div>
            </div>
          </div>
          <div className="p-6">
            <Wrapper apiKey="AIzaSyBDaeWicvigtP9xPv919E-RNoxfvC-Hqik" render={renderMap}>
              <MapComponent center={mapCenter} zoom={mapZoom} onClick={handleMapClick} />
            </Wrapper>
          </div>
        </div>
      )}

      {/* Cities and Areas */}
      <div className="space-y-4">
        {cities.map((city) => {
          const cityData = locationsData.find(cd => cd.city.id === city.id)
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
                  {cityData?.locations.length ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
                      {cityData.locations.map((location) => (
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
                                    {parseFloat(location.radius_km)}km radius
                                  </span>
                                  {location.businesses_count !== undefined && (
                                    <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                                      {location.businesses_count} businesses
                                    </span>
                                  )}
                                  {location.latitude && location.longitude && (
                                    <span className="text-xs text-gray-500">
                                      {parseFloat(location.latitude).toFixed(4)}, {parseFloat(location.longitude).toFixed(4)}
                                    </span>
                                  )}
                                </div>
                                
                                {/* Categories Display */}
                                {location.categories && Object.keys(location.categories).length > 0 ? (
                                  <div className="mt-3">
                                    <div className="text-xs font-medium text-gray-700 mb-2">Categories:</div>
                                    <div className="flex flex-wrap gap-1">
                                      {Object.entries(location.categories).slice(0, 6).map(([categoryName, businesses]) => (
                                        <span 
                                          key={categoryName}
                                          className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full"
                                          title={`${businesses.length} businesses`}
                                        >
                                          {categoryName} ({businesses.length})
                                        </span>
                                      ))}
                                      {Object.keys(location.categories).length > 6 && (
                                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                                          +{Object.keys(location.categories).length - 6} more
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                ) : (
                                  <div className="mt-3">
                                    <div className="text-xs text-gray-500 italic">
                                      No categories available for this area
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center space-x-1">
                              <button
                                onClick={() => handleEditLocation(location)}
                                className="text-indigo-600 hover:text-indigo-900 p-1"
                                title="Edit area"
                              >
                                <Edit className="h-3 w-3" />
                              </button>
                              <button
                                onClick={() => handleDeleteLocation(location.id)}
                                className="text-red-600 hover:text-red-900 p-1"
                                title="Delete area"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-8 text-center">
                      <div className="text-gray-400 mb-4">
                        <MapPin className="mx-auto h-8 w-8" />
                      </div>
                      <h4 className="text-sm font-medium text-gray-900 mb-1">No areas in {city.name}</h4>
                      <p className="text-sm text-gray-500 mb-4">
                        Add areas to cover this city with 3km radius partitions.
                      </p>
                      <button
                        onClick={() => {
                          resetLocationForm()
                          setSelectedCityForLocation(city)
                          setShowCreateLocationModal(true)
                        }}
                        className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add First Area
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {cities.length === 0 && (
        <div className="text-center py-12 bg-white border border-gray-200 rounded-lg shadow-sm">
          <div className="text-gray-400 mb-4">
            <Building className="mx-auto h-12 w-12" />
          </div>
          <h3 className="text-sm font-medium text-gray-900 mb-1">No cities found</h3>
          <p className="text-sm text-gray-500 mb-4">
            Get started by creating your first city.
          </p>
          <button
            onClick={() => {
              resetCityForm()
              setShowCreateCityModal(true)
            }}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
          >
            <Building className="h-4 w-4 mr-2" />
            Add City
          </button>
        </div>
      )}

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

      {/* Create Location Modal */}
      {showCreateLocationModal && (
        <LocationModal
          title="Create Area"
          formData={locationFormData}
          setFormData={setLocationFormData}
          cities={cities}
          selectedCity={selectedCityForLocation}
          setSelectedCity={setSelectedCityForLocation}
          onSubmit={handleCreateLocation}
          onClose={() => {
            setShowCreateLocationModal(false)
            resetLocationForm()
            setSelectedCityForLocation(null)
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
  readOnlyCity = false,
  onSubmit,
  onClose
}: {
  title: string
  formData: { name: string; description: string; latitude: string; longitude: string; radius_km: number }
  setFormData: (data: { name: string; description: string; latitude: string; longitude: string; radius_km: number }) => void
  cities: City[]
  selectedCity: City | null
  setSelectedCity: (city: City | null) => void
  readOnlyCity?: boolean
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
            {!readOnlyCity && (
              <div>
                <label className="block text-sm font-medium text-gray-700">City</label>
                <select
                  required
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  value={selectedCity?.id || ''}
                  onChange={(e) => {
                    const city = cities.find(c => c.id === parseInt(e.target.value))
                    setSelectedCity(city || null)
                  }}
                >
                  <option value="">Select a city</option>
                  {cities.map((city) => (
                    <option key={city.id} value={city.id}>
                      {city.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700">Area Name</label>
              <input
                type="text"
                required
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Enter area name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Description</label>
              <textarea
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Enter area description (optional)"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Latitude</label>
                <input
                  type="number"
                  step="0.0001"
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  value={formData.latitude}
                  onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                  placeholder="28.6139"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Longitude</label>
                <input
                  type="number"
                  step="0.0001"
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  value={formData.longitude}
                  onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                  placeholder="77.2090"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Coverage Radius (km)</label>
              <input
                type="number"
                min="1"
                max="10"
                step="0.5"
                required
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                value={formData.radius_km}
                onChange={(e) => setFormData({ ...formData, radius_km: parseFloat(e.target.value) })}
              />
              <p className="text-xs text-gray-500 mt-1">Default 3km radius for complete city coverage</p>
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
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-lg hover:bg-indigo-700"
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
