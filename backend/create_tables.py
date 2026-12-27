from database import Base, engine
from models.user import User
from models.place import Place

Base.metadata.create_all(bind=engine)

print("Database tables created successfully!")