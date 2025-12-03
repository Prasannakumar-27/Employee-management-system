from pydantic import BaseModel, EmailStr, Field
from typing import Optional, Dict, Any
from datetime import datetime, date
from enum import Enum

class EmployeeStatus(str, Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    PROBATION = "probation"
    TERMINATED = "terminated"

class EmployeeBase(BaseModel):
    employee_id: str
    name: str
    email: EmailStr
    phone: Optional[str] = None
    dob: Optional[date] = None
    gender: Optional[str] = None
    address: Optional[str] = None
    department_id: Optional[str] = None
    role_id: Optional[str] = None
    join_date: Optional[date] = None
    status: EmployeeStatus = EmployeeStatus.ACTIVE
    salary: Optional[float] = None
    avatar_url: Optional[str] = None
    meta: Optional[Dict[str, Any]] = {}

class EmployeeCreate(EmployeeBase):
    user_id: Optional[str] = None # Can be linked during creation or later

class EmployeeUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    dob: Optional[date] = None
    gender: Optional[str] = None
    address: Optional[str] = None
    department_id: Optional[str] = None
    role_id: Optional[str] = None
    join_date: Optional[date] = None
    status: Optional[EmployeeStatus] = None
    salary: Optional[float] = None
    avatar_url: Optional[str] = None
    meta: Optional[Dict[str, Any]] = None

class Employee(EmployeeBase):
    id: str = Field(alias="_id")
    user_id: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        populate_by_name = True
