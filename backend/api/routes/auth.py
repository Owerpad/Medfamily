import traceback
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from database import get_db
from services.auth_service import AuthService
from services.user_service import UserService
from schemas import TokenPair, RefreshRequest, LogoutRequest, UserMe, UserCreate, UserResponse
from api.deps import get_auth_service, get_user_service, get_current_user

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def register(
    user_data: UserCreate,
    user_service: UserService = Depends(get_user_service)
):
    """
    Register a new user.

    - **login**: User's login name
    - **password**: User's password
    - **role**: User's role (user or admin)
    - **pin_code**: Required for admin role (PIN: 0000)
    - **age**: User's age (optional)
    - **gender**: User's gender (optional)
    - **height**: User's height in cm (optional)
    - **weight**: User's weight in kg (optional)
    """
    try:
        user = user_service.register(
            login=user_data.login,
            password=user_data.password,
            role=user_data.role.value if hasattr(user_data.role, 'value') else user_data.role,
            pin_code=user_data.pin_code,
            age=user_data.age,
            gender=user_data.gender,
            height=user_data.height,
            weight=user_data.weight
        )
        return user
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        # Log full traceback for debugging
        tb = traceback.format_exc()
        print(f"Registration error: {tb}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Internal error: {str(e)}"
        )


@router.post("/login", response_model=TokenPair)
async def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    auth_service: AuthService = Depends(get_auth_service)
):
    """
    Login and get access/refresh token pair.
    
    - **username**: User's login name
    - **password**: User's password
    """
    # Authenticate user
    user = auth_service.authenticate(form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect login or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Create token pair
    access_token = auth_service.create_access_token(
        user["id"],
        user["login"],
        user["role"]
    )
    refresh_token, _ = auth_service.create_refresh_token(user["id"])
    
    return TokenPair(
        access_token=access_token,
        refresh_token=refresh_token,
        role=user["role"]
    )


@router.post("/refresh", response_model=TokenPair)
async def refresh_token(
    request: RefreshRequest,
    auth_service: AuthService = Depends(get_auth_service)
):
    """
    Refresh access token using refresh token.
    
    Returns new token pair and invalidates old refresh token.
    """
    result = auth_service.rotate_tokens(request.refresh_token)
    if not result:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    new_access_token, new_refresh_token, user_info = result
    
    return TokenPair(
        access_token=new_access_token,
        refresh_token=new_refresh_token,
        role=user_info["role"]
    )


@router.post("/logout")
async def logout(
    request: LogoutRequest,
    auth_service: AuthService = Depends(get_auth_service)
):
    """
    Logout and revoke refresh token.
    
    Invalidates the provided refresh token, ending the session.
    """
    success = auth_service.revoke_refresh_token(request.refresh_token)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid refresh token"
        )
    
    return {"message": "Successfully logged out"}


@router.post("/logout/all")
async def logout_all(
    request: LogoutRequest,
    auth_service: AuthService = Depends(get_auth_service),
    current_user: dict = Depends(get_current_user)
):
    """
    Logout from all devices.
    
    Revokes all refresh tokens for the current user.
    """
    count = auth_service.revoke_all_user_tokens(current_user["id"])
    
    return {"message": f"Revoked {count} active sessions"}


@router.get("/me", response_model=UserMe)
async def get_current_user_info(
    current_user: dict = Depends(get_current_user)
):
    """
    Get current user information.
    
    Returns the authenticated user's details.
    """
    return UserMe(
        id=current_user["id"],
        login=current_user["login"],
        role=current_user["role"]
    )
