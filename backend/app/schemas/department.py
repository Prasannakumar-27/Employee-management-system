from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

# Departments
class DepartmentBase(BaseModel):
    name: str
    code: str
    manager_user_id: Optional[str] = None

class DepartmentCreate(DepartmentBase):
    pass

class DepartmentUpdate(DepartmentBase):
    name: Optional[str] = None
    code: Optional[str] = None

class Department(DepartmentBase):
    id: str = Field(alias="_id")
    created_at: datetime

    class Config:
        populate_by_name = True

# Roles
class RoleBase(BaseModel):
    name: str
    permissions: List[str] = []

class RoleCreate(RoleBase):
    pass

class RoleUpdate(RoleBase):
    name: Optional[str] = None
    permissions: Optional[List[str]] = None

class Role(RoleBase):
    id: str = Field(alias="_id")
    created_at: datetime

    class Config:
        populate_by_name = True
