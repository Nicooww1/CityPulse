import type { Place } from '../services/places'

interface PlaceDiscoveryListProps {
  places: Place[]
  savedPlaceIds: number[]
  distances?: Record<number, number>
  onSelect: (place: Place) => void
  onToggleSaved: (id: number) => void
}

function formatDistance(distance: number) {
  if (distance < 1000) {
    return `${Math.round(distance)} m away`
  }

  return `${(distance / 1000).toFixed(1)} km away`
}

function PlaceDiscoveryList({
  places,
  savedPlaceIds,
  distances = {},
  onSelect,
  onToggleSaved,
}: PlaceDiscoveryListProps) {
  return (
    <section className="discovery-list">
      <div className="discovery-list-header">
        <div>
          <p className="eyebrow">EXPLORE LOCATIONS</p>
          <h2>Places to discover</h2>
        </div>

        <span>{places.length} places</span>
      </div>

      {places.length === 0 ? (
        <p className="discovery-empty">
          No places found. Try changing your search or filters.
        </p>
      ) : (
        <div className="discovery-items">
          {places.map((place) => {
            const saved = savedPlaceIds.includes(place.id)
            const distance = distances[place.id]

            return (
              <article className="discovery-item" key={place.id}>
                <button
                  type="button"
                  className="discovery-item-main"
                  onClick={() => onSelect(place)}
                >
                  <div className="discovery-item-info">
                    <h3>{place.name}</h3>

                    <span className="discovery-category">
                      {place.category.replaceAll('_', ' ')}
                    </span>

                    <p>
                      {place.address || 'Address not available'}
                    </p>
                  </div>

                  {distance !== undefined && (
                    <span className="discovery-distance">
                      {formatDistance(distance)}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  className={`discovery-save ${saved ? 'is-saved' : ''}`}
                  onClick={() => onToggleSaved(place.id)}
                  aria-label={
                    saved ? `Remove ${place.name} from saved places` :
                    `Save ${place.name}`
                  }
                >
                  {saved ? '♥' : '♡'}
                </button>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}

export default PlaceDiscoveryList
