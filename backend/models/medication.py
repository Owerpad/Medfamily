from sqlalchemy import Column, Integer, String
from sqlalchemy.orm import relationship
from database import Base


class Medication(Base):
    __tablename__ = "medications"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)

    reminders = relationship("Reminder", back_populates="medication")
