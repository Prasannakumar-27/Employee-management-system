from typing import Any
from fastapi import APIRouter, Depends
from app.core.dependencies import get_current_active_user
from app.schemas.user import User

router = APIRouter()

@router.get("/me", response_model=User)
async def read_user_me(
    current_user: User = Depends(get_current_active_user),
) -> Any:
    return current_user
