from pydantic import BaseModel, Field
from typing import Optional
from datetime import date, datetime
from enum import Enum

class LeaveType(str, Enum):
    PAID = "paid"
    UNPAID = "unpaid"
    SICK = "sick"

class LeaveStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"

class LeaveBase(BaseModel):
    employee_id: str
    from_date: date
    to_date: date
    type: LeaveType
    notes: Optional[str] = None

class LeaveCreate(BaseModel):
    from_date: date
    to_date: date
    type: LeaveType
    notes: Optional[str] = None

class LeaveUpdate(BaseModel):
    status: LeaveStatus
    decided_by: Optional[str] = None # User ID of HR/Admin
    decided_at: Optional[datetime] = None

class Leave(LeaveBase):
    id: str = Field(alias="_id")
    status: LeaveStatus = LeaveStatus.PENDING
    applied_at: datetime
    decided_by: Optional[str] = None
    decided_at: Optional[datetime] = None

    class Config:
        populate_by_name = True
