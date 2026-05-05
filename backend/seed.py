from sqlalchemy.orm import Session
from models import Medication, User, UserRole
from auth import get_password_hash

DEFAULT_MEDICATIONS = [
    "Аспирин",
    "Парацетамол",
    "Ибупрофен",
    "Витамин C",
    "Витамин D3",
    "Омепразол",
    "Метформин",
    "Аторвастатин",
    "Амоксициллин",
    "Магний B6",
]


def seed_medications(db: Session):
    """Seed default medications if table is empty."""
    existing_count = db.query(Medication).count()
    if existing_count == 0:
        for med_name in DEFAULT_MEDICATIONS:
            medication = Medication(name=med_name)
            db.add(medication)
        db.commit()
        print(f"Seeded {len(DEFAULT_MEDICATIONS)} medications.")
    else:
        print(f"Medications table already has {existing_count} entries. Skipping seed.")
