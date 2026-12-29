from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import cast, func
from geoalchemy2 import Geography, Geometry
from geoalchemy2.elements import WKTElement

from database import get_db
from models.place import Place
from schemas.place import PlaceCreate, PlaceResponse, PlaceUpdate

router = APIRouter(
    prefix="/places",
    tags=["Places"]
)


@router.post("/", response_model=PlaceResponse)
def create_place(place_data: PlaceCreate, db: Session = Depends(get_db)):
    location = WKTElement(
        f"POINT({place_data.longitude} {place_data.latitude})",
        srid=4326
    )

    new_place = Place(
        name=place_data.name,
        description=place_data.description,
        category=place_data.category,
        address=place_data.address,
        location=location
    )

    db.add(new_place)
    db.commit()
    db.refresh(new_place)

    return {
        "id": new_place.id,
        "name": new_place.name,
        "description": new_place.description,
        "category": new_place.category,
        "address": new_place.address,
        "latitude": place_data.latitude,
        "longitude": place_data.longitude
    }


@router.get("/")
def get_places(db: Session = Depends(get_db)):
    latitude = func.ST_Y(
        cast(Place.location, Geometry(srid=4326))
    ).label("latitude")

    longitude = func.ST_X(
        cast(Place.location, Geometry(srid=4326))
    ).label("longitude")

    places = db.query(Place, latitude, longitude).all()

    return [
        {
            "id": place.id,
            "name": place.name,
            "description": place.description,
            "category": place.category,
            "address": place.address,
            "latitude": lat,
            "longitude": lon
        }
        for place, lat, lon in places
    ]


@router.get("/nearby")
def get_nearby_places(
    latitude: float = Query(..., ge=-90, le=90),
    longitude: float = Query(..., ge=-180, le=180),
    radius: float = Query(5000, gt=0, le=50000),
    db: Session = Depends(get_db)
):
    user_location = cast(
        WKTElement(
            f"POINT({longitude} {latitude})",
            srid=4326
        ),
        Geography(srid=4326)
    )

    distance = func.ST_Distance(
        Place.location,
        user_location
    ).label("distance_meters")

    results = (
        db.query(Place, distance)
        .filter(
            func.ST_DWithin(
                Place.location,
                user_location,
                radius
            )
        )
        .order_by(distance)
        .all()
    )

    return [
        {
            "id": place.id,
            "name": place.name,
            "category": place.category,
            "address": place.address,
            "distance_meters": round(distance_value, 2)
        }
        for place, distance_value in results
    ]


@router.get("/{place_id}")
def get_place(place_id: int, db: Session = Depends(get_db)):
    latitude = func.ST_Y(
        cast(Place.location, Geometry(srid=4326))
    ).label("latitude")

    longitude = func.ST_X(
        cast(Place.location, Geometry(srid=4326))
    ).label("longitude")

    result = (
        db.query(Place, latitude, longitude)
        .filter(Place.id == place_id)
        .first()
    )

    if not result:
        raise HTTPException(status_code=404, detail="Place not found")

    place, lat, lon = result

    return {
        "id": place.id,
        "name": place.name,
        "description": place.description,
        "category": place.category,
        "address": place.address,
        "latitude": lat,
        "longitude": lon
    }

@router.put("/{place_id}")
def update_place(
    place_id: int,
    place_data: PlaceUpdate,
    db: Session = Depends(get_db)
):
    place = db.query(Place).filter(Place.id == place_id).first()

    if not place:
        raise HTTPException(status_code=404, detail="Place not found")

    update_data = place_data.model_dump(exclude_unset=True)

    latitude = update_data.pop("latitude", None)
    longitude = update_data.pop("longitude", None)

    if (latitude is None) != (longitude is None):
        raise HTTPException(
            status_code=400,
            detail="Latitude and longitude must be updated together"
        )

    for key, value in update_data.items():
        setattr(place, key, value)

    if latitude is not None and longitude is not None:
        place.location = WKTElement(
            f"POINT({longitude} {latitude})",
            srid=4326
        )

    db.commit()
    db.refresh(place)

    return {"message": "Place updated successfully"}


@router.delete("/{place_id}")
def delete_place(place_id: int, db: Session = Depends(get_db)):
    place = db.query(Place).filter(Place.id == place_id).first()

    if not place:
        raise HTTPException(status_code=404, detail="Place not found")

    db.delete(place)
    db.commit()

    return {"message": "Place deleted successfully"}