from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from datetime import datetime, timedelta

router = APIRouter()

# کاربران موقت برای تست
fake_users_db = {
    "admin@icmms.local": {
        "id": "1",
        "email": "admin@icmms.local",
        "full_name": "مدیر سیستم",
        "hashed_password": "admin123",  # در واقعیت هش شده
        "role": "admin",
        "disabled": False,
    },
    "technician@icmms.local": {
        "id": "2",
        "email": "technician@icmms.local",
        "full_name": "تکنسین نمونه",
        "hashed_password": "tech123",
        "role": "technician",
        "disabled": False,
    }
}

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

@router.post("/login")
async def login(form_data: OAuth2PasswordRequestForm = Depends()):
    """ورود کاربر"""
    user = fake_users_db.get(form_data.username)
    if not user or user["hashed_password"] != form_data.password:
        raise HTTPException(status_code=400, detail="نام کاربری یا رمز عبور نادرست")
    
    return {
        "access_token": f"token-{user['id']}",
        "token_type": "bearer",
        "user": {
            "id": user["id"],
            "email": user["email"],
            "full_name": user["full_name"],
            "role": user["role"]
        }
    }

@router.get("/me")
async def read_users_me(token: str = Depends(oauth2_scheme)):
    """اطلاعات کاربر جاری"""
    # در واقعیت باید توکن را بررسی کنید
    return {
        "id": "1",
        "email": "admin@icmms.local",
        "full_name": "مدیر سیستم",
        "role": "admin"
    }