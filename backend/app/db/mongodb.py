from motor.motor_asyncio import AsyncIOMotorClient
from app.core.config import settings
import logging

class Database:
    client: AsyncIOMotorClient = None
    db = None

db = Database()

async def connect_to_mongo():
    db.client = AsyncIOMotorClient(settings.MONGODB_URL)
    db.db = db.client[settings.DATABASE_NAME]
    logging.info("Connected to MongoDB")
    await create_indexes()

async def close_mongo_connection():
    db.client.close()
    logging.info("Closed MongoDB connection")

async def create_indexes():
    # Users
    await db.db.users.create_index("email", unique=True)
    
    # Employees
    await db.db.employees.create_index("employee_id", unique=True)
    await db.db.employees.create_index("department_id")
    
    # Attendance
    await db.db.attendance.create_index([("employee_id", 1), ("date", 1)])
    
    logging.info("Indexes created")
