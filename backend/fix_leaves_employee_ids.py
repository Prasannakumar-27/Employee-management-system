import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from app.core.config import settings

async def fix():
    client = AsyncIOMotorClient(settings.MONGODB_URL)
    db = client[settings.DATABASE_NAME]

    # Build a map of user_id -> employee._id
    employees = await db.employees.find({}).to_list(length=1000)
    user_to_employee = {e.get('user_id'): e.get('_id') for e in employees if e.get('user_id')}

    # Find leaves where employee_id matches a user _id
    leaves = await db.leaves.find({}).to_list(length=1000)

    updated = 0
    for l in leaves:
        emp_id = l.get('employee_id')
        if emp_id in user_to_employee:
            new_emp_id = user_to_employee[emp_id]
            print(f"Updating leave {l.get('_id')}: {emp_id} -> {new_emp_id}")
            await db.leaves.update_one({'_id': l.get('_id')}, {'$set': {'employee_id': new_emp_id}})
            updated += 1

    print(f"Done. Updated {updated} leaves.")

if __name__ == '__main__':
    asyncio.run(fix())
