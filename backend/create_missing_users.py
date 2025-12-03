import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from app.core.config import settings
from app.core.security import get_password_hash
from bson import ObjectId

async def create_missing_user_accounts():
    client = AsyncIOMotorClient(settings.MONGODB_URL)
    db = client[settings.DATABASE_NAME]
    
    print("🔍 Finding employees without user accounts...")
    print("-" * 60)
    
    # Get all employees
    employees = await db.employees.find().to_list(length=1000)
    
    created_count = 0
    skipped_count = 0
    
    for employee in employees:
        email = employee.get('email')
        name = employee.get('name')
        
        if not email:
            print(f"⚠️  Skipping employee {employee.get('_id')} - no email")
            continue
        
        # Check if user account exists
        existing_user = await db.users.find_one({"email": email})
        
        if existing_user:
            print(f"✓ User account exists for: {email}")
            skipped_count += 1
            
            # Update employee with user_id if missing
            if not employee.get('user_id'):
                await db.employees.update_one(
                    {"_id": employee['_id']},
                    {"$set": {"user_id": existing_user['_id']}}
                )
                print(f"  → Linked employee to user account")
        else:
            # Create user account
            default_password = "Welcome@123"
            user_data = {
                "_id": str(ObjectId()),
                "email": email,
                "password_hash": get_password_hash(default_password),
                "full_name": name,
                "role": "employee",
                "is_active": True,
                "created_at": employee.get('created_at')
            }
            await db.users.insert_one(user_data)
            
            # Update employee with user_id
            await db.employees.update_one(
                {"_id": employee['_id']},
                {"$set": {"user_id": user_data['_id']}}
            )
            
            print(f"✅ Created user account for: {email}")
            print(f"   Password: {default_password}")
            created_count += 1
    
    print("-" * 60)
    print(f"\n📊 Summary:")
    print(f"   Created: {created_count} new user accounts")
    print(f"   Skipped: {skipped_count} (already had accounts)")
    
    if created_count > 0:
        print(f"\n🔑 All new users can login with password: Welcome@123")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(create_missing_user_accounts())
