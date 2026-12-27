from sqlalchemy import Column, Integer, String, Text, DateTime
from sqlalchemy.sql import func
from geoalchemy2 import Geography

from database import Base


class Place(Base):
    __tablename__ = "places"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    description = Column(Text, nullable=True)
    category = Column(String(50), nullable=False)
    address = Column(String(255), nullable=True)

    location = Column(
        Geography(geometry_type="POINT", srid=4326),
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )