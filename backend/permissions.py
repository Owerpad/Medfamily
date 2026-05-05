from enum import Enum
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from jose import jwt, JWTError
from typing import List, Set

from database import get_db
from models import User, UserRole
from auth import SECRET_KEY, ALGORITHM


class Permission(str, Enum):
    """All available permissions in the system."""
    # Profiles
    PROFILES_READ = "profiles:read"
    PROFILES_CREATE = "profiles:create"
    PROFILES_UPDATE = "profiles:update"
    PROFILES_DELETE = "profiles:delete"
    
    # Medications
    MEDICATIONS_READ = "medications:read"
    MEDICATIONS_CREATE = "medications:create"
    MEDICATIONS_DELETE = "medications:delete"
    
    # Reminders
    REMINDERS_READ = "reminders:read"
    REMINDERS_CREATE = "reminders:create"
    REMINDERS_UPDATE = "reminders:update"
    REMINDERS_DELETE = "reminders:delete"
    
    # History/Daily Log
    HISTORY_READ = "history:read"
    HISTORY_CREATE = "history:create"
    
    # User Management (Admin only)
    USERS_MANAGE = "users:manage"
    USERS_READ_ALL = "users:read_all"


# Role to Permissions mapping
ROLE_PERMISSIONS: dict[str, Set[Permission]] = {
    UserRole.USER.value: {
        Permission.PROFILES_READ,
        Permission.PROFILES_CREATE,
        Permission.PROFILES_UPDATE,
        Permission.PROFILES_DELETE,
        Permission.MEDICATIONS_READ,  # Users can view medications to create reminders
        Permission.REMINDERS_READ,
        Permission.REMINDERS_CREATE,
        Permission.REMINDERS_UPDATE,
        Permission.REMINDERS_DELETE,
        Permission.HISTORY_READ,
        Permission.HISTORY_CREATE,
    },

    UserRole.ADMIN.value: {
        Permission.PROFILES_READ,
        Permission.PROFILES_CREATE,
        Permission.PROFILES_UPDATE,
        Permission.PROFILES_DELETE,
        Permission.MEDICATIONS_READ,
        Permission.MEDICATIONS_CREATE,
        Permission.MEDICATIONS_DELETE,
        Permission.REMINDERS_READ,
        Permission.REMINDERS_CREATE,
        Permission.REMINDERS_UPDATE,
        Permission.REMINDERS_DELETE,
        Permission.HISTORY_READ,
        Permission.HISTORY_CREATE,
        Permission.USERS_MANAGE,
        Permission.USERS_READ_ALL,
    },
}


oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/auth/login")


async def get_current_user_from_token(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    """Get current user from JWT token."""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        login: str = payload.get("sub")
        if login is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    user = db.query(User).filter(User.login == login).first()
    if user is None:
        raise credentials_exception
    return user


async def get_current_user_role(token: str = Depends(oauth2_scheme)) -> str:
    """Extract role from JWT token without DB lookup."""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        role: str = payload.get("role")
        if role is None:
            raise credentials_exception
        return role
    except JWTError:
        raise credentials_exception


def require_permission(required_permission: Permission):
    """Dependency factory that checks if user has the required permission."""
    async def permission_checker(
        current_user: User = Depends(get_current_user_from_token),
        role: str = Depends(get_current_user_role)
    ):
        user_permissions = ROLE_PERMISSIONS.get(role, set())
        if required_permission not in user_permissions:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Insufficient permissions. Required: {required_permission.value}"
            )
        return current_user
    return permission_checker


def require_role(allowed_roles: List[str]):
    """Dependency factory that checks if user has one of the allowed roles."""
    async def role_checker(role: str = Depends(get_current_user_role)):
        if role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Insufficient role. Required one of: {allowed_roles}"
            )
        return role
    return role_checker


def has_permission(role: str, permission: Permission) -> bool:
    """Check if a role has a specific permission."""
    user_permissions = ROLE_PERMISSIONS.get(role, set())
    return permission in user_permissions


def can_access_user_data(current_user_role: str, target_user_id: int, current_user_id: int) -> bool:
    """
    Check if current user can access target user's data.
    - Admin can access all data
    - Regular users can only access their own data
    """
    if current_user_role == UserRole.ADMIN.value:
        return True
    # User can only access their own data
    return current_user_id == target_user_id
