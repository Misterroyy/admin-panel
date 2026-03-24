import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import axios from 'axios'
import { useAuth } from './AuthContext'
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
  city?: City
}

interface LocationContextType {
  cities: City[]
  locations: Location[]
  selectedCity: City | null
  selectedLocation: Location | null
  setSelectedCity: (city: City | null) => void
  setSelectedLocation: (location: Location | null) => void
  loading: boolean
  error: string
  refreshLocations: (cityId?: number) => Promise<void>
  refreshCities: () => Promise<void>
}

const LocationContext = createContext<LocationContextType | undefined>(undefined)

interface LocationProviderProps {
  children: ReactNode
}

export const LocationProvider: React.FC<LocationProviderProps> = ({ children }) => {
  const [cities, setCities] = useState<City[]>([])
  const [locations, setLocations] = useState<Location[]>([])
  const [selectedCity, setSelectedCity] = useState<City | null>(null)
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const { isAuthenticated, loading: authLoading } = useAuth()
  const navigate = useNavigate()

  const fetchCities = async () => {
    try {
      setError('')
      const response = await axios.get('http://localhost:3004/api/v1/admin/cities')
      setCities(response.data.cities)

      // If no city is selected and we have cities, select the first one
      if (!selectedCity && response.data.cities.length > 0) {
        const savedCityId = localStorage.getItem('selectedCityId')
        if (savedCityId) {
          const savedCity = response.data.cities.find((city: City) => city.id === parseInt(savedCityId))
          if (savedCity) {
            setSelectedCity(savedCity)
          } else {
            setSelectedCity(response.data.cities[0])
          }
        } else {
          setSelectedCity(response.data.cities[0])
        }
      }
    } catch (err: any) {
      if (err.response?.status === 401) {
        // Unauthorized - redirect to login
        navigate('/login')
        return
      }
      setError(err.response?.data?.error || 'Failed to load cities')
    }
  }

  const fetchLocations = async (cityId?: number) => {
    try {
      setError('')
      let response
      
      if (cityId) {
        // Fetch locations for specific city using the city parameter
        response = await axios.get(`http://localhost:3004/api/v1/admin/locations?city_id=${cityId}&limit=200`)
      } else {
        // Fetch all locations without city filter
        response = await axios.get('http://localhost:3004/api/v1/admin/locations?limit=200')
      }
      
      // Handle the grouped response format from the API
      const groupedLocations = response.data.locations || []
      let fetchedLocations: Location[] = []
      
      if (groupedLocations.length > 0 && typeof groupedLocations[0] === 'object' && 'locations' in groupedLocations[0]) {
        // Flatten grouped locations into a single array
        fetchedLocations = groupedLocations.flatMap((group: any) => group.locations || [])
      } else {
        // If it's already a flat array, use it directly
        fetchedLocations = groupedLocations as Location[]
      }
      
      // Update the locations state
      setLocations(fetchedLocations)

      // If no location is selected and we have locations, select the first one
      if (!selectedLocation && fetchedLocations.length > 0) {
        const savedLocationId = localStorage.getItem('selectedLocationId')
        if (savedLocationId) {
          const savedLocation = fetchedLocations.find((loc: Location) => loc.id === parseInt(savedLocationId))
          if (savedLocation) {
            setSelectedLocation(savedLocation)
            // Also set the city if it's not set
            if (!selectedCity && savedLocation.city) {
              setSelectedCity(savedLocation.city)
            }
          } else {
            setSelectedLocation(fetchedLocations[0])
            if (!selectedCity && fetchedLocations[0].city) {
              setSelectedCity(fetchedLocations[0].city)
            }
          }
        } else {
          setSelectedLocation(fetchedLocations[0])
          if (!selectedCity && fetchedLocations[0].city) {
            setSelectedCity(fetchedLocations[0].city)
          }
        }
      }
    } catch (err: any) {
      if (err.response?.status === 401) {
        // Unauthorized - redirect to login
        navigate('/login')
        return
      }
      setError(err.response?.data?.error || 'Failed to load locations')
    } finally {
      setLoading(false)
    }
  }

  const handleSetSelectedCity = (city: City | null) => {
    setSelectedCity(city)
    if (city) {
      localStorage.setItem('selectedCityId', city.id.toString())
      // Fetch locations for the selected city
      fetchLocations(city.id)
      // Reset selected location when city changes
      setSelectedLocation(null)
      localStorage.removeItem('selectedLocationId')
    } else {
      localStorage.removeItem('selectedCityId')
      // Fetch all locations when no city is selected
      fetchLocations()
      setSelectedLocation(null)
      localStorage.removeItem('selectedLocationId')
    }
  }

  const handleSetSelectedLocation = (location: Location | null) => {
    setSelectedLocation(location)
    if (location) {
      localStorage.setItem('selectedLocationId', location.id.toString())
      // Also set the city if it's different
      if (location.city && (!selectedCity || selectedCity.id !== location.city.id)) {
        setSelectedCity(location.city)
      }
    } else {
      localStorage.removeItem('selectedLocationId')
    }
  }

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      fetchCities()
      fetchLocations()
    } else if (!authLoading && !isAuthenticated) {
      setLoading(false)
    }
  }, [authLoading, isAuthenticated])

  const value: LocationContextType = {
    cities,
    locations,
    selectedCity,
    selectedLocation,
    setSelectedCity: handleSetSelectedCity,
    setSelectedLocation: handleSetSelectedLocation,
    loading,
    error,
    refreshLocations: fetchLocations,
    refreshCities: fetchCities
  }

  return (
    <LocationContext.Provider value={value}>
      {children}
    </LocationContext.Provider>
  )
}

export const useLocation = (): LocationContextType => {
  const context = useContext(LocationContext)
  if (context === undefined) {
    throw new Error('useLocation must be used within a LocationProvider')
  }
  return context
}
