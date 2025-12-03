import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from app.core.config import settings
from app.core.security import verify_password, get_password_hash
import sys

async def debug_auth():
    print(f"Connecting to MongoDB at {settings.MONGODB_URL}...")
    client = AsyncIOMotorClient(settings.MONGODB_URL)
    db = client[settings.DATABASE_NAME]
    
    email = "admin@example.com"
    password = "admin123"
    
    print(f"Fetching user: {email}...")
    user = await db.users.find_one({"email": email})
    
    if not user:
        print("❌ User not found!")
        return
    
    print(f"User found: {user['_id']}")
    stored_hash = user.get("password_hash")
    print(f"Stored hash: {stored_hash}")
    
    if not stored_hash:
        print("❌ No password hash found for user!")
        return
        
    print(f"Verifying password '{password}' against stored hash...")
    try:
        is_valid = verify_password(password, stored_hash)
        if is_valid:
            print("✅ Password verification SUCCESSFUL!")
        else:
            print("❌ Password verification FAILED!")
            
            # Debug: Generate new hash and compare
            new_hash = get_password_hash(password)
            print(f"New hash for '{password}': {new_hash}")
            print("If verification failed, the stored hash might be from a different hashing algorithm or salt.")
            
    except Exception as e:
        print(f"❌ Error during verification: {e}")

if __name__ == "__main__":
    # Fix for Windows asyncio loop
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(debug_auth())
