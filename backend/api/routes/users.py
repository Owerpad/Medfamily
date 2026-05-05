from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from services.user_service import UserService
from schemas import UserResponse, UserUpdateRole, UserRoleSchema
from api.deps import get_user_service, get_current_admin_user

router = APIRouter(tags=["Users Management"])


@router.get("/admin/users", response_model=List[UserResponse])
async def get_all_users(
    skip: int = 0,
    limit: int = 100,
    user_service: UserService = Depends(get_user_service),
    current_user: dict = Depends(get_current_admin_user)
):
    """
    Get all users (Admin only).
    
    Returns a paginated list of all users in the system.
    """
    return user_service.get_all_users(skip, limit)


@router.get("/admin/users/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: int,
    user_service: UserService = Depends(get_user_service),
    current_user: dict = Depends(get_current_admin_user)
):
    """
    Get user by ID (Admin only).
    """
    user = user_service.get_user(user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    return user


@router.put("/admin/users/{user_id}/role", response_model=UserResponse)
async def update_user_role(
    user_id: int,
    role_data: UserUpdateRole,
    user_service: UserService = Depends(get_user_service),
    current_user: dict = Depends(get_current_admin_user)
):
    """
    Update user role (Admin only).

    Changes the role of the specified user.
    Cannot remove the last admin user.
    """
    try:
        user = user_service.update_user_role(user_id, role_data.role.value)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )
        return user
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.delete("/admin/users/{user_id}")
async def delete_user(
    user_id: int,
    user_service: UserService = Depends(get_user_service),
    current_user: dict = Depends(get_current_admin_user)
):
    """
    Delete user by ID (Admin only).

    Cannot delete:
    - Yourself
    - The last admin user
    """
    try:
        success = user_service.delete_user(user_id, current_user["id"])
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )
        return {"message": f"User {user_id} deleted successfully"}
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
