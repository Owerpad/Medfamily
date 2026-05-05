from typing import Optional, List
from datetime import datetime
from sqlalchemy.orm import Session

from models.refresh_token import RefreshToken


class RefreshTokenRepository:
    """
    Repository for RefreshToken data access.
    
    Provides methods for managing refresh tokens including:
    - Creating new tokens
    - Validating tokens
    - Revoking tokens (logout)
    - Cleaning up expired tokens
    """

    def __init__(self, db: Session):
        """
        Initialize RefreshTokenRepository with database session.
        
        Args:
            db: SQLAlchemy database session
        """
        self.db = db

    def create(self, user_id: int, token_hash: str, expires_at: datetime) -> RefreshToken:
        """
        Create a new refresh token.
        
        Args:
            user_id: ID of the user
            token_hash: Hashed refresh token value
            expires_at: Token expiration datetime
            
        Returns:
            Created RefreshToken object
        """
        refresh_token = RefreshToken(
            user_id=user_id,
            token_hash=token_hash,
            expires_at=expires_at
        )
        self.db.add(refresh_token)
        self.db.commit()
        self.db.refresh(refresh_token)
        return refresh_token

    def get_by_token(self, token_hash: str) -> Optional[RefreshToken]:
        """
        Get refresh token by its hash.
        
        Only returns valid (non-revoked, non-expired) tokens.
        
        Args:
            token_hash: Hashed refresh token value
            
        Returns:
            RefreshToken object if valid, None otherwise
        """
        now = datetime.utcnow()
        return self.db.query(RefreshToken).filter(
            RefreshToken.token_hash == token_hash,
            RefreshToken.is_revoked == False,
            RefreshToken.expires_at > now
        ).first()

    def revoke(self, token_hash: str) -> bool:
        """
        Revoke a refresh token (logout).
        
        Args:
            token_hash: Hashed refresh token value
            
        Returns:
            True if revoked, False if token not found
        """
        token = self.db.query(RefreshToken).filter(
            RefreshToken.token_hash == token_hash
        ).first()
        
        if not token:
            return False
        
        token.is_revoked = True
        token.revoked_at = datetime.utcnow()
        self.db.commit()
        return True

    def revoke_all_for_user(self, user_id: int) -> int:
        """
        Revoke all refresh tokens for a user (logout everywhere).
        
        Args:
            user_id: ID of the user
            
        Returns:
            Number of tokens revoked
        """
        count = self.db.query(RefreshToken).filter(
            RefreshToken.user_id == user_id,
            RefreshToken.is_revoked == False
        ).update({
            RefreshToken.is_revoked: True,
            RefreshToken.revoked_at: datetime.utcnow()
        })
        self.db.commit()
        return count

    def delete_expired(self) -> int:
        """
        Delete expired refresh tokens from database.
        
        Should be called periodically for cleanup.
        
        Returns:
            Number of tokens deleted
        """
        now = datetime.utcnow()
        count = self.db.query(RefreshToken).filter(
            RefreshToken.expires_at < now
        ).delete()
        self.db.commit()
        return count

    def get_valid_for_user(self, user_id: int) -> List[RefreshToken]:
        """
        Get all valid (non-revoked, non-expired) tokens for a user.
        
        Args:
            user_id: ID of the user
            
        Returns:
            List of valid RefreshToken objects
        """
        now = datetime.utcnow()
        return self.db.query(RefreshToken).filter(
            RefreshToken.user_id == user_id,
            RefreshToken.is_revoked == False,
            RefreshToken.expires_at > now
        ).all()

    def get_active_count_for_user(self, user_id: int) -> int:
        """
        Count active sessions (valid tokens) for a user.
        
        Args:
            user_id: ID of the user
            
        Returns:
            Number of active sessions
        """
        return len(self.get_valid_for_user(user_id))
