import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from app.core.config import settings
from app.core.security import get_password_hash

async def update_employee_password():
    client = AsyncIOMotorClient(settings.MONGODB_URL)
    db = client[settings.DATABASE_NAME]
    
    email = "employee@example.com"
    new_password = "Welcome@123"
    
    print(f"Updating password for {email}...")
    
    result = await db.users.update_one(
        {"email": email},
        {"$set": {"password_hash": get_password_hash(new_password)}}
    )
    
    if result.modified_count > 0:
        print(f"✅ Password updated successfully!")
        print(f"\nYou can now login with:")
        print(f"  Email: {email}")
        print(f"  Password: {new_password}")
    else:
        print(f"❌ User not found or password already set")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(update_employee_password())
