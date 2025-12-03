from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException
from app.core.dependencies import allow_admin
from app.schemas.department import Department, DepartmentCreate, DepartmentUpdate, Role, RoleCreate, RoleUpdate
from app.db.mongodb import db
from bson import ObjectId
from datetime import datetime

router = APIRouter()

# Departments
@router.get("/departments", response_model=List[Department], dependencies=[Depends(allow_admin)])
async def read_departments() -> Any:
    cursor = db.db.departments.find()
    return await cursor.to_list(length=1000)

@router.post("/departments", response_model=Department, dependencies=[Depends(allow_admin)])
async def create_department(dept_in: DepartmentCreate) -> Any:
    dept_data = dept_in.dict()
    dept_data["_id"] = str(ObjectId())
    dept_data["created_at"] = datetime.utcnow()
    await db.db.departments.insert_one(dept_data)
    return dept_data

@router.put("/departments/{id}", response_model=Department, dependencies=[Depends(allow_admin)])
async def update_department(id: str, dept_in: DepartmentUpdate) -> Any:
    dept = await db.db.departments.find_one({"_id": id})
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")
    
    update_data = dept_in.dict(exclude_unset=True)
    if update_data:
        await db.db.departments.update_one({"_id": id}, {"$set": update_data})
    return await db.db.departments.find_one({"_id": id})

@router.delete("/departments/{id}", dependencies=[Depends(allow_admin)])
async def delete_department(id: str) -> Any:
    result = await db.db.departments.delete_one({"_id": id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Department not found")
    return {"message": "Department deleted"}

# Roles
@router.get("/roles", response_model=List[Role], dependencies=[Depends(allow_admin)])
async def read_roles() -> Any:
    cursor = db.db.roles.find()
    return await cursor.to_list(length=1000)

@router.post("/roles", response_model=Role, dependencies=[Depends(allow_admin)])
async def create_role(role_in: RoleCreate) -> Any:
    role_data = role_in.dict()
    role_data["_id"] = str(ObjectId())
    role_data["created_at"] = datetime.utcnow()
    await db.db.roles.insert_one(role_data)
    return role_data

@router.put("/roles/{id}", response_model=Role, dependencies=[Depends(allow_admin)])
async def update_role(id: str, role_in: RoleUpdate) -> Any:
    role = await db.db.roles.find_one({"_id": id})
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")
    
    update_data = role_in.dict(exclude_unset=True)
    if update_data:
        await db.db.roles.update_one({"_id": id}, {"$set": update_data})
    return await db.db.roles.find_one({"_id": id})

@router.delete("/roles/{id}", dependencies=[Depends(allow_admin)])
async def delete_role(id: str) -> Any:
    result = await db.db.roles.delete_one({"_id": id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Role not found")
    return {"message": "Role deleted"}
