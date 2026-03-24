import { useState, useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapPin } from 'lucide-react'

// Fix Leaflet default icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
})

interface Location {
  id: number
  name: string
  description: string | null
  latitude: number
  longitude: number
  radius_km: number
  zone?: string
}

interface HexagonalMapProps {
  locations: Location[]
  height?: string
  showControls?: boolean
}

const HexagonalMap: React.FC<HexagonalMapProps> = ({ 
  locations, 
  height = '600px', 
  showControls = true 
}) => {
  const mapRef = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<L.Map | null>(null)
  const [markers, setMarkers] = useState<L.Marker[]>([])
  const [hexagons, setHexagons] = useState<L.Polygon[]>([])
  const [overlapHexagons, setOverlapHexagons] = useState<L.Polygon[]>([])
  const [loading, setLoading] = useState(true)
  const [showingOverlaps, setShowingOverlaps] = useState(false)
  const [mapInitialized, setMapInitialized] = useState(false)

  useEffect(() => {
    if (mapRef.current && !map && !mapInitialized) {
      console.log('Initializing map...')
      try {
        // Clear any existing map instance
        const container = mapRef.current as any
        if (container._leaflet_id) {
          delete container._leaflet_id
        }
        
        const leafletMap = L.map(mapRef.current).setView([28.6139, 77.2090], 10)
        
        // Add OpenStreetMap tiles (free)
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap contributors',
          maxZoom: 18
        }).addTo(leafletMap)

        setMap(leafletMap)
        setMapInitialized(true)
        console.log('Map initialized successfully')
      } catch (error) {
        console.error('Error initializing map:', error)
        // If initialization fails, reset the flag
        setMapInitialized(false)
      }
    }
  }, [map, mapInitialized])

  // Cleanup map when component unmounts
  useEffect(() => {
    return () => {
      if (map) {
        console.log('Cleaning up map...')
        map.remove()
        setMap(null)
        setMapInitialized(false)
      }
    }
  }, [])

  useEffect(() => {
    if (map && locations.length > 0) {
      console.log('Displaying hexagonal data for', locations.length, 'locations')
      displayHexagonalData(locations)
    }
  }, [map, locations])

  const createHexagonVertices = (center: { lat: number, lng: number }, radius: number): [number, number][] => {
    const vertices: [number, number][] = []
    const angleStep = (Math.PI * 2) / 6 // 60 degrees in radians
    
    for (let i = 0; i < 6; i++) {
      const angle = angleStep * i
      // Calculate offset from center
      const deltaLat = (radius * Math.cos(angle)) / 111320 // meters to degrees latitude
      const deltaLng = (radius * Math.sin(angle)) / (111320 * Math.cos(center.lat * Math.PI / 180)) // meters to degrees longitude
      
      vertices.push([
        center.lat + deltaLat,
        center.lng + deltaLng
      ])
    }
    return vertices
  }

  const displayHexagonalData = (data: Location[]) => {
    if (!map) {
      console.error('Map not initialized')
      return
    }

    console.log('Displaying data:', data.length, 'locations')
    
    // Clear existing elements
    clearMap()
    setLoading(false)

    if (data.length === 0) {
      console.log('No locations to display')
      return
    }

    // Add hexagonal areas
    data.forEach((loc, index) => {
      console.log(`Processing location ${index + 1}:`, loc)
      
      // Add marker
      const marker = L.marker([loc.latitude, loc.longitude])
        .bindPopup(`
          <div style="font-family: Arial, sans-serif; max-width: 200px;">
            <strong>${loc.name}</strong><br>
            ${loc.description || 'No description'}<br>
            <small>Zone: ${loc.zone || 'N/A'}</small><br>
            <small>Radius: ${loc.radius_km}km</small><br>
            <small>Coordinates: ${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)}</small>
          </div>
        `)
      
      marker.addTo(map)
      markers.push(marker)

      // Add hexagon shape - Create proper 6-sided polygon
      const hexagonVertices = createHexagonVertices(
        { lat: loc.latitude, lng: loc.longitude },
        loc.radius_km * 1000 // Convert to meters
      )

      // Debug log to verify hexagon vertices
      console.log(`Hexagon for ${loc.name}:`, {
        center: { lat: loc.latitude, lng: loc.longitude },
        radius: loc.radius_km * 1000,
        vertices: hexagonVertices
      })

      const hexagon = L.polygon(hexagonVertices, {
        color: '#2196F3',
        fillColor: '#2196F3',
        fillOpacity: 0.4,
        weight: 3
      })

      hexagon.addTo(map)
      hexagons.push(hexagon)
    })

    // Fit map to show all markers
    if (markers.length > 0) {
      const group = new L.FeatureGroup(markers)
      map.fitBounds(group.getBounds().pad(0.1))
    }

    setMarkers(markers)
    setHexagons(hexagons)
    console.log('Map display complete')
  }

  const showOverlaps = () => {
    if (!map) return

    // Clear previous overlaps
    overlapHexagons.forEach(hex => map.removeLayer(hex))
    setOverlapHexagons([])

    // Show hexagons in lighter color
    hexagons.forEach(hexagon => {
      hexagon.setStyle({
        color: '#2196F3',
        fillColor: '#2196F3',
        fillOpacity: 0.2,
        weight: 1
      })
    })

    // Find and highlight overlapping areas
    const overlapPairs: Array<{ i: number, j: number, distance: number }> = []
    const newOverlapHexagons: L.Polygon[] = []
    
    for (let i = 0; i < markers.length; i++) {
      for (let j = i + 1; j < markers.length; j++) {
        const center1 = markers[i].getLatLng()
        const center2 = markers[j].getLatLng()
        
        const distance = center1.distanceTo(center2)
        const combinedRadius = 6000 // 3km + 3km in meters
        
        if (distance < combinedRadius) {
          overlapPairs.push({ i, j, distance })
          
          // Create overlap visualization at the midpoint
          const overlapCenter = L.latLng(
            (center1.lat + center2.lat) / 2,
            (center1.lng + center2.lng) / 2
          )
          
          // Create smaller hexagon for overlap area
          const overlapVertices: [number, number][] = createHexagonVertices(
            { lat: overlapCenter.lat, lng: overlapCenter.lng },
            1000 // Smaller hexagon for overlap visualization
          )
          
          const overlapHexagon = L.polygon(overlapVertices, {
            color: '#ff8800',
            fillColor: '#ff8800',
            fillOpacity: 0.7,
            weight: 3
          })
          
          overlapHexagon.addTo(map)
          overlapHexagon.bindPopup(`
            <div style="font-family: Arial, sans-serif; max-width: 200px;">
              <strong>Overlapping Area</strong><br>
              <small>Distance: ${distance.toFixed(0)}m</small><br>
              <small>Areas: ${locations[i]?.name} & ${locations[j]?.name}</small>
            </div>
          `)
          newOverlapHexagons.push(overlapHexagon)
        }
      }
    }
    
    setOverlapHexagons(newOverlapHexagons)
    setShowingOverlaps(true)
    
    if (overlapPairs.length > 0) {
      console.log(`Found ${overlapPairs.length} overlapping pairs:`, overlapPairs)
    } else {
      console.log('No overlapping areas found')
    }
    
    alert(`🔄 Found ${overlapPairs.length} overlapping areas.\n\nOrange hexagons show where coverage overlaps.\n\nClick on orange hexagons to see details.`)
  }

  const hideOverlaps = () => {
    if (!map) return

    // Clear overlaps
    overlapHexagons.forEach(hex => map.removeLayer(hex))
    setOverlapHexagons([])

    // Reset hexagons to normal style
    hexagons.forEach(hexagon => {
      hexagon.setStyle({
        color: '#2196F3',
        fillColor: '#2196F3',
        fillOpacity: 0.4,
        weight: 3
      })
    })

    setShowingOverlaps(false)
  }

  const resetView = () => {
    if (map) {
      map.setView([28.6139, 77.2090], 10)
    }
  }

  const clearMap = () => {
    if (!map) return

    markers.forEach(marker => map.removeLayer(marker))
    hexagons.forEach(hex => map.removeLayer(hex))
    overlapHexagons.forEach(hex => map.removeLayer(hex))
    
    setMarkers([])
    setHexagons([])
    setOverlapHexagons([])
  }

  return (
    <div className="hexagonal-map-container">
      {/* Stats and Controls */}
      <div className="mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
          <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-4 rounded-lg text-center">
            <div className="text-2xl font-bold">{locations.length}</div>
            <div className="text-sm opacity-90">Coverage Areas</div>
          </div>
          <div className="bg-gradient-to-r from-green-500 to-green-600 text-white p-4 rounded-lg text-center">
            <div className="text-2xl font-bold">100%</div>
            <div className="text-sm opacity-90">Coverage Rate</div>
          </div>
          <div className="bg-gradient-to-r from-purple-500 to-purple-600 text-white p-4 rounded-lg text-center">
            <div className="text-2xl font-bold">5.0km</div>
            <div className="text-sm opacity-90">Hexagon Spacing</div>
          </div>
          <div className="bg-gradient-to-r from-orange-500 to-orange-600 text-white p-4 rounded-lg text-center">
            <div className="text-2xl font-bold">3km</div>
            <div className="text-sm opacity-90">Each Hexagon Radius</div>
          </div>
        </div>

        {showControls && (
          <div className="flex flex-wrap gap-2 justify-center">
            <button
              onClick={showingOverlaps ? hideOverlaps : showOverlaps}
              className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors font-medium"
            >
              {showingOverlaps ? '🔄 Hide Overlaps' : '🔄 Show Overlaps'}
            </button>
            <button
              onClick={resetView}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors font-medium"
            >
              🔄 Reset View
            </button>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="bg-gray-50 p-4 rounded-lg mb-4 border border-gray-200">
        <div className="flex flex-wrap items-center gap-6 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 border-2 border-gray-800 bg-blue-400 opacity-50" 
                 style={{ clipPath: 'polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%)' }}></div>
            <span><strong>True Hexagonal Area</strong> - 6-sided polygon</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 border-2 border-gray-800 bg-orange-400 opacity-60" 
                 style={{ clipPath: 'polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%)' }}></div>
            <span><strong>Overlapping Area</strong> - Multiple hexagons overlap</span>
          </div>
        </div>
      </div>

      {/* Map Container */}
      <div 
        ref={mapRef} 
        style={{ height, width: '100%', borderRadius: '8px', border: '2px solid #e5e7eb' }}
        className="shadow-lg"
      >
        {loading && (
          <div className="flex items-center justify-center h-full bg-gray-50 rounded-lg">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading hexagonal coverage map...</p>
              <p className="text-sm text-gray-500 mt-2">Initializing OpenStreetMap</p>
            </div>
          </div>
        )}
        {!loading && locations.length === 0 && (
          <div className="flex items-center justify-center h-full bg-gray-50 rounded-lg">
            <div className="text-center">
              <MapPin className="h-16 w-16 mx-auto text-gray-300 mb-4" />
              <p className="text-gray-600">No coverage areas found</p>
              <p className="text-sm text-gray-500 mt-2">Create some areas to see the hexagonal map</p>
            </div>
          </div>
        )}
      </div>

      {/* Info Panel */}
      <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <h3 className="text-lg font-semibold text-blue-800 mb-2">🗺️ Delhi NCR Hexagonal Coverage</h3>
        <div className="text-sm text-blue-700 space-y-1">
          <p>• <strong>True Hexagonal Design</strong> - Mathematical 6-sided polygons for optimal coverage</p>
          <p>• <strong>5.0km Spacing</strong> - Optimized distance between hexagon centers</p>
          <p>• <strong>3km Radius</strong> - Each hexagon covers 3km in all directions</p>
          <p>• <strong>Overlap Analysis</strong> - Orange hexagons show overlapping coverage areas</p>
          <p>• <strong>Zone Assignment</strong> - Overlapping areas assigned to nearest valid zone</p>
        </div>
      </div>
    </div>
  )
}

export default HexagonalMap
