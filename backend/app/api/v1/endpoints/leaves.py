from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException
from app.core.dependencies import get_current_active_user, allow_hr
from app.schemas.leave import Leave, LeaveCreate, LeaveStatus
from app.schemas.user import User
from app.db.mongodb import db
from bson import ObjectId
from datetime import datetime

router = APIRouter()

@router.post("/", response_model=Leave)
async def apply_leave(
    leave_in: LeaveCreate,
    current_user: User = Depends(get_current_active_user),
) -> Any:
    """Apply for leave (employee can apply for themselves)"""
    # Get employee record for current user
    employee = await db.db.employees.find_one({"user_id": current_user.id})
    
    if not employee:
        raise HTTPException(status_code=404, detail="Employee record not found")
    
    leave_data = leave_in.dict()
    leave_data["_id"] = str(ObjectId())
    leave_data["employee_id"] = employee["_id"]
    leave_data["status"] = LeaveStatus.PENDING.value
    leave_data["applied_at"] = datetime.utcnow()
    leave_data["decided_by"] = None
    leave_data["decided_at"] = None
    
    await db.db.leaves.insert_one(leave_data)
    return leave_data

@router.get("/", response_model=dict)
async def read_leaves(
    status: Optional[LeaveStatus] = None,
    employee_id: Optional[str] = None,
    page: int = 1,
    limit: int = 20,
    current_user: User = Depends(get_current_active_user),
) -> Any:
    """Get leave records with optional filters"""
    skip = (page - 1) * limit
    query = {}
    
    # If not admin/hr, only show own leaves
    if current_user.role.value == "employee":
        employee = await db.db.employees.find_one({"user_id": current_user.id})
        if employee:
            query["employee_id"] = employee["_id"]
    else:
        # Admin/HR can filter by employee_id
        if employee_id:
            query["employee_id"] = employee_id
    
    if status:
        query["status"] = status.value
    
    total_count = await db.db.leaves.count_documents(query)
    cursor = db.db.leaves.find(query).skip(skip).limit(limit).sort("applied_at", -1)
    leaves = await cursor.to_list(length=limit)
    
    return {"data": leaves, "total": total_count, "page": page, "limit": limit}

@router.patch("/{id}/approve", response_model=Leave, dependencies=[Depends(allow_hr)])
async def approve_leave(
    id: str,
    current_user: User = Depends(get_current_active_user),
) -> Any:
    """Approve a leave request (HR/Admin only)"""
    leave = await db.db.leaves.find_one({"_id": id})
    
    if not leave:
        raise HTTPException(status_code=404, detail="Leave request not found")
    
    if leave["status"] != LeaveStatus.PENDING.value:
        raise HTTPException(status_code=400, detail="Leave request already processed")
    
    await db.db.leaves.update_one(
        {"_id": id},
        {
            "$set": {
                "status": LeaveStatus.APPROVED.value,
                "decided_by": current_user.id,
                "decided_at": datetime.utcnow()
            }
        }
    )
    
    return await db.db.leaves.find_one({"_id": id})

@router.patch("/{id}/reject", response_model=Leave, dependencies=[Depends(allow_hr)])
async def reject_leave(
    id: str,
    current_user: User = Depends(get_current_active_user),
) -> Any:
    """Reject a leave request (HR/Admin only)"""
    leave = await db.db.leaves.find_one({"_id": id})
    
    if not leave:
        raise HTTPException(status_code=404, detail="Leave request not found")
    
    if leave["status"] != LeaveStatus.PENDING.value:
        raise HTTPException(status_code=400, detail="Leave request already processed")
    
    await db.db.leaves.update_one(
        {"_id": id},
        {
            "$set": {
                "status": LeaveStatus.REJECTED.value,
                "decided_by": current_user.id,
                "decided_at": datetime.utcnow()
            }
        }
    )
    
    return await db.db.leaves.find_one({"_id": id})
