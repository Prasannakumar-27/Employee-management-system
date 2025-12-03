from pydantic import BaseModel, Field
from typing import Optional
from datetime import date, datetime
from enum import Enum

class AttendanceStatus(str, Enum):
    PRESENT = "present"
    ABSENT = "absent"
    HALF_DAY = "half_day"
    LATE = "late"

class AttendanceBase(BaseModel):
    employee_id: str
    date: date
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    duration_minutes: Optional[int] = 0
    status: AttendanceStatus = AttendanceStatus.ABSENT

class AttendanceCreate(BaseModel):
    employee_id: str

class AttendanceUpdate(BaseModel):
    check_out_time: Optional[datetime] = None
    status: Optional[AttendanceStatus] = None

class Attendance(AttendanceBase):
    id: str = Field(alias="_id")

    class Config:
        populate_by_name = True
