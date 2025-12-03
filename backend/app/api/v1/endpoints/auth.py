from datetime import timedelta
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from jose import jwt
from app.core import security
from app.core.config import settings
from app.core.dependencies import get_current_user, get_current_active_superuser
from app.schemas.token import Token
from app.schemas.user import User, UserCreate, UserInDB
from app.db.mongodb import db
from bson import ObjectId
from datetime import datetime

router = APIRouter()

@router.post("/login", response_model=Token)
async def login_access_token(form_data: OAuth2PasswordRequestForm = Depends()) -> Any:
    print(f"🔍 Login attempt - Email: {form_data.username}, Password length: {len(form_data.password)}")
    
    user = await db.db.users.find_one({"email": form_data.username})
    
    if not user:
        print(f"❌ User not found: {form_data.username}")
        raise HTTPException(status_code=400, detail="Incorrect email or password")
    
    print(f"✅ User found: {user['email']}, Role: {user['role']}")
    
    password_valid = security.verify_password(form_data.password, user["password_hash"])
    print(f"🔐 Password verification: {'✅ SUCCESS' if password_valid else '❌ FAILED'}")
    
    if not password_valid:
        raise HTTPException(status_code=400, detail="Incorrect email or password")
    
    if not user.get("is_active", True):
        raise HTTPException(status_code=400, detail="Inactive user")


    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    return {
        "access_token": security.create_access_token(
            user["email"], expires_delta=access_token_expires
        ),
        "refresh_token": security.create_refresh_token(user["email"]),
        "token_type": "bearer",
    }

@router.post("/signup", response_model=User)
async def create_user(
    *,
    user_in: UserCreate,
    current_user: User = Depends(get_current_active_superuser),
) -> Any:
    user = await db.db.users.find_one({"email": user_in.email})
    if user:
        raise HTTPException(
            status_code=409,
            detail="The user with this username already exists in the system",
        )
    
    user_data = user_in.dict(exclude={"password"})
    user_data["password_hash"] = security.get_password_hash(user_in.password)
    user_data["created_at"] = datetime.utcnow()
    user_data["_id"] = str(ObjectId())
    
    await db.db.users.insert_one(user_data)
    return user_data

@router.post("/refresh", response_model=Token)
async def refresh_token(refresh_token: str) -> Any:
    try:
        payload = jwt.decode(
            refresh_token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM]
        )
        email = payload.get("sub")
        if payload.get("type") != "refresh":
             raise HTTPException(status_code=400, detail="Invalid token type")
    except Exception:
        raise HTTPException(status_code=403, detail="Invalid refresh token")
        
    user = await db.db.users.find_one({"email": email})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    return {
        "access_token": security.create_access_token(
            user["email"], expires_delta=access_token_expires
        ),
        "refresh_token": refresh_token, # Return same or rotate
        "token_type": "bearer",
    }
