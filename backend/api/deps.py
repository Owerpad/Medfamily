from typing import Generator, Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from jose import jwt, JWTError

from database import get_db
from services.auth_service import AuthService
from services.user_service import UserService
from repositories.user_repository import UserRepository
from repositories.token_repository import RefreshTokenRepository
from auth import SECRET_KEY, ALGORITHM


# OAuth2 scheme
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/auth/login")


# ============== Repository Dependencies ==============

def get_user_repository(db: Session = Depends(get_db)) -> UserRepository:
    """Get UserRepository instance."""
    return UserRepository(db)


def get_token_repository(db: Session = Depends(get_db)) -> RefreshTokenRepository:
    """Get RefreshTokenRepository instance."""
    return RefreshTokenRepository(db)


# ============== Service Dependencies ==============

def get_auth_service(
    db: Session = Depends(get_db),
    user_repo: UserRepository = Depends(get_user_repository),
    token_repo: RefreshTokenRepository = Depends(get_token_repository)
) -> AuthService:
    """Get AuthService instance."""
    return AuthService(db)


def get_user_service(
    db: Session = Depends(get_db),
    user_repo: UserRepository = Depends(get_user_repository)
) -> UserService:
    """Get UserService instance."""
    return UserService(db)


# ============== Authentication Dependencies ==============

async def get_current_user(
    access_token: str = Depends(oauth2_scheme),
    auth_service: AuthService = Depends(get_auth_service)
) -> dict:
    """
    Get current user from access token.
    
    Raises:
        HTTPException: 401 if token is invalid or expired
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    payload = auth_service.verify_access_token(access_token)
    if not payload:
        raise credentials_exception
    
    user_id = payload.get("user_id")
    if user_id is None:
        raise credentials_exception
    
    login = payload.get("sub")
    if login is None:
        raise credentials_exception
    
    return {
        "id": user_id,
        "login": login,
        "role": payload.get("role")
    }


async def get_current_active_user(
    current_user: dict = Depends(get_current_user),
    user_service: UserService = Depends(get_user_service)
) -> dict:
    """
    Get current active user.
    
    Raises:
        HTTPException: 401 if user not found
    """
    user = user_service.get_user(current_user["id"])
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return current_user


async def get_current_admin_user(
    current_user: dict = Depends(get_current_active_user)
) -> dict:
    """
    Get current admin user.
    
    Raises:
        HTTPException: 403 if user is not admin
    """
    if current_user.get("role") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions. Admin role required."
        )
    return current_user


# ============== Legacy Compatibility ==============
# These are kept for backward compatibility with existing code

async def get_current_user_from_token(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
) -> object:
    """Legacy: Get current user object from token (for backward compatibility)."""
    from models.user import User
    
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
