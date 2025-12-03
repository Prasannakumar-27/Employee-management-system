import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from app.core.config import settings
from app.core.security import verify_password

async def debug_login():
    client = AsyncIOMotorClient(settings.MONGODB_URL)
    db = client[settings.DATABASE_NAME]
    
    email = "employee@example.com"
    password = "Welcome@123"
    
    print(f"Checking login for: {email}")
    print(f"Password: {password}")
    print("-" * 50)
    
    user = await db.users.find_one({"email": email})
    
    if not user:
        print("❌ User not found!")
        return
    
    print(f"✅ User found: {user['_id']}")
    print(f"Email: {user['email']}")
    print(f"Role: {user['role']}")
    print(f"Password hash: {user.get('password_hash', 'NO HASH')}")
    print("-" * 50)
    
    if 'password_hash' in user:
        is_valid = verify_password(password, user['password_hash'])
        if is_valid:
            print("✅ Password verification SUCCESSFUL!")
        else:
            print("❌ Password verification FAILED!")
            print("\nTrying with other common passwords:")
            for test_pwd in ["emp123", "admin123", "Welcome@123"]:
                if verify_password(test_pwd, user['password_hash']):
                    print(f"  ✅ Password '{test_pwd}' works!")
    else:
        print("❌ No password hash found!")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(debug_login())
