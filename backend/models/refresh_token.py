from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime

from database import Base


class RefreshToken(Base):
    """
    Refresh token model for managing user sessions.
    
    Refresh tokens are stored in the database to enable:
    - Token revocation (logout)
    - Session management
    - Security audit
    """
    __tablename__ = "refresh_tokens"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    
    # Hash of the refresh token (never store raw token)
    token_hash = Column(String, unique=True, nullable=False, index=True)
    
    # Token expiration time
    expires_at = Column(DateTime, nullable=False)
    
    # Revocation status
    is_revoked = Column(Boolean, default=False, index=True)
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    revoked_at = Column(DateTime, nullable=True)

    # Relationship
    user = relationship("User", back_populates="refresh_tokens")
