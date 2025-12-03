import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from app.core.config import settings
from bson import ObjectId
from datetime import datetime

async def create_sample_department():
    client = AsyncIOMotorClient(settings.MONGODB_URL)
    db = client[settings.DATABASE_NAME]
    
    # Check if Engineering department exists
    existing = await db.departments.find_one({"code": "ENG"})
    
    if not existing:
        dept = {
            "_id": str(ObjectId()),
            "name": "Engineering",
            "code": "ENG",
            "manager_user_id": None,
            "created_at": datetime.utcnow()
        }
        await db.departments.insert_one(dept)
        print("✅ Created Engineering department")
    else:
        print("✓ Engineering department already exists")
    
    # List all departments
    print("\n📋 All Departments:")
    departments = await db.departments.find().to_list(length=100)
    for dept in departments:
        print(f"  - {dept['name']} ({dept['code']}) - ID: {dept['_id']}")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(create_sample_department())
