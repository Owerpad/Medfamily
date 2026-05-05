from datetime import datetime, timedelta
from typing import Optional, Tuple
import hashlib
import secrets

from jose import jwt, JWTError
from sqlalchemy.orm import Session

from repositories.user_repository import UserRepository
from repositories.token_repository import RefreshTokenRepository
from auth import SECRET_KEY, ALGORITHM, verify_password


# Token expiration settings
ACCESS_TOKEN_EXPIRE_MINUTES = 15
REFRESH_TOKEN_EXPIRE_DAYS = 7


class AuthService:
    """
    Service for authentication and token management.
    
    Handles:
    - User authentication
    - Access token creation and validation
    - Refresh token creation, validation, and revocation
    """

    def __init__(self, db: Session):
        """
        Initialize AuthService with database session.
        
        Args:
            db: SQLAlchemy database session
        """
        self.db = db
        self.user_repo = UserRepository(db)
        self.token_repo = RefreshTokenRepository(db)

    def authenticate(self, login: str, password: str) -> Optional[dict]:
        """
        Authenticate user with login and password.
        
        Args:
            login: User's login name
            password: User's plain text password
            
        Returns:
            User dict with id, login, role if authenticated, None otherwise
        """
        user = self.user_repo.get_by_login(login)
        if not user:
            return None
        
        if not verify_password(password, user.password_hash):
            return None
        
        return {
            "id": user.id,
            "login": user.login,
            "role": user.role
        }

    def create_access_token(self, user_id: int, login: str, role: str) -> str:
        """
        Create a short-lived access token.
        
        Args:
            user_id: User's unique identifier
            login: User's login name
            role: User's role
            
        Returns:
            JWT access token string
        """
        expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        to_encode = {
            "sub": login,
            "user_id": user_id,
            "role": role,
            "exp": expire,
            "type": "access"
        }
        return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

    def create_refresh_token(self, user_id: int) -> Tuple[str, datetime]:
        """
        Create a long-lived refresh token and save its hash to database.
        
        Args:
            user_id: User's unique identifier
            
        Returns:
            Tuple of (raw refresh token string, expiration datetime)
        """
        # Generate a secure random token
        raw_token = secrets.token_urlsafe(64)
        token_hash = hashlib.sha256(raw_token.encode()).hexdigest()
        
        # Set expiration
        expires_at = datetime.utcnow() + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
        
        # Save hash to database
        self.token_repo.create(user_id, token_hash, expires_at)
        
        return raw_token, expires_at

    def verify_refresh_token(self, refresh_token: str) -> Optional[dict]:
        """
        Verify refresh token and return user info if valid.
        
        Args:
            refresh_token: Raw refresh token string
            
        Returns:
            User dict if valid, None otherwise
        """
        # Hash the token to look up in database
        token_hash = hashlib.sha256(refresh_token.encode()).hexdigest()
        
        # Look up in database
        db_token = self.token_repo.get_by_token(token_hash)
        if not db_token:
            return None
        
        # Get user info
        user = self.user_repo.get_by_id(db_token.user_id)
        if not user:
            return None
        
        return {
            "id": user.id,
            "login": user.login,
            "role": user.role
        }

    def revoke_refresh_token(self, refresh_token: str) -> bool:
        """
        Revoke a refresh token (logout).
        
        Args:
            refresh_token: Raw refresh token string
            
        Returns:
            True if revoked, False otherwise
        """
        token_hash = hashlib.sha256(refresh_token.encode()).hexdigest()
        return self.token_repo.revoke(token_hash)

    def revoke_all_user_tokens(self, user_id: int) -> int:
        """
        Revoke all refresh tokens for a user (logout everywhere).
        
        Args:
            user_id: User's unique identifier
            
        Returns:
            Number of tokens revoked
        """
        return self.token_repo.revoke_all_for_user(user_id)

    def verify_access_token(self, access_token: str) -> Optional[dict]:
        """
        Verify access token and return payload if valid.
        
        Args:
            access_token: JWT access token string
            
        Returns:
            Token payload dict if valid, None otherwise
        """
        try:
            payload = jwt.decode(access_token, SECRET_KEY, algorithms=[ALGORITHM])
            
            # Check token type
            token_type = payload.get("type")
            if token_type != "access":
                return None
            
            return payload
        except JWTError:
            return None

    def rotate_tokens(self, refresh_token: str) -> Optional[Tuple[str, str, dict]]:
        """
        Rotate tokens: verify refresh token and issue new pair.
        
        Args:
            refresh_token: Current refresh token
            
        Returns:
            Tuple of (new_access_token, new_refresh_token, user_info) if successful,
            None otherwise
        """
        # Verify refresh token
        user_info = self.verify_refresh_token(refresh_token)
        if not user_info:
            return None
        
        # Revoke old refresh token
        self.revoke_refresh_token(refresh_token)
        
        # Create new token pair
        new_access_token = self.create_access_token(
            user_info["id"],
            user_info["login"],
            user_info["role"]
        )
        new_refresh_token, _ = self.create_refresh_token(user_info["id"])
        
        return new_access_token, new_refresh_token, user_info
