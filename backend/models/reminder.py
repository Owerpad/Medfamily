from sqlalchemy import Column, Integer, String, ForeignKey, Date
from sqlalchemy.orm import relationship
from database import Base


class Reminder(Base):
    __tablename__ = "reminders"

    id = Column(Integer, primary_key=True, index=True)
    profile_id = Column(Integer, ForeignKey("profiles.id"), nullable=False)
    med_id = Column(Integer, ForeignKey("medications.id"), nullable=False)
    time = Column(String, nullable=False)
    frequency = Column(String, nullable=False)
    start_date = Column(Date, nullable=False)

    profile = relationship("Profile", back_populates="reminders")
    medication = relationship("Medication", back_populates="reminders")
    history = relationship("History", back_populates="reminder", cascade="all, delete-orphan")
