from pydantic import BaseModel, ConfigDict


class PlaceCreate(BaseModel):
    name: str
    description: str | None = None
    category: str
    address: str | None = None
    latitude: float
    longitude: float


class PlaceResponse(BaseModel):
    id: int
    name: str
    description: str | None
    category: str
    address: str | None
    latitude: float
    longitude: float

    model_config = ConfigDict(from_attributes=True)


class PlaceUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    category: str | None = None
    address: str | None = None
    latitude: float | None = None
    longitude: float | None = None