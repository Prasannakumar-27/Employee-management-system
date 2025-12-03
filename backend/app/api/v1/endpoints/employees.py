from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from app.core.dependencies import get_current_active_user, allow_admin, allow_hr
from app.schemas.employee import Employee, EmployeeCreate, EmployeeUpdate, EmployeeStatus
from app.schemas.user import User
from app.db.mongodb import db
from bson import ObjectId
from datetime import datetime

router = APIRouter()

@router.get("/", response_model=dict)
async def read_employees(
    page: int = 1,
    limit: int = 20,
    q: Optional[str] = None,
    department_id: Optional[str] = None,
    role_id: Optional[str] = None,
    status: Optional[EmployeeStatus] = None,
    current_user: User = Depends(get_current_active_user),
) -> Any:
    skip = (page - 1) * limit
    query = {}
    if q:
        query["$or"] = [
            {"name": {"$regex": q, "$options": "i"}},
            {"email": {"$regex": q, "$options": "i"}},
            {"employee_id": {"$regex": q, "$options": "i"}},
        ]
    if department_id:
        query["department_id"] = department_id
    if role_id:
        query["role_id"] = role_id
    if status:
        query["status"] = status.value

    total_count = await db.db.employees.count_documents(query)
    cursor = db.db.employees.find(query).skip(skip).limit(limit)
    employees = await cursor.to_list(length=limit)
    
    return {"data": employees, "total": total_count, "page": page, "limit": limit}

@router.get("/{id}", response_model=Employee)
async def read_employee(
    id: str,
    current_user: User = Depends(get_current_active_user),
) -> Any:
    employee = await db.db.employees.find_one({"_id": id})
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee

@router.post("/", response_model=Employee, dependencies=[Depends(allow_hr)])
async def create_employee(
    employee_in: EmployeeCreate,
) -> Any:
    from app.core.security import get_password_hash
    
    try:
        existing_employee = await db.db.employees.find_one(
            {"$or": [{"email": employee_in.email}, {"employee_id": employee_in.employee_id}]}
        )
        if existing_employee:
            raise HTTPException(status_code=409, detail="Employee with this email or ID already exists")

        # Check if user already exists
        existing_user = await db.db.users.find_one({"email": employee_in.email})
        
        user_id = None
        if not existing_user:
            # Create user account with default password
            default_password = "Welcome@123"
            user_data = {
                "_id": str(ObjectId()),
                "email": employee_in.email,
                "password_hash": get_password_hash(default_password),
                "full_name": employee_in.name,
                "role": "employee",
                "is_active": True,
                "created_at": datetime.utcnow()
            }
            await db.db.users.insert_one(user_data)
            user_id = user_data["_id"]
            print(f"✅ Created user account for: {employee_in.email}")
        else:
            user_id = existing_user["_id"]

        employee_data = employee_in.dict()
        employee_data["_id"] = str(ObjectId())
        employee_data["user_id"] = user_id
        employee_data["created_at"] = datetime.utcnow()
        employee_data["updated_at"] = datetime.utcnow()
        
        # Convert date objects to datetime for MongoDB compatibility
        if employee_data.get("dob") and not isinstance(employee_data["dob"], datetime):
            employee_data["dob"] = datetime.combine(employee_data["dob"], datetime.min.time())
        if employee_data.get("join_date") and not isinstance(employee_data["join_date"], datetime):
            employee_data["join_date"] = datetime.combine(employee_data["join_date"], datetime.min.time())
        
        await db.db.employees.insert_one(employee_data)
        print(f"✅ Created employee: {employee_in.name} ({employee_in.email})")
        return employee_data
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error creating employee: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to create employee: {str(e)}")

@router.put("/{id}", response_model=Employee, dependencies=[Depends(allow_hr)])
async def update_employee(
    id: str,
    employee_in: EmployeeUpdate,
) -> Any:
    employee = await db.db.employees.find_one({"_id": id})
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    update_data = employee_in.dict(exclude_unset=True)
    if update_data:
        update_data["updated_at"] = datetime.utcnow()
        await db.db.employees.update_one({"_id": id}, {"$set": update_data})
        
    return await db.db.employees.find_one({"_id": id})

@router.delete("/{id}", dependencies=[Depends(allow_admin)])
async def delete_employee(
    id: str,
) -> Any:
    result = await db.db.employees.delete_one({"_id": id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Employee not found")
    return {"message": "Employee deleted successfully"}
