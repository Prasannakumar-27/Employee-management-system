from typing import Any, Optional
from fastapi import APIRouter, Depends
from app.core.dependencies import allow_hr
from app.schemas.user import User
from app.db.mongodb import db
from datetime import date

router = APIRouter()

@router.get("/attendance-summary", dependencies=[Depends(allow_hr)])
async def get_attendance_summary(
    from_date: Optional[date] = None,
    to_date: Optional[date] = None,
    department_id: Optional[str] = None,
) -> Any:
    """Get attendance summary report with aggregation"""
    match_stage = {}
    
    if from_date and to_date:
        match_stage["date"] = {"$gte": from_date.isoformat(), "$lte": to_date.isoformat()}
    elif from_date:
        match_stage["date"] = {"$gte": from_date.isoformat()}
    elif to_date:
        match_stage["date"] = {"$lte": to_date.isoformat()}
    
    pipeline = []
    
    if match_stage:
        pipeline.append({"$match": match_stage})
    
    # Lookup employee details
    pipeline.extend([
        {
            "$lookup": {
                "from": "employees",
                "localField": "employee_id",
                "foreignField": "_id",
                "as": "employee"
            }
        },
        {"$unwind": "$employee"}
    ])
    
    # Filter by department if specified
    if department_id:
        pipeline.append({
            "$match": {"employee.department_id": department_id}
        })
    
    # Group by employee and calculate stats
    pipeline.extend([
        {
            "$group": {
                "_id": "$employee_id",
                "employee_name": {"$first": "$employee.name"},
                "employee_id_str": {"$first": "$employee.employee_id"},
                "department_id": {"$first": "$employee.department_id"},
                "total_days": {"$sum": 1},
                "total_hours": {"$sum": {"$divide": ["$duration_minutes", 60]}},
                "present_days": {
                    "$sum": {
                        "$cond": [{"$eq": ["$status", "present"]}, 1, 0]
                    }
                },
                "late_days": {
                    "$sum": {
                        "$cond": [{"$eq": ["$status", "late"]}, 1, 0]
                    }
                },
                "half_days": {
                    "$sum": {
                        "$cond": [{"$eq": ["$status", "half_day"]}, 1, 0]
                    }
                }
            }
        },
        {"$sort": {"employee_name": 1}}
    ])
    
    cursor = db.db.attendance.aggregate(pipeline)
    results = await cursor.to_list(length=1000)
    
    return {"data": results, "total": len(results)}

@router.get("/leave-summary", dependencies=[Depends(allow_hr)])
async def get_leave_summary(
    from_date: Optional[date] = None,
    to_date: Optional[date] = None,
    department_id: Optional[str] = None,
) -> Any:
    """Get leave summary report with aggregation"""
    match_stage = {}
    
    if from_date and to_date:
        match_stage["from_date"] = {"$lte": to_date.isoformat()}
        match_stage["to_date"] = {"$gte": from_date.isoformat()}
    
    pipeline = []
    
    if match_stage:
        pipeline.append({"$match": match_stage})
    
    # Lookup employee details
    pipeline.extend([
        {
            "$lookup": {
                "from": "employees",
                "localField": "employee_id",
                "foreignField": "_id",
                "as": "employee"
            }
        },
        {"$unwind": "$employee"}
    ])
    
    # Filter by department if specified
    if department_id:
        pipeline.append({
            "$match": {"employee.department_id": department_id}
        })
    
    # Group by employee and leave type
    pipeline.extend([
        {
            "$group": {
                "_id": {
                    "employee_id": "$employee_id",
                    "type": "$type"
                },
                "employee_name": {"$first": "$employee.name"},
                "employee_id_str": {"$first": "$employee.employee_id"},
                "department_id": {"$first": "$employee.department_id"},
                "total_leaves": {"$sum": 1},
                "approved_leaves": {
                    "$sum": {
                        "$cond": [{"$eq": ["$status", "approved"]}, 1, 0]
                    }
                },
                "pending_leaves": {
                    "$sum": {
                        "$cond": [{"$eq": ["$status", "pending"]}, 1, 0]
                    }
                },
                "rejected_leaves": {
                    "$sum": {
                        "$cond": [{"$eq": ["$status", "rejected"]}, 1, 0]
                    }
                }
            }
        },
        {
            "$group": {
                "_id": "$_id.employee_id",
                "employee_name": {"$first": "$employee_name"},
                "employee_id_str": {"$first": "$employee_id_str"},
                "department_id": {"$first": "$department_id"},
                "leave_breakdown": {
                    "$push": {
                        "type": "$_id.type",
                        "total": "$total_leaves",
                        "approved": "$approved_leaves",
                        "pending": "$pending_leaves",
                        "rejected": "$rejected_leaves"
                    }
                },
                "total_leaves": {"$sum": "$total_leaves"},
                "total_approved": {"$sum": "$approved_leaves"}
            }
        },
        {"$sort": {"employee_name": 1}}
    ])
    
    cursor = db.db.leaves.aggregate(pipeline)
    results = await cursor.to_list(length=1000)
    
    return {"data": results, "total": len(results)}
