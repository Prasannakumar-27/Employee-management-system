import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from app.core.config import settings

async def list_all_employees():
    client = AsyncIOMotorClient(settings.MONGODB_URL)
    db = client[settings.DATABASE_NAME]
    
    print("📋 All Employees in Database:")
    print("=" * 70)
    
    employees = await db.employees.find().to_list(length=1000)
    
    if not employees:
        print("❌ No employees found in database")
    else:
        for i, emp in enumerate(employees, 1):
            print(f"\n{i}. Employee ID: {emp.get('employee_id', 'N/A')}")
            print(f"   Name: {emp.get('name', 'N/A')}")
            print(f"   Email: {emp.get('email', 'N/A')}")
            print(f"   User ID: {emp.get('user_id', 'NO USER ACCOUNT')}")
            print(f"   Status: {emp.get('status', 'N/A')}")
            print(f"   Created: {emp.get('created_at', 'N/A')}")
    
    print("\n" + "=" * 70)
    print(f"Total employees: {len(employees)}")
    
    # Also check users
    print("\n📋 All Users in Database:")
    print("=" * 70)
    
    users = await db.users.find().to_list(length=1000)
    
    for i, user in enumerate(users, 1):
        print(f"\n{i}. Email: {user.get('email')}")
        print(f"   Name: {user.get('full_name')}")
        print(f"   Role: {user.get('role')}")
        print(f"   Active: {user.get('is_active')}")
    
    print("\n" + "=" * 70)
    print(f"Total users: {len(users)}")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(list_all_employees())
