from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import date
from enum import Enum


# User Role Enum
class UserRoleSchema(str, Enum):
    USER = "user"
    ADMIN = "admin"


# Auth schemas
class UserCreate(BaseModel):
    login: str
    password: str
    role: UserRoleSchema = UserRoleSchema.USER
    pin_code: Optional[str] = None  # Required for admin role registration
    # Profile fields
    age: Optional[int] = None
    gender: Optional[str] = None  # 'male', 'female', 'other'
    height: Optional[float] = None  # in cm
    weight: Optional[float] = None  # in kg


class UserLogin(BaseModel):
    login: str
    password: str


class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    role: UserRoleSchema


class TokenPair(BaseModel):
    """Response with access and refresh tokens."""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    role: UserRoleSchema


class RefreshRequest(BaseModel):
    """Request to refresh access token."""
    refresh_token: str


class LogoutRequest(BaseModel):
    """Request to logout (revoke refresh token)."""
    refresh_token: str


class UserMe(BaseModel):
    """Current user information."""
    id: int
    login: str
    role: UserRoleSchema

    class Config:
        from_attributes = True


class UserResponse(BaseModel):
    id: int
    login: str
    role: UserRoleSchema
    # Profile fields
    age: Optional[int] = None
    gender: Optional[str] = None
    height: Optional[float] = None
    weight: Optional[float] = None

    class Config:
        from_attributes = True


class UserUpdateRole(BaseModel):
    role: UserRoleSchema


# Profile schemas
class ProfileBase(BaseModel):
    full_name: str
    height: Optional[float] = None
    weight: Optional[float] = None
    gender: Optional[str] = None


class ProfileCreate(ProfileBase):
    pass


class ProfileUpdate(ProfileBase):
    pass


class ProfileSchema(ProfileBase):
    id: int
    user_id: int
    is_owner: bool

    class Config:
        from_attributes = True


# Medication schemas
class MedicationBase(BaseModel):
    name: str


class MedicationCreate(MedicationBase):
    pass


class MedicationSchema(MedicationBase):
    id: int

    class Config:
        from_attributes = True


# Reminder schemas
class ReminderBase(BaseModel):
    time: str  # HH:MM
    frequency: str
    start_date: date


class ReminderCreate(ReminderBase):
    profile_id: int
    med_id: int


class ReminderUpdate(BaseModel):
    time: Optional[str] = None
    frequency: Optional[str] = None
    start_date: Optional[date] = None


class ReminderSchema(ReminderBase):
    id: int
    profile_id: int
    med_id: int
    medication_name: Optional[str] = None

    class Config:
        from_attributes = True


# History/DailyLog schemas
class DailyLogCheck(BaseModel):
    reminder_id: int
    profile_id: int
    date: date
    status: str = "completed"


class HistoryEntry(BaseModel):
    id: int
    reminder_id: int
    profile_id: int
    date: date
    status: str

    class Config:
        from_attributes = True


class DailyLogItem(BaseModel):
    id: int
    reminder_id: int
    medication_name: str
    time: str
    is_completed: bool
