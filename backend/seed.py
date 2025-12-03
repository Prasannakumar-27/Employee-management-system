"""
Seed script to create initial admin user and sample data.
Run this after setting up your MongoDB Atlas connection.
"""
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from app.core.config import settings
from app.core.security import get_password_hash
from bson import ObjectId
from datetime import datetime, date

async def seed_database():
    client = AsyncIOMotorClient(settings.MONGODB_URL)
    db = client[settings.DATABASE_NAME]
    
    print("🌱 Seeding database...")
    
    # Create admin user
    admin_exists = await db.users.find_one({"email": settings.FIRST_SUPERUSER_EMAIL})
    if not admin_exists:
        admin_user = {
            "_id": str(ObjectId()),
            "email": settings.FIRST_SUPERUSER_EMAIL,
            "password_hash": get_password_hash(settings.FIRST_SUPERUSER_PASSWORD),
            "full_name": "System Administrator",
            "role": "admin",
            "is_active": True,
            "created_at": datetime.utcnow()
        }
        await db.users.insert_one(admin_user)
        print(f"✅ Created admin user: {settings.FIRST_SUPERUSER_EMAIL}")
    else:
        new_hash = get_password_hash(settings.FIRST_SUPERUSER_PASSWORD)
        await db.users.update_one(
            {"email": settings.FIRST_SUPERUSER_EMAIL},
            {"$set": {"password_hash": new_hash}}
        )
        print(f"🔄 Updated admin user password: {settings.FIRST_SUPERUSER_EMAIL}")
    
    # Create HR user
    hr_email = "hr@example.com"
    hr_exists = await db.users.find_one({"email": hr_email})
    if not hr_exists:
        hr_user = {
            "_id": str(ObjectId()),
            "email": hr_email,
            "password_hash": get_password_hash("hr123"),
            "full_name": "HR Manager",
            "role": "hr",
            "is_active": True,
            "created_at": datetime.utcnow()
        }
        await db.users.insert_one(hr_user)
        print(f"✅ Created HR user: {hr_email}")
    else:
        new_hash = get_password_hash("hr123")
        await db.users.update_one(
            {"email": hr_email},
            {"$set": {"password_hash": new_hash}}
        )
        print(f"🔄 Updated HR user password: {hr_email}")
    
    # Create employee user
    emp_email = "employee@example.com"
    emp_exists = await db.users.find_one({"email": emp_email})
    emp_user_id = None
    if not emp_exists:
        emp_user = {
            "_id": str(ObjectId()),
            "email": emp_email,
            "password_hash": get_password_hash("emp123"),
            "full_name": "John Employee",
            "role": "employee",
            "is_active": True,
            "created_at": datetime.utcnow()
        }
        await db.users.insert_one(emp_user)
        emp_user_id = emp_user["_id"]
        print(f"✅ Created employee user: {emp_email}")
    else:
        emp_user_id = emp_exists["_id"]
        new_hash = get_password_hash("emp123")
        await db.users.update_one(
            {"email": emp_email},
            {"$set": {"password_hash": new_hash}}
        )
        print(f"🔄 Updated employee user password: {emp_email}")
    
    # Create sample department
    dept_exists = await db.departments.find_one({"code": "ENG"})
    dept_id = None
    if not dept_exists:
        dept = {
            "_id": str(ObjectId()),
            "name": "Engineering",
            "code": "ENG",
            "manager_user_id": None,
            "created_at": datetime.utcnow()
        }
        await db.departments.insert_one(dept)
        dept_id = dept["_id"]
        print("✅ Created Engineering department")
    else:
        dept_id = dept_exists["_id"]
    
    # Create sample role
    role_exists = await db.roles.find_one({"name": "Software Engineer"})
    role_id = None
    if not role_exists:
        role = {
            "_id": str(ObjectId()),
            "name": "Software Engineer",
            "permissions": ["read", "write"],
            "created_at": datetime.utcnow()
        }
        await db.roles.insert_one(role)
        role_id = role["_id"]
        print("✅ Created Software Engineer role")
    else:
        role_id = role_exists["_id"]
    
    # Create sample employee
    emp_record_exists = await db.employees.find_one({"employee_id": "EMP001"})
    if not emp_record_exists and emp_user_id:
        employee = {
            "_id": str(ObjectId()),
            "user_id": emp_user_id,
            "employee_id": "EMP001",
            "name": "John Employee",
            "email": emp_email,
            "phone": "+1234567890",
            "dob": datetime(1990, 1, 1),
            "gender": "Male",
            "address": "123 Main St",
            "department_id": dept_id,
            "role_id": role_id,
            "join_date": datetime(2024, 1, 1),
            "status": "active",
            "salary": 75000.0,
            "avatar_url": None,
            "meta": {},
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        await db.employees.insert_one(employee)
        print("✅ Created sample employee: EMP001")
    
    print("\n🎉 Database seeding completed!")
    print("\n📝 Login credentials:")
    print(f"   Admin: {settings.FIRST_SUPERUSER_EMAIL} / {settings.FIRST_SUPERUSER_PASSWORD}")
    print(f"   HR:    hr@example.com / hr123")
    print(f"   Emp:   employee@example.com / emp123")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(seed_database())
