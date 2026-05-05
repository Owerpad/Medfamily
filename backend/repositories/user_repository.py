from typing import Optional, List
from sqlalchemy.orm import Session

from models.user import User


class UserRepository:
    """
    Repository for User data access.
    
    Provides methods for CRUD operations on User model.
    """

    def __init__(self, db: Session):
        """
        Initialize UserRepository with database session.
        
        Args:
            db: SQLAlchemy database session
        """
        self.db = db

    def get_by_id(self, user_id: int) -> Optional[User]:
        """
        Get user by ID.
        
        Args:
            user_id: User's unique identifier
            
        Returns:
            User object if found, None otherwise
        """
        return self.db.query(User).filter(User.id == user_id).first()

    def get_by_login(self, login: str) -> Optional[User]:
        """
        Get user by login.
        
        Args:
            login: User's login name
            
        Returns:
            User object if found, None otherwise
        """
        return self.db.query(User).filter(User.login == login).first()

    def create(self, login: str, password_hash: str, role: str = "user",
               age: Optional[int] = None, gender: Optional[str] = None,
               height: Optional[float] = None, weight: Optional[float] = None) -> User:
        """
        Create a new user.

        Args:
            login: User's login name
            password_hash: Hashed password
            role: User's role (default: "user")
            age: User's age (optional)
            gender: User's gender (optional)
            height: User's height in cm (optional)
            weight: User's weight in kg (optional)

        Returns:
            Created User object
        """
        user = User(
            login=login,
            password_hash=password_hash,
            role=role,
            age=age,
            gender=gender,
            height=height,
            weight=weight
        )
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        return user

    def update(self, user_id: int, update_data: dict) -> Optional[User]:
        """
        Update user fields.
        
        Args:
            user_id: User's unique identifier
            update_data: Dictionary of fields to update
            
        Returns:
            Updated User object if found, None otherwise
        """
        user = self.get_by_id(user_id)
        if not user:
            return None
        
        for field, value in update_data.items():
            if hasattr(user, field):
                setattr(user, field, value)
        
        self.db.commit()
        self.db.refresh(user)
        return user

    def delete(self, user_id: int) -> bool:
        """
        Delete user by ID.
        
        Args:
            user_id: User's unique identifier
            
        Returns:
            True if deleted, False if user not found
        """
        user = self.get_by_id(user_id)
        if not user:
            return False
        
        self.db.delete(user)
        self.db.commit()
        return True

    def get_all(self, skip: int = 0, limit: int = 100) -> List[User]:
        """
        Get all users with pagination.
        
        Args:
            skip: Number of records to skip
            limit: Maximum number of records to return
            
        Returns:
            List of User objects
        """
        return self.db.query(User).offset(skip).limit(limit).all()

    def count_by_role(self, role: str) -> int:
        """
        Count users by role.
        
        Args:
            role: User role to count
            
        Returns:
            Number of users with specified role
        """
        return self.db.query(User).filter(User.role == role).count()
