import { useEffect, useState } from 'react'
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
} from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import './App.css'

import {
  getPlaces,
  getNearbyPlaces,
  createPlace,
  updatePlace,
  deletePlace,
  type Place,
  type NearbyPlace,
} from './services/places'

import PlaceDiscoveryList from './components/PlaceDiscoveryList'

const categories = [
  'All Places',
  'Food & Drinks',
  'Nature',
  'Attractions',
  'Facilities',
]

const categoryMapping: Record<string, string[]> = {
  'Food & Drinks': ['cafe', 'restaurant', 'food', 'bar'],
  Nature: ['nature', 'beach', 'waterfall', 'park'],
  Attractions: ['attraction', 'tourist_attraction', 'temple'],
  Facilities: ['facility', 'hospital', 'school', 'public_facility'],
}

const CARTO_KEY = import.meta.env.VITE_CARTO_API_KEY

const mapStyles = {
  default: {
    name: 'Default',
    description: 'Classic street map',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
  minimal: {
    name: 'Minimal',
    description: 'Clean and simple',
    url: `https://basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}.png?key=${CARTO_KEY}`,
    attribution: '&copy; OpenStreetMap &copy; CARTO',
  },
  satellite: {
    name: 'Satellite',
    description: 'Real-world imagery',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
  },
  dark: {
    name: 'Dark',
    description: 'Dark themed map',
    url: `https://basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}.png?key=${CARTO_KEY}`,
    attribution: '&copy; OpenStreetMap &copy; CARTO',
  },
}

const initialForm = {
  name: '',
  description: '',
  category: 'cafe',
  address: '',
  latitude: '',
  longitude: '',
}

function App() {
  const [mapStyle, setMapStyle] =
    useState<keyof typeof mapStyles>('minimal')

  const [showLayers, setShowLayers] = useState(false)

  const [places, setPlaces] = useState<Place[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('All Places')

  const [nearbyMode, setNearbyMode] = useState(false)
  const [nearbyResults, setNearbyResults] = useState<NearbyPlace[]>([])
  const [nearbyLoading, setNearbyLoading] = useState(false)
  const [nearbyError, setNearbyError] = useState('')
  const [radius, setRadius] = useState('5000')

  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null)

  const [showAddPlace, setShowAddPlace] = useState(false)
  const [editingPlace, setEditingPlace] = useState<Place | null>(null)

  const [formData, setFormData] = useState(initialForm)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [submitSuccess, setSubmitSuccess] = useState('')

  // Saved places
  const [savedPlaceIds, setSavedPlaceIds] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('citypulse-saved-places')
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  const [savedMode, setSavedMode] = useState(false)

  useEffect(() => {
    localStorage.setItem(
      'citypulse-saved-places',
      JSON.stringify(savedPlaceIds)
    )
  }, [savedPlaceIds])

  function toggleSavedPlace(placeId: number) {
    setSavedPlaceIds((current) =>
      current.includes(placeId)
        ? current.filter((id) => id !== placeId)
        : [...current, placeId]
    )
  }

  function isPlaceSaved(placeId: number) {
    return savedPlaceIds.includes(placeId)
  }

  function openSavedPlaces() {
    setSavedMode(true)
    setNearbyMode(false)
    setNearbyResults([])
    setSelectedPlace(null)
    setShowAddPlace(false)
    setSearchQuery('')
    setActiveCategory('All Places')
  }

  function showExplore() {
    setSavedMode(false)
    setNearbyMode(false)
    setNearbyResults([])
    setSelectedPlace(null)
    setShowAddPlace(false)
    setSearchQuery('')
    setActiveCategory('All Places')
  }

  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>(() => {
    const saved = localStorage.getItem('citypulse-theme')
    return saved === 'light' || saved === 'dark' ? saved : 'system'
  })

  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia('(prefers-color-scheme: dark)').matches
  )

  async function fetchPlaces() {
    try {
      setLoading(true)
      setError(null)

      const data = await getPlaces()
      setPlaces(data)
    } catch (err) {
      console.error('Failed to fetch places:', err)
      setError('Unable to load places. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPlaces()
  }, [])

  useEffect(() => {
    let isActive = true

    const syncPlaces = async () => {
      if (document.visibilityState !== 'visible') return

      try {
        const data = await getPlaces()

        if (isActive) {
          setPlaces(data)
          setError(null)
        }
      } catch (err) {
        if (isActive) {
          console.error('Failed to sync places:', err)
        }
      }
    }

    const intervalId = window.setInterval(syncPlaces, 10000)

    document.addEventListener('visibilitychange', syncPlaces)

    return () => {
      isActive = false
      window.clearInterval(intervalId)
      document.removeEventListener('visibilitychange', syncPlaces)
    }
  }, [])

  useEffect(() => {
    if (!selectedPlace) return

    const updatedPlace = places.find(
      (place) => place.id === selectedPlace.id
    )

    if (updatedPlace) {
      setSelectedPlace(updatedPlace)
    } else {
      setSelectedPlace(null)
    }
  }, [places])

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')

    const updateTheme = (event: MediaQueryListEvent) => {
      setSystemDark(event.matches)
    }

    media.addEventListener('change', updateTheme)

    return () => media.removeEventListener('change', updateTheme)
  }, [])

  useEffect(() => {
    localStorage.setItem('citypulse-theme', theme)
  }, [theme])

  const activeTheme =
    theme === 'system'
      ? systemDark
        ? 'dark'
        : 'light'
      : theme

  async function handleFindNearby() {
    if (!navigator.geolocation) {
      setNearbyError('Geolocation is not supported by your browser.')
      return
    }

    setNearbyLoading(true)
    setNearbyError('')
    setSubmitSuccess('')
    setSavedMode(false)

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const results = await getNearbyPlaces(
            position.coords.latitude,
            position.coords.longitude,
            Number(radius)
          )

          setNearbyResults(results)
          setNearbyMode(true)
          setSearchQuery('')
          setActiveCategory('All Places')
          setSelectedPlace(null)
        } catch (err) {
          console.error('Nearby search failed:', err)
          setNearbyError(
            'Unable to find nearby places. Please try again.'
          )
        } finally {
          setNearbyLoading(false)
        }
      },
      (geoError) => {
        console.error('Geolocation error:', geoError)

        if (geoError.code === geoError.PERMISSION_DENIED) {
          setNearbyError(
            'Location permission denied. Please allow location access.'
          )
        } else if (geoError.code === geoError.TIMEOUT) {
          setNearbyError('Location request timed out. Try again.')
        } else {
          setNearbyError('Unable to retrieve your current location.')
        }

        setNearbyLoading(false)
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000,
      }
    )
  }

  function clearNearby() {
    setNearbyMode(false)
    setNearbyResults([])
    setNearbyError('')
  }

  const nearbyIds = new Set(nearbyResults.map((place) => place.id))

  const filteredPlaces = places.filter((place) => {
    const query = searchQuery.toLowerCase().trim()

    const matchesSearch =
      !query ||
      place.name.toLowerCase().includes(query) ||
      (place.description ?? '').toLowerCase().includes(query) ||
      (place.address ?? '').toLowerCase().includes(query)

    const allowedCategories = categoryMapping[activeCategory]

    const matchesCategory =
      activeCategory === 'All Places' ||
      (allowedCategories?.includes(place.category.toLowerCase()) ?? false)

    const matchesNearby =
      !nearbyMode || nearbyIds.has(place.id)

    const matchesSaved =
      !savedMode || isPlaceSaved(place.id)

    return (
      matchesSearch &&
      matchesCategory &&
      matchesNearby &&
      matchesSaved
    )
  })

  const sortedPlaces = nearbyMode
    ? [...filteredPlaces].sort((a, b) => {
        const distanceA =
          nearbyResults.find((item) => item.id === a.id)?.distance_meters ??
          Infinity

        const distanceB =
          nearbyResults.find((item) => item.id === b.id)?.distance_meters ??
          Infinity

        return distanceA - distanceB
      })
    : filteredPlaces

  function getDistanceLabel(distance: number) {
    if (distance < 1000) {
      return `${Math.round(distance)} m away`
    }

    return `${(distance / 1000).toFixed(1)} km away`
  }

  function getCategoryLabel(category: string) {
    return category.replaceAll('_', ' ')
  }

  function openPlaceDetails(place: Place) {
    setSelectedPlace(place)
  }

  function openAddPlace() {
    setSavedMode(false)
    setSelectedPlace(null)
    setEditingPlace(null)
    setFormData(initialForm)
    setSubmitError('')
    setSubmitSuccess('')
    setShowAddPlace(true)
  }

  function openEditPlace(place: Place) {
    setSelectedPlace(null)
    setEditingPlace(place)

    setFormData({
      name: place.name,
      description: place.description ?? '',
      category: place.category,
      address: place.address ?? '',
      latitude: String(place.latitude),
      longitude: String(place.longitude),
    })

    setSubmitError('')
    setSubmitSuccess('')
    setShowAddPlace(true)
  }

  function validateCoordinates() {
    const latitude = Number(formData.latitude)
    const longitude = Number(formData.longitude)

    if (
      formData.latitude.trim() === '' ||
      formData.longitude.trim() === '' ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      setSubmitError('Please enter valid latitude and longitude.')
      return null
    }

    return { latitude, longitude }
  }

  async function handleAddPlace(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault()

    setSubmitting(true)
    setSubmitError('')
    setSubmitSuccess('')

    const coordinates = validateCoordinates()

    if (!coordinates) {
      setSubmitting(false)
      return
    }

    try {
      const newPlace = await createPlace({
        ...formData,
        ...coordinates,
      })

      setPlaces((current) => [...current, newPlace])
      setFormData(initialForm)
      setShowAddPlace(false)
      setSearchQuery('')
      setActiveCategory('All Places')
      clearNearby()
      setSavedMode(false)
      setSubmitSuccess('Place added successfully.')
    } catch (err) {
      console.error('Failed to add place:', err)
      setSubmitError('Failed to add place. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleEditPlace(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault()

    if (!editingPlace) return

    setSubmitting(true)
    setSubmitError('')
    setSubmitSuccess('')

    const coordinates = validateCoordinates()

    if (!coordinates) {
      setSubmitting(false)
      return
    }

    try {
      await updatePlace(editingPlace.id, {
        ...formData,
        ...coordinates,
      })

      const refreshedPlaces = await getPlaces()
      setPlaces(refreshedPlaces)

      setShowAddPlace(false)
      setEditingPlace(null)
      setFormData(initialForm)
      clearNearby()
      setSavedMode(false)
      setSubmitSuccess('Place updated successfully.')
    } catch (err) {
      console.error('Failed to update place:', err)
      setSubmitError('Failed to update place. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDeletePlace(place: Place) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${place.name}"?`
    )

    if (!confirmed) return

    try {
      await deletePlace(place.id)

      const refreshedPlaces = await getPlaces()
      setPlaces(refreshedPlaces)

      setSavedPlaceIds((current) =>
        current.filter((id) => id !== place.id)
      )

      if (nearbyMode) {
        setNearbyResults((current) =>
          current.filter((item) => item.id !== place.id)
        )
      }

      setSelectedPlace(null)
      setSubmitSuccess('Place deleted successfully.')
      setError(null)
    } catch (err) {
      console.error('Failed to delete place:', err)
      setError('Failed to delete place. Please try again.')
    }
  }

  const selectedNearbyPlace = selectedPlace
    ? nearbyResults.find((item) => item.id === selectedPlace.id)
    : undefined

  const placeDistances = Object.fromEntries(
    nearbyResults.map((item) => [
      item.id,
      item.distance_meters,
    ])
  )

  return (
    <main className="app" data-theme={activeTheme}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">C</div>
          <span>CityPulse</span>
        </div>

        <p className="menu-label">MENU</p>

        <nav>
          <button
            className={`nav-item ${!savedMode ? 'active' : ''}`}
            type="button"
            onClick={showExplore}
          >
            ⌖ <span>Explore</span>
          </button>

          <button
            className={`nav-item ${savedMode ? 'active' : ''}`}
            type="button"
            onClick={openSavedPlaces}
          >
            ♡ <span>Saved Places</span>
            <span className="saved-count">{savedPlaceIds.length}</span>
          </button>

          <button
            className="nav-item"
            type="button"
            onClick={openAddPlace}
          >
            ＋ <span>Contribute</span>
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="location-label">YOUR LOCATION</div>
          <div className="location">📍 Bali, Indonesia</div>
        </div>
      </aside>

      <section className="content">
        <header className="topbar">
          <div>
            <p className="eyebrow">
              {savedMode ? 'YOUR PERSONAL COLLECTION' : 'DISCOVER YOUR SURROUNDINGS'}
            </p>
            <h1>{savedMode ? 'Saved Places' : 'Explore Bali'}</h1>
          </div>

          <div className="topbar-actions">
            <select
              className="theme-select"
              value={theme}
              onChange={(event) =>
                setTheme(
                  event.target.value as 'light' | 'dark' | 'system'
                )
              }
              aria-label="Select application theme"
            >
              <option value="light">☀️ Light</option>
              <option value="dark">🌙 Dark</option>
              <option value="system">⚙️ System</option>
            </select>

            <div className="avatar">N</div>
          </div>
        </header>

        <section className="search-section">
          <div className="search-box">
            <span>⌕</span>

            <input
              placeholder="Search places, restaurants, attractions..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />

            <button
              onClick={() => setSearchQuery(searchQuery.trim())}
            >
              Search
            </button>
          </div>

          <div className="categories">
            {categories.map((category) => (
              <button
                className={`category ${
                  activeCategory === category ? 'selected' : ''
                }`}
                key={category}
                onClick={() => setActiveCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>
        </section>

        <section className="map-section">
          <div className="section-heading">
            <div>
              <h2>{savedMode ? 'Your saved locations' : 'Discover nearby'}</h2>
              <p>
                {savedMode
                  ? 'Places you have saved for later.'
                  : 'Find interesting places around Bali.'}
              </p>
            </div>

            <span className="map-status">● Live Map</span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              flexWrap: 'wrap',
              margin: '12px 0',
            }}
          >
            {!savedMode && (
              <>
                <label>
                  Search radius:{' '}
                  <select
                    value={radius}
                    onChange={(event) => setRadius(event.target.value)}
                    disabled={nearbyLoading}
                  >
                    <option value="1000">1 km</option>
                    <option value="3000">3 km</option>
                    <option value="5000">5 km</option>
                    <option value="10000">10 km</option>
                    <option value="25000">25 km</option>
                    <option value="50000">50 km</option>
                  </select>
                </label>

                <button
                  type="button"
                  onClick={handleFindNearby}
                  disabled={nearbyLoading}
                >
                  {nearbyLoading ? 'Finding...' : 'Find nearby places'}
                </button>
              </>
            )}

            {(nearbyMode || savedMode) && (
              <button type="button" onClick={showExplore}>
                Show all places
              </button>
            )}
          </div>

          {nearbyError && (
            <p role="alert" style={{ color: '#d14343' }}>
              {nearbyError}
            </p>
          )}

          {loading ? (
            <p>Loading places...</p>
          ) : error ? (
            <p>{error}</p>
          ) : (
            <p>
              {sortedPlaces.length} places found
              {nearbyMode ? ' within your selected radius' : ''}
              {savedMode ? ' in your saved collection' : ''}
            </p>
          )}

          {savedMode && !loading && sortedPlaces.length === 0 && (
            <p>
              You haven't saved any places yet. Explore the map and save
              places you want to visit.
            </p>
          )}

          {nearbyMode && !nearbyLoading && (
            <div style={{ marginBottom: '12px' }}>
              <strong>Nearby results</strong>

              {nearbyResults.length === 0 ? (
                <p>No places found within this radius.</p>
              ) : (
                <ul style={{ paddingLeft: '20px' }}>
                  {nearbyResults
                    .filter((item) =>
                      sortedPlaces.some((place) => place.id === item.id)
                    )
                    .map((item) => (
                      <li key={item.id}>
                        {item.name} — {getDistanceLabel(item.distance_meters)}
                      </li>
                    ))}
                </ul>
              )}
            </div>
          )}

          {submitSuccess && <p>{submitSuccess}</p>}

          <div className="map-container">
            <button
              className={`layers-button ${showLayers ? 'active' : ''}`}
              onClick={() => setShowLayers(!showLayers)}
            >
              <span>▧</span>
              Layers
            </button>

            {showLayers && (
              <div className="layers-panel">
                <div className="layers-header">
                  <div>
                    <h3>Map layers</h3>
                    <p>Choose your map style</p>
                  </div>

                  <button
                    className="layers-close"
                    onClick={() => setShowLayers(false)}
                    aria-label="Close map layers"
                  >
                    ×
                  </button>
                </div>

                <div className="layers-options">
                  {Object.entries(mapStyles).map(([key, style]) => (
                    <button
                      key={key}
                      className={`layer-option ${
                        mapStyle === key ? 'selected' : ''
                      }`}
                      onClick={() => {
                        setMapStyle(key as keyof typeof mapStyles)
                        setShowLayers(false)
                      }}
                    >
                      <div className={`layer-preview ${key}`}>
                        {mapStyle === key && (
                          <span className="layer-check">✓</span>
                        )}
                      </div>

                      <span className="layer-name">{style.name}</span>

                      <span className="layer-description">
                        {style.description}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <MapContainer
              center={[-8.4095, 115.1889]}
              zoom={9}
              scrollWheelZoom={true}
              className="leaflet-map"
            >
              <TileLayer
                key={mapStyle}
                attribution={mapStyles[mapStyle].attribution}
                url={mapStyles[mapStyle].url}
              />

              {mapStyle === 'satellite' && (
                <TileLayer
                  key="satellite-labels"
                  attribution="Labels &copy; Esri"
                  url="https://server.arcgisonline.com/arcgis/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
                />
              )}

              {sortedPlaces.map((place) => {
                const nearbyPlace = nearbyResults.find(
                  (item) => item.id === place.id
                )

                const saved = isPlaceSaved(place.id)

                return (
                  <Marker
                    key={place.id}
                    position={[place.latitude, place.longitude]}
                  >
                    <Popup closeOnClick={false}>
                      <div
                        className="place-popup"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <strong>{place.name}</strong>
                        <br />

                        <span>{getCategoryLabel(place.category)}</span>

                        {place.address && (
                          <>
                            <br />
                            {place.address}
                          </>
                        )}

                        {nearbyPlace && (
                          <>
                            <br />
                            <strong>
                              {getDistanceLabel(nearbyPlace.distance_meters)}
                            </strong>
                          </>
                        )}

                        <div
                          style={{
                            display: 'flex',
                            gap: '8px',
                            marginTop: '12px',
                            flexWrap: 'wrap',
                          }}
                        >
                          <button
                            type="button"
                            onClick={(event) => {
                              event.preventDefault()
                              event.stopPropagation()
                              openPlaceDetails(place)
                            }}
                          >
                            View details
                          </button>

                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation()
                              toggleSavedPlace(place.id)
                            }}
                          >
                            {saved ? '♥ Saved' : '♡ Save'}
                          </button>

                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation()
                              openEditPlace(place)
                            }}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation()
                              handleDeletePlace(place)
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                )
              })}
            </MapContainer>
          </div>

          <PlaceDiscoveryList
            places={sortedPlaces}
            savedPlaceIds={savedPlaceIds}
            distances={placeDistances}
            onSelect={openPlaceDetails}
            onToggleSaved={toggleSavedPlace}
          />

          {selectedPlace && (
            <section className="place-details-panel">
              <div className="details-header">
                <div>
                  <p className="eyebrow">PLACE INFORMATION</p>
                  <h2>{selectedPlace.name}</h2>
                </div>

                <button
                  type="button"
                  className="details-close"
                  onClick={() => setSelectedPlace(null)}
                  aria-label="Close place details"
                >
                  ×
                </button>
              </div>

              <div className="details-category">
                {getCategoryLabel(selectedPlace.category)}
              </div>

              <div className="details-content">
                <div className="details-item">
                  <span>DESCRIPTION</span>
                  <p>
                    {selectedPlace.description ||
                      'No description available for this place.'}
                  </p>
                </div>

                <div className="details-item">
                  <span>ADDRESS</span>
                  <p>
                    {selectedPlace.address || 'Address not available'}
                  </p>
                </div>

                <div className="details-item">
                  <span>COORDINATES</span>
                  <p>
                    {selectedPlace.latitude}, {selectedPlace.longitude}
                  </p>
                </div>

                {selectedNearbyPlace && (
                  <div className="details-item">
                    <span>DISTANCE FROM YOU</span>
                    <p>
                      {getDistanceLabel(
                        selectedNearbyPlace.distance_meters
                      )}
                    </p>
                  </div>
                )}
              </div>

              <div className="details-actions">
                <button
                  type="button"
                  onClick={() => toggleSavedPlace(selectedPlace.id)}
                >
                  {isPlaceSaved(selectedPlace.id)
                    ? '♥ Remove from saved'
                    : '♡ Save place'}
                </button>

                <button
                  type="button"
                  onClick={() => openEditPlace(selectedPlace)}
                >
                  Edit place
                </button>

                <button
                  type="button"
                  className="details-delete"
                  onClick={() => handleDeletePlace(selectedPlace)}
                >
                  Delete place
                </button>
              </div>
            </section>
          )}
        </section>

        {showAddPlace && (
          <div
            className="place-form-overlay"
            onClick={() => {
              if (!submitting) {
                setShowAddPlace(false)
                setEditingPlace(null)
              }
            }}
          >
            <section
              className="place-form-panel"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="place-form-header">
                <div>
                  <p className="eyebrow">COMMUNITY CONTRIBUTION</p>

                  <h2>
                    {editingPlace ? 'Edit place' : 'Add a place'}
                  </h2>

                  <p>
                    {editingPlace
                      ? 'Update information about this location.'
                      : 'Share an interesting location in Bali.'}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setShowAddPlace(false)
                    setEditingPlace(null)
                  }}
                  aria-label="Close form"
                >
                  ×
                </button>
              </div>

              <form
                onSubmit={
                  editingPlace ? handleEditPlace : handleAddPlace
                }
              >
                <label>
                  Place name
                  <input
                    required
                    value={formData.name}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        name: event.target.value,
                      })
                    }
                    placeholder="e.g. Jimbaran Beach"
                  />
                </label>

                <label>
                  Category
                  <select
                    value={formData.category}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        category: event.target.value,
                      })
                    }
                  >
                    <option value="cafe">Cafe</option>
                    <option value="restaurant">Restaurant</option>
                    <option value="nature">Nature</option>
                    <option value="beach">Beach</option>
                    <option value="attraction">Attraction</option>
                    <option value="facility">Facility</option>
                  </select>
                </label>

                <label>
                  Address
                  <input
                    value={formData.address}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        address: event.target.value,
                      })
                    }
                    placeholder="Location or address"
                  />
                </label>

                <label>
                  Description
                  <textarea
                    value={formData.description}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        description: event.target.value,
                      })
                    }
                    placeholder="Tell us about this place..."
                    rows={3}
                  />
                </label>

                <div className="coordinate-fields">
                  <label>
                    Latitude
                    <input
                      required
                      type="number"
                      step="any"
                      min="-90"
                      max="90"
                      value={formData.latitude}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          latitude: event.target.value,
                        })
                      }
                      placeholder="-8.7909"
                    />
                  </label>

                  <label>
                    Longitude
                    <input
                      required
                      type="number"
                      step="any"
                      min="-180"
                      max="180"
                      value={formData.longitude}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          longitude: event.target.value,
                        })
                      }
                      placeholder="115.1602"
                    />
                  </label>
                </div>

                {submitError && (
                  <p className="form-error">{submitError}</p>
                )}

                <button type="submit" disabled={submitting}>
                  {submitting
                    ? 'Saving...'
                    : editingPlace
                      ? 'Save changes'
                      : 'Add place'}
                </button>
              </form>
            </section>
          </div>
        )}
      </section>
    </main>
  )
}

export default App
