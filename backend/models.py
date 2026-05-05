from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, Date, Boolean, Enum as SQLEnum
from sqlalchemy.orm import relationship
from datetime import datetime
from enum import Enum
from database import Base


class UserRole(str, Enum):
    """User roles for RBAC system."""
    USER = "user"
    ADMIN = "admin"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    login = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(String, default=UserRole.USER.value, nullable=False, index=True)
    
    # Profile fields
    age = Column(Integer, nullable=True)
    gender = Column(String, nullable=True)  # 'male', 'female', 'other'
    height = Column(Float, nullable=True)  # in cm
    weight = Column(Float, nullable=True)  # in kg

    profiles = relationship("Profile", back_populates="user", cascade="all, delete-orphan")
    refresh_tokens = relationship("RefreshToken", back_populates="user", cascade="all, delete-orphan")


class Profile(Base):
    __tablename__ = "profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    full_name = Column(String, nullable=False)
    height = Column(Float, nullable=True)  # in cm
    weight = Column(Float, nullable=True)  # in kg
    gender = Column(String, nullable=True)  # 'male', 'female', 'other'
    is_owner = Column(Boolean, default=False)

    user = relationship("User", back_populates="profiles")
    reminders = relationship("Reminder", back_populates="profile", cascade="all, delete-orphan")
    history = relationship("History", back_populates="profile", cascade="all, delete-orphan")


class Medication(Base):
    __tablename__ = "medications"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)

    reminders = relationship("Reminder", back_populates="medication")


class Reminder(Base):
    __tablename__ = "reminders"

    id = Column(Integer, primary_key=True, index=True)
    profile_id = Column(Integer, ForeignKey("profiles.id"), nullable=False)
    med_id = Column(Integer, ForeignKey("medications.id"), nullable=False)
    time = Column(String, nullable=False)  # HH:MM format
    frequency = Column(String, nullable=False)  # daily, weekly, etc.
    start_date = Column(Date, nullable=False)

    profile = relationship("Profile", back_populates="reminders")
    medication = relationship("Medication", back_populates="reminders")
    history = relationship("History", back_populates="reminder", cascade="all, delete-orphan")


class History(Base):
    __tablename__ = "history"

    id = Column(Integer, primary_key=True, index=True)
    reminder_id = Column(Integer, ForeignKey("reminders.id"), nullable=False)
    profile_id = Column(Integer, ForeignKey("profiles.id"), nullable=False)
    date = Column(Date, nullable=False)
    status = Column(String, default="completed")  # completed, skipped

    reminder = relationship("Reminder", back_populates="history")
    profile = relationship("Profile", back_populates="history")
