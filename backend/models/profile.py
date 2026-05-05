from sqlalchemy import Column, Integer, String, Float, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from database import Base


class Profile(Base):
    __tablename__ = "profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    full_name = Column(String, nullable=False)
    height = Column(Float, nullable=True)
    weight = Column(Float, nullable=True)
    gender = Column(String, nullable=True)
    is_owner = Column(Boolean, default=False)

    user = relationship("User", back_populates="profiles")
    reminders = relationship("Reminder", back_populates="profile", cascade="all, delete-orphan")
    history = relationship("History", back_populates="profile", cascade="all, delete-orphan")
