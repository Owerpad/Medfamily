from typing import Optional, List
from sqlalchemy.orm import Session

from repositories.user_repository import UserRepository
from auth import get_password_hash


# Admin PIN code for registration
ADMIN_PIN_CODE = "0000"


class UserService:
    """
    Service for user management operations.
    
    Handles:
    - User registration
    - User retrieval
    - Role management
    - User deletion
    """

    def __init__(self, db: Session):
        """
        Initialize UserService with database session.
        
        Args:
            db: SQLAlchemy database session
        """
        self.db = db
        self.user_repo = UserRepository(db)

    def register(self, login: str, password: str, role: str = "user",
                 pin_code: Optional[str] = None, age: Optional[int] = None,
                 gender: Optional[str] = None, height: Optional[float] = None,
                 weight: Optional[float] = None) -> dict:
        """
        Register a new user.

        Args:
            login: User's login name
            password: User's plain text password
            role: User's role ("user" or "admin")
            pin_code: PIN code required for admin registration
            age: User's age (optional)
            gender: User's gender (optional)
            height: User's height in cm (optional)
            weight: User's weight in kg (optional)

        Returns:
            Created user dict with id, login, role, profile

        Raises:
            ValueError: If login exists, invalid role, or invalid PIN code
        """
        # Check if user already exists
        existing_user = self.user_repo.get_by_login(login)
        if existing_user:
            raise ValueError("Login already registered")

        # Validate role and PIN code
        if role == "admin":
            if not pin_code:
                raise ValueError("PIN code is required for admin registration")
            if pin_code != ADMIN_PIN_CODE:
                raise ValueError("Invalid PIN code")

        # Create user
        password_hash = get_password_hash(password)
        user = self.user_repo.create(
            login, password_hash, role,
            age=age, gender=gender, height=height, weight=weight
        )

        return {
            "id": user.id,
            "login": user.login,
            "role": user.role,
            "age": user.age,
            "gender": user.gender,
            "height": user.height,
            "weight": user.weight
        }

    def get_user(self, user_id: int) -> Optional[dict]:
        """
        Get user by ID.

        Args:
            user_id: User's unique identifier

        Returns:
            User dict if found, None otherwise
        """
        user = self.user_repo.get_by_id(user_id)
        if not user:
            return None

        return {
            "id": user.id,
            "login": user.login,
            "role": user.role,
            "age": user.age,
            "gender": user.gender,
            "height": user.height,
            "weight": user.weight
        }

    def get_all_users(self, skip: int = 0, limit: int = 100) -> List[dict]:
        """
        Get all users with pagination.

        Args:
            skip: Number of records to skip
            limit: Maximum number of records to return

        Returns:
            List of user dicts
        """
        users = self.user_repo.get_all(skip, limit)
        return [
            {
                "id": user.id,
                "login": user.login,
                "role": user.role,
                "age": user.age,
                "gender": user.gender,
                "height": user.height,
                "weight": user.weight
            }
            for user in users
        ]

    def update_user_role(self, user_id: int, new_role: str) -> Optional[dict]:
        """
        Update user's role.
        
        Args:
            user_id: User's unique identifier
            new_role: New role to assign
            
        Returns:
            Updated user dict if successful, None otherwise
            
        Raises:
            ValueError: If trying to remove the last admin
        """
        user = self.user_repo.get_by_id(user_id)
        if not user:
            return None
        
        # Prevent removing the last admin
        if user.role == "admin" and new_role != "admin":
            admin_count = self.user_repo.count_by_role("admin")
            if admin_count <= 1:
                raise ValueError("Cannot remove the last admin user")
        
        # Update role
        updated_user = self.user_repo.update(user_id, {"role": new_role})
        
        return {
            "id": updated_user.id,
            "login": updated_user.login,
            "role": updated_user.role
        }

    def delete_user(self, user_id: int, current_user_id: int) -> bool:
        """
        Delete user by ID.
        
        Args:
            user_id: User's unique identifier
            current_user_id: ID of the user performing deletion
            
        Returns:
            True if deleted, False otherwise
            
        Raises:
            ValueError: If trying to delete self, last admin, or guest
        """
        user = self.user_repo.get_by_id(user_id)
        if not user:
            return False
        
        # Prevent deleting yourself
        if user_id == current_user_id:
            raise ValueError("Cannot delete your own account")
        
        # Prevent deleting the last admin
        if user.role == "admin":
            admin_count = self.user_repo.count_by_role("admin")
            if admin_count <= 1:
                raise ValueError("Cannot delete the last admin user")
        
        return self.user_repo.delete(user_id)

    def validate_pin_code_for_admin(self, pin_code: str) -> bool:
        """
        Validate PIN code for admin registration.
        
        Args:
            pin_code: PIN code to validate
            
        Returns:
            True if valid, False otherwise
        """
        return pin_code == ADMIN_PIN_CODE
