
export interface Place {
  id: number
  name: string
  description: string | null
  category: string
  address: string | null
  latitude: number
  longitude: number
}

export interface PlaceCreate {
  name: string
  description: string
  category: string
  address: string
  latitude: number
  longitude: number
}

const API_URL = 'http://127.0.0.1:8000'

export async function getPlaces(): Promise<Place[]> {
  const response = await fetch(`${API_URL}/places/`)

  if (!response.ok) {
    throw new Error('Failed to fetch places')
  }

  return response.json()
}

export async function createPlace(place: PlaceCreate): Promise<Place> {
  const response = await fetch(`${API_URL}/places/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(place),
  })

  if (!response.ok) {
    throw new Error('Failed to create place')
  }

  return response.json()
}
