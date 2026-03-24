import React, { useState, useEffect } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Package,
  ShoppingCart,
  Image,
  Tag,
  Layers,
  Building,
  MapPin,
  LogOut,
  Menu,
  X,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Bell,
  User,
  BarChart3,
  Globe,
  Moon,
  Sun,
  Search
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useLocation as useLocationContext } from '../contexts/LocationContext'
import toast from 'react-hot-toast'

const Layout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [darkMode, setDarkMode] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [locationSelectorOpen, setLocationSelectorOpen] = useState(false)
  const [locationModalOpen, setLocationModalOpen] = useState(false)
  const [citySelectorOpen, setCitySelectorOpen] = useState(false)
  const { logout, admin } = useAuth()
  const { cities, locations, selectedCity, selectedLocation, setSelectedCity, setSelectedLocation, loading: locationsLoading, error: locationsError, refreshLocations } = useLocationContext()
  const navigate = useNavigate()
  const routerLocation = useLocation()

  useEffect(() => {
    if (!locationsLoading && selectedLocation) {
      console.log('selectedLocation changed:', selectedLocation?.name, selectedLocation?.id)
    }
  }, [selectedLocation, locationsLoading])

  const sections = [
    { id: 'main', name: 'Main', icon: LayoutDashboard },
    { id: 'management', name: 'Management', icon: Users },
    { id: 'operations', name: 'Operations', icon: ShoppingCart },
    { id: 'content', name: 'Content', icon: Image }
  ]

  const navigation = [
    {
      name: 'Dashboard',
      href: '/',
      icon: LayoutDashboard,
      badge: null,
      section: 'main'
    },
    {
      name: 'Users',
      href: '/users',
      icon: Users,
      badge: null,
      section: 'management'
    },
    {
      name: 'Categories',
      href: '/categories',
      icon: Tag,
      badge: null,
      section: 'management'
    },
    {
      name: 'Business Categories',
      href: '/business-categories',
      icon: Layers,
      badge: null,
      section: 'management'
    },
    {
      name: 'Businesses',
      href: '/businesses',
      icon: Building,
      badge: null,
      section: 'management'
    },
    {
      name: 'Locations',
      href: '/locations',
      icon: Globe,
      badge: null,
      section: 'management'
    },
    {
      name: 'Products',
      href: '/products',
      icon: Package,
      badge: null,
      section: 'management'
    },
    {
      name: 'Orders',
      href: '/orders',
      icon: ShoppingCart,
      badge: '12',
      section: 'operations'
    },
    {
      name: 'Banners',
      href: '/banners',
      icon: Image,
      badge: null,
      section: 'content'
    }
  ]

  const groupedNavigation = sections.map(section => ({
    ...section,
    items: navigation.filter(item => item.section === section.id)
  }))

  const [expandedSections, setExpandedSections] = useState({
    main: true,
    management: true,
    operations: false,
    content: false
  })

  const toggleSection = (sectionId) => {
    setExpandedSections(prev => ({
      ...prev,
      [sectionId]: !prev[sectionId]
    }))
  }

  const toggleDarkMode = () => {
    setDarkMode(!darkMode)
  }

  const handleLogout = async () => {
    try {
      await logout()
      toast.success('Logged out successfully')
      navigate('/login')
    } catch (error) {
      toast.error('Failed to logout')
    }
  }

  return (
    <div className={`min-h-screen ${darkMode ? 'dark' : ''} overflow-x-hidden`}>
      {/* Mobile sidebar */}
      {sidebarOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden animate-fade-in" onClick={() => setSidebarOpen(false)} />
          <div className="fixed inset-y-0 left-0 z-50 w-80 sidebar-premium lg:hidden animate-slide-in-left shadow-2xl">
            <SidebarContent
              groupedNavigation={groupedNavigation}
              expandedSections={expandedSections}
              toggleSection={toggleSection}
              location={routerLocation}
              onLogout={handleLogout}
              admin={admin}
              onClose={() => setSidebarOpen(false)}
            />
          </div>
        </>
      )}

      {/* Desktop sidebar */}
      <div className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 ${
        sidebarCollapsed ? 'lg:w-16' : 'lg:w-64'
      } z-30`}>
        <div className="flex-1 sidebar-premium shadow-lg animate-fade-in-up">
          <SidebarContent
            groupedNavigation={groupedNavigation}
            expandedSections={expandedSections}
            toggleSection={toggleSection}
            location={routerLocation}
            onLogout={handleLogout}
            admin={admin}
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
          />
        </div>
      </div>

      {/* Main content */}
      <div className={`transition-all duration-300 ease-in-out h-screen ${
        sidebarCollapsed ? 'lg:pl-16' : 'lg:pl-64'
      } flex flex-col relative z-10`}>
        {/* Premium Top Bar */}
        <div className="sticky top-0 z-30 card-premium border-b border-border/50 backdrop-blur-xl shadow-xl animate-fade-in overflow-visible">
          <div className="flex items-center justify-between px-6 py-4">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden btn-outline-premium p-2 rounded-xl hover:scale-105 transition-transform"
              >
                <Menu className="h-5 w-5" />
              </button>
              <button
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                className="hidden lg:block btn-outline-premium p-2 rounded-xl hover:scale-105 transition-transform"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="animate-slide-in-left">
                <h1 className="text-2xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
                  {navigation.find(item => item.href === routerLocation.pathname)?.name || 'Dashboard'}
                </h1>
                <p className="text-sm text-muted-foreground font-medium">
                  Welcome back, {admin?.name}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              {/* Premium Search */}
              <div className="hidden md:block relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-4 w-4 text-muted-foreground" />
                </div>
                <input
                  type="text"
                  placeholder="Search anything..."
                  className="input-premium pl-10 w-64 animate-scale-in"
                />
              </div>

              {/* City & Location Selector */}
              <div className="flex items-center space-x-2 relative z-[9998]">
                {/* City Selector */}
                <div className="relative">
                  <button
                    onClick={() => {
                      setCitySelectorOpen(!citySelectorOpen)
                      setLocationSelectorOpen(false)
                    }}
                    className={`btn-outline-premium px-3 py-2 rounded-xl hover:scale-105 transition-all duration-300 flex items-center space-x-2 border-2 ${
                      selectedCity ? 'border-blue-500/50 bg-blue-500/10' : 'border-border/50'
                    }`}
                  >
                    <div className="flex items-center space-x-2">
                      <div className="h-4 w-4 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
                        <Globe className="h-3 w-3 text-white" />
                      </div>
                      <span className={`text-xs font-medium ${
                        selectedCity ? 'text-blue-600' : 'text-foreground'
                      }`}>
                        {selectedCity?.name || 'City'}
                      </span>
                    </div>
                    <ChevronDown className={`h-3 w-3 transition-transform duration-300 ${
                      citySelectorOpen ? 'rotate-180' : ''
                    }`} />
                  </button>

                  {citySelectorOpen && (
                    <div className="absolute right-0 mt-2 w-56 card-premium shadow-xl animate-scale-in z-[9999] bg-white border border-gray-200">
                      <div className="p-3 border-b border-border/50 bg-gradient-to-r from-blue-50 to-indigo-50">
                        <h3 className="text-xs font-bold text-foreground">Select City</h3>
                        <p className="text-xs text-muted-foreground">Choose operating city</p>
                      </div>
                      <div className="max-h-48 overflow-y-auto">
                        {cities.map((city) => (
                          <button
                            key={city.id}
                            onClick={() => {
                              setSelectedCity(city)
                              setCitySelectorOpen(false)
                              // Reset location when city changes
                              setSelectedLocation(null)
                              toast.success(`Switched to ${city.name}`)
                            }}
                            className={`w-full text-left p-3 hover:bg-gray-50 transition-all duration-200 border-b border-gray-100 last:border-b-0 group ${
                              selectedCity?.id === city.id
                                ? 'bg-blue-100 border-l-4 border-blue-500'
                                : 'text-foreground hover:bg-gray-50'
                            }`}
                          >
                            <div className="flex items-center space-x-3">
                              <div className={`h-8 w-8 rounded-lg flex items-center justify-center shadow-md transition-all ${
                                selectedCity?.id === city.id
                                  ? 'bg-blue-500 shadow-blue-500/30'
                                  : 'bg-gradient-to-r from-blue-500 to-blue-600 group-hover:scale-110'
                              }`}>
                                <Globe className={`h-4 w-4 ${
                                  selectedCity?.id === city.id ? 'text-white' : 'text-white'
                                }`} />
                              </div>
                              <div className="flex-1">
                                <p className={`text-sm font-semibold transition-colors ${
                                  selectedCity?.id === city.id ? 'text-blue-600' : 'text-foreground group-hover:text-blue-600'
                                }`}>
                                  {city.name}
                                </p>
                                {city.description && (
                                  <p className={`text-xs transition-colors ${
                                    selectedCity?.id === city.id ? 'text-blue-500' : 'text-muted-foreground group-hover:text-blue-500'
                                  }`}>
                                    {city.description}
                                  </p>
                                )}
                              </div>
                              {selectedCity?.id === city.id && (
                                <div className="text-blue-500">
                                  <div className="h-2 w-2 bg-blue-500 rounded-full animate-pulse"></div>
                                </div>
                              )}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Area Selector - Only show if city is selected */}
                {selectedCity && (
                  <div className="relative">
                    <button
                      onClick={() => setLocationModalOpen(true)}
                      className={`btn-outline-premium px-3 py-2 rounded-xl hover:scale-105 transition-all duration-300 flex items-center space-x-2 border-2 ${
                        selectedLocation ? 'border-primary/50 bg-primary/10' : 'border-border/50'
                      }`}
                    >
                      <div className="flex items-center space-x-2">
                        <div className="h-4 w-4 bg-gradient-to-r from-primary to-primary/80 rounded-full flex items-center justify-center">
                          <div className="h-2 w-2 bg-white rounded-full"></div>
                        </div>
                        <span className={`text-xs font-medium ${
                          selectedLocation ? 'text-primary' : 'text-foreground'
                        }`}>
                          {selectedLocation?.name || 'Area'}
                        </span>
                      </div>
                      <ChevronDown className="h-3 w-3" />
                    </button>
                  </div>
                )}

                {/* Area Selection Modal */}
                {locationModalOpen && (
                  <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[80vh] m-4 animate-scale-in">
                      {/* Modal Header */}
                      <div className="p-6 border-b border-gray-200">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="h-12 w-12 bg-gradient-to-r from-primary to-primary/80 rounded-full flex items-center justify-center shadow-lg">
                              <Globe className="h-6 w-6 text-white" />
                            </div>
                            <div>
                              <h2 className="text-xl font-bold text-gray-900">Select Area</h2>
                              <p className="text-sm text-gray-600">Choose area in {selectedCity.name}</p>
                            </div>
                          </div>
                          <button
                            onClick={() => setLocationModalOpen(false)}
                            className="btn-outline-premium p-2 rounded-xl hover:scale-110 transition-all duration-300"
                          >
                            <X className="h-5 w-5" />
                          </button>
                        </div>
                      </div>

                      {/* Modal Content */}
                      <div className="flex-1 overflow-y-auto" style={{ maxHeight: 'calc(80vh - 140px)' }}>
                        {locationsLoading ? (
                          <div className="p-12 text-center">
                            <div className="text-gray-400 mb-4">
                              <div className="h-12 w-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
                            </div>
                            <p className="text-lg text-gray-600">Loading areas...</p>
                          </div>
                        ) : locationsError ? (
                          <div className="p-12 text-center">
                            <div className="text-red-500 mb-4">
                              <Globe className="h-16 w-16 mx-auto opacity-50" />
                            </div>
                            <p className="text-lg text-red-600 mb-2">Failed to load areas</p>
                            <p className="text-sm text-gray-600">{locationsError}</p>
                          </div>
                        ) : locations.length > 0 ? (
                          <div className="p-4">
                            <div className="grid grid-cols-1 gap-2">
                              {locations.map((location) => (
                                <button
                                  key={location.id}
                                  onClick={() => {
                                    setSelectedLocation(location)
                                    setLocationModalOpen(false)
                                    toast.success(`Switched to ${location.name}`)
                                  }}
                                  className={`w-full text-left p-4 hover:bg-gray-50 transition-all duration-200 border border-gray-200 rounded-xl group ${
                                    selectedLocation?.id === location.id
                                      ? 'bg-blue-50 border-blue-300 shadow-md'
                                      : 'hover:border-gray-300'
                                  }`}
                                >
                                  <div className="flex items-center space-x-4">
                                    <div className={`h-12 w-12 rounded-xl flex items-center justify-center shadow-md transition-all ${
                                      selectedLocation?.id === location.id
                                        ? 'bg-blue-500 shadow-blue-500/30'
                                        : 'bg-gradient-to-r from-blue-500 to-blue-600 group-hover:scale-110'
                                    }`}>
                                      <Globe className={`h-6 w-6 text-white`} />
                                    </div>
                                    <div className="flex-1">
                                      <p className={`text-base font-semibold transition-colors ${
                                        selectedLocation?.id === location.id ? 'text-blue-600' : 'text-gray-900 group-hover:text-blue-600'
                                      }`}>
                                        {location.name}
                                      </p>
                                      <p className={`text-sm transition-colors ${
                                        selectedLocation?.id === location.id ? 'text-blue-500' : 'text-gray-600 group-hover:text-blue-500'
                                      }`}>
                                        {location.radius_km}km radius • {location.description}
                                      </p>
                                    </div>
                                    {selectedLocation?.id === location.id && (
                                      <div className="text-blue-500">
                                        <div className="h-3 w-3 bg-blue-500 rounded-full animate-pulse"></div>
                                      </div>
                                    )}
                                  </div>
                                </button>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="p-12 text-center">
                            <div className="text-gray-400 mb-4">
                              <Globe className="h-16 w-16 mx-auto opacity-50" />
                            </div>
                            <p className="text-lg text-gray-600">No areas available</p>
                            <p className="text-sm text-gray-500 mt-2">Create areas to get started</p>
                          </div>
                        )}
                      </div>

                      {/* Modal Footer */}
                      <div className="p-6 border-t border-gray-200 bg-gray-50">
                        <div className="flex items-center justify-between">
                          <button
                            onClick={() => setLocationModalOpen(false)}
                            className="btn-outline-premium px-6 py-3 rounded-xl hover:scale-105 transition-all duration-300"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => {
                              navigate('/locations')
                              setLocationModalOpen(false)
                            }}
                            className="btn-premium px-6 py-3 rounded-xl hover:scale-105 transition-all duration-300"
                          >
                            Manage Areas
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Header Action Buttons */}
              <div className="flex items-center space-x-3">
                {/* Premium Dark mode toggle */}
                <button
                  onClick={toggleDarkMode}
                  className="btn-outline-premium p-2 rounded-xl hover:scale-110 transition-all duration-300 hover:shadow-glow"
                >
                  {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                </button>

                {/* Premium Notifications */}
                <div className="relative">
                  <button
                    onClick={() => setNotificationsOpen(!notificationsOpen)}
                    className="btn-outline-premium p-2 rounded-xl relative hover:scale-105 transition-transform animate-bounce-gentle bg-white border border-gray-200"
                  >
                    <Bell className="h-5 w-5" />
                    <span className="absolute -top-1 -right-1 h-4 w-4 bg-destructive rounded-full text-xs text-destructive-foreground flex items-center justify-center font-bold animate-pulse-slow">
                      3
                    </span>
                  </button>
                  {notificationsOpen && (
                    <div className="fixed right-0 mt-3 mr-6 w-80 card-premium shadow-lg animate-scale-in z-[9999]">
                      <div className="p-4 border-b border-border/50">
                        <h3 className="text-sm font-semibold text-foreground">Notifications</h3>
                      </div>
                      <div className="max-h-64 overflow-y-auto">
                        <div className="p-4 border-b border-border/20 hover:bg-accent/10 transition-colors">
                          <p className="text-sm text-foreground font-medium">New order received</p>
                          <p className="text-xs text-muted-foreground">2 minutes ago</p>
                        </div>
                        <div className="p-4 border-b border-border/20 hover:bg-accent/10 transition-colors">
                          <p className="text-sm text-foreground font-medium">Product stock low</p>
                          <p className="text-xs text-muted-foreground">1 hour ago</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Premium User menu */}
                <div className="relative">
                  <button className="flex items-center space-x-3 btn-outline-premium px-3 py-2 rounded-xl hover:scale-105 transition-transform">
                    <div className="h-8 w-8 bg-gradient-to-r from-primary to-primary/80 rounded-full flex items-center justify-center shadow-inner">
                      <User className="h-4 w-4 text-primary-foreground" />
                    </div>
                    <div className="hidden md:block text-left">
                      <p className="text-sm font-semibold text-foreground">{admin?.name}</p>
                      <p className="text-xs text-muted-foreground">{admin?.role}</p>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <main className="flex-1 relative">
            <div className="py-8 px-6 lg:px-8 overflow-y-auto">
              <div className="max-w-7xl mx-auto">
                <Outlet />
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}

const SidebarContent = ({
  groupedNavigation,
  expandedSections,
  toggleSection,
  location,
  onLogout,
  admin,
  onClose,
  collapsed,
  onToggleCollapse
}) => {
  return (
    <div className="flex flex-col h-full">
      {/* Premium Header */}
      <div className="flex items-center justify-between h-16 px-4 border-b border-border/30">
        {!collapsed && (
          <div className="flex items-center space-x-3 animate-fade-in">
            <div className="h-8 w-8 bg-gradient-to-r from-primary to-primary/80 rounded-lg flex items-center justify-center shadow-lg">
              <Globe className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <span className="text-lg font-bold bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text text-transparent">
                Gullybazar
              </span>
            </div>
          </div>
        )}
        {onToggleCollapse && (
          <button
            onClick={onToggleCollapse}
            className="btn-outline-premium p-2 rounded-lg hover:scale-110 transition-all duration-300"
          >
            <ChevronRight className={`h-4 w-4 transition-transform duration-300 ${collapsed ? 'rotate-180' : ''}`} />
          </button>
        )}
        {onClose && (
          <button
            onClick={onClose}
            className="btn-outline-premium p-2 rounded-lg hover:scale-110 transition-all duration-300 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Premium Navigation */}
      <nav className="flex-1 px-3 py-6 space-y-2 overflow-y-auto">
        {groupedNavigation.map((section) => (
          <div key={section.id} className="space-y-1">
            {!collapsed && (
              <button
                onClick={() => toggleSection(section.id)}
                className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors rounded-lg hover:bg-accent/10"
              >
                <div className="flex items-center space-x-2">
                  <section.icon className="h-4 w-4" />
                  <span>{section.name}</span>
                </div>
                <ChevronDown className={`h-4 w-4 transition-transform duration-300 ${
                  expandedSections[section.id] ? '' : '-rotate-90'
                }`} />
              </button>
            )}
            {(expandedSections[section.id] || collapsed) && (
              <div className="space-y-1 ml-1">
                {section.items.map((item) => {
                  const isActive = location.pathname === item.href
                  return (
                    <a
                      key={item.name}
                      href={item.href}
                      className={`sidebar-item-premium group flex items-center px-3 py-3 text-sm font-medium rounded-lg transition-all duration-300 ${
                        isActive
                          ? 'active bg-gradient-to-r from-primary/20 to-accent/20 text-primary border-l-2 border-primary'
                          : 'text-muted-foreground hover:text-foreground'
                      } ${collapsed ? 'justify-center px-2' : ''}`}
                      onClick={(e) => {
                        e.preventDefault()
                        window.history.pushState(null, '', item.href)
                        window.dispatchEvent(new PopStateEvent('popstate'))
                        onClose && onClose()
                      }}
                    >
                      <item.icon className={`flex-shrink-0 h-5 w-5 transition-colors ${
                        isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
                      } ${collapsed ? '' : 'mr-3'}`} />
                      {!collapsed && (
                        <>
                          <span className="truncate">{item.name}</span>
                          {item.badge && (
                            <span className={`ml-auto badge-premium ${
                              item.badge === 'New' ? 'badge-premium-success' : 'badge-premium-info'
                            }`}>
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
                    </a>
                  )
                })}
              </div>
            )}
          </div>
        ))}
      </nav>

      {/* Premium Footer */}
      <div className="flex-shrink-0 p-3 border-t border-border/30">
        {!collapsed && (
          <div className="flex items-center mb-3 p-2 rounded-lg bg-gradient-to-r from-accent/10 to-primary/10 animate-float">
            <div className="h-10 w-10 bg-gradient-to-r from-primary to-accent rounded-lg flex items-center justify-center shadow-lg">
              <User className="h-5 w-5 text-primary-foreground" />
            </div>
            <div className="ml-3 flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">
                {admin?.name}
              </p>
              <p className="text-xs text-muted-foreground font-medium">
                {admin?.role}
              </p>
            </div>
          </div>
        )}
        <button
          onClick={onLogout}
          className={`sidebar-item-premium group flex items-center w-full px-3 py-3 text-sm font-medium rounded-lg text-muted-foreground hover:text-destructive transition-colors ${
            collapsed ? 'justify-center px-2' : ''
          }`}
        >
          <LogOut className={`flex-shrink-0 h-5 w-5 text-muted-foreground group-hover:text-destructive transition-colors ${
            collapsed ? '' : 'mr-3'
          }`} />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  )
}

export default Layout
