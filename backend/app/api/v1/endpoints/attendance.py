from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException
from app.core.dependencies import get_current_active_user
from app.schemas.attendance import Attendance, AttendanceCreate, AttendanceStatus
from app.schemas.user import User
from app.db.mongodb import db
from bson import ObjectId
from datetime import datetime, date

router = APIRouter()

@router.post("/checkin", response_model=Attendance)
async def check_in(
    current_user: User = Depends(get_current_active_user),
) -> Any:
    """Check in an employee for the current date"""
    # Auto-detect employee from current user
    employee = await db.db.employees.find_one({"user_id": current_user.id})
    if not employee:
        raise HTTPException(status_code=404, detail="Employee record not found for user")
    
    today = date.today()
    
    # Check if already checked in today
    existing = await db.db.attendance.find_one({
        "employee_id": employee["_id"],
        "date": today.isoformat()
    })
    
    if existing:
        raise HTTPException(status_code=409, detail="Already checked in today")
    
    attendance_data = {
        "_id": str(ObjectId()),
        "employee_id": employee["_id"],
        "date": today,
        "check_in_time": datetime.utcnow(),
        "check_out_time": None,
        "duration_minutes": 0,
        "status": AttendanceStatus.PRESENT.value
    }
    
    await db.db.attendance.insert_one(attendance_data)
    return attendance_data

@router.post("/checkout", response_model=Attendance)
async def check_out(
    current_user: User = Depends(get_current_active_user),
) -> Any:
    """Check out an employee for the current date"""
    # Auto-detect employee from current user
    employee = await db.db.employees.find_one({"user_id": current_user.id})
    if not employee:
        raise HTTPException(status_code=404, detail="Employee record not found for user")
    
    today = date.today()
    
    attendance = await db.db.attendance.find_one({
        "employee_id": employee["_id"],
        "date": today.isoformat()
    })
    
    if not attendance:
        raise HTTPException(status_code=404, detail="No check-in record found for today")
    
    if attendance.get("check_out_time"):
        raise HTTPException(status_code=409, detail="Already checked out today")
    
    check_out_time = datetime.utcnow()
    check_in_time = attendance["check_in_time"]
    
    # Calculate duration in minutes
    duration = (check_out_time - check_in_time).total_seconds() / 60
    
    await db.db.attendance.update_one(
        {"_id": attendance["_id"]},
        {
            "$set": {
                "check_out_time": check_out_time,
                "duration_minutes": int(duration)
            }
        }
    )
    
    return await db.db.attendance.find_one({"_id": attendance["_id"]})

@router.get("/", response_model=dict)
async def read_attendance(
    employee_id: Optional[str] = None,
    from_date: Optional[date] = None,
    to_date: Optional[date] = None,
    current_user: User = Depends(get_current_active_user),
) -> Any:
    """Get attendance records with optional filters"""
    query = {}
    
    if employee_id:
        query["employee_id"] = employee_id
    
    if from_date and to_date:
        query["date"] = {"$gte": from_date.isoformat(), "$lte": to_date.isoformat()}
    elif from_date:
        query["date"] = {"$gte": from_date.isoformat()}
    elif to_date:
        query["date"] = {"$lte": to_date.isoformat()}
    
    cursor = db.db.attendance.find(query).sort("date", -1)
    records = await cursor.to_list(length=1000)
    
    return {"data": records, "total": len(records)}
