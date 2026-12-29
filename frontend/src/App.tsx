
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
  createPlace,
  type Place,
} from './services/places'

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

  const [showAddPlace, setShowAddPlace] = useState(false)
  const [formData, setFormData] = useState(initialForm)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [submitSuccess, setSubmitSuccess] = useState('')

  // Theme preference
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>(() => {
    const saved = localStorage.getItem('citypulse-theme')
    return saved === 'light' || saved === 'dark' ? saved : 'system'
  })

  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia('(prefers-color-scheme: dark)').matches
  )

  // Fetch places from backend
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

  // Detect system theme changes
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')

    const updateTheme = (event: MediaQueryListEvent) => {
      setSystemDark(event.matches)
    }

    media.addEventListener('change', updateTheme)

    return () => media.removeEventListener('change', updateTheme)
  }, [])

  // Save theme preference
  useEffect(() => {
    localStorage.setItem('citypulse-theme', theme)
  }, [theme])

  const activeTheme =
    theme === 'system'
      ? systemDark
        ? 'dark'
        : 'light'
      : theme

  // Filter places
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

    return matchesSearch && matchesCategory
  })

  // Add place
  async function handleAddPlace(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setSubmitError('')
    setSubmitSuccess('')

    const latitude = Number(formData.latitude)
    const longitude = Number(formData.longitude)

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      setSubmitError('Please enter valid latitude and longitude.')
      setSubmitting(false)
      return
    }

    try {
      const newPlace = await createPlace({
        ...formData,
        latitude,
        longitude,
      })

      setPlaces((current) => [...current, newPlace])
      setFormData(initialForm)
      setShowAddPlace(false)
      setSearchQuery('')
      setActiveCategory('All Places')
      setSubmitSuccess('Place added successfully.')
    } catch (err) {
      console.error('Failed to add place:', err)
      setSubmitError('Failed to add place. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="app" data-theme={activeTheme}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">C</div>
          <span>CityPulse</span>
        </div>

        <p className="menu-label">MENU</p>

        <nav>
          <a className="nav-item active" href="#">
            ⌖ <span>Explore</span>
          </a>
          <button
            className="nav-item"
            type="button"
            onClick={() => {
              setShowAddPlace(false)
              setActiveCategory('All Places')
              setSearchQuery('')
            }}
          >
            ♡ <span>Saved Places</span>
          </button>
          <button
            className="nav-item"
            type="button"
            onClick={() => setShowAddPlace(true)}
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
            <p className="eyebrow">DISCOVER YOUR SURROUNDINGS</p>
            <h1>Explore Bali</h1>
          </div>

          <div className="topbar-actions">
            <select
              className="theme-select"
              value={theme}
              onChange={(event) =>
                setTheme(event.target.value as 'light' | 'dark' | 'system')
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
            <button onClick={() => setSearchQuery(searchQuery.trim())}>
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
              <h2>Discover nearby</h2>
              <p>Find interesting places around Bali.</p>
            </div>
            <span className="map-status">● Live Map</span>
          </div>

          <p>
            {loading
              ? 'Loading places...'
              : error
                ? error
                : `${filteredPlaces.length} places found`}
          </p>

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

              {filteredPlaces.map((place) => (
                <Marker
                  key={place.id}
                  position={[place.latitude, place.longitude]}
                >
                  <Popup>
                    <strong>{place.name}</strong>
                    <br />
                    {place.category}
                    <br />
                    {place.address}
                    {place.description && (
                      <>
                        <br />
                        {place.description}
                      </>
                    )}
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        </section>

        {showAddPlace && (
          <div
            className="place-form-overlay"
            onClick={() => setShowAddPlace(false)}
          >
            <section
              className="place-form-panel"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="place-form-header">
                <div>
                  <p className="eyebrow">COMMUNITY CONTRIBUTION</p>
                  <h2>Add a place</h2>
                  <p>Share an interesting location in Bali.</p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAddPlace(false)}
                  aria-label="Close form"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleAddPlace}>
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

                {submitError && <p className="form-error">{submitError}</p>}

                <button type="submit" disabled={submitting}>
                  {submitting ? 'Saving...' : 'Add place'}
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
