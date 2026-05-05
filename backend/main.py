from fastapi import FastAPI, Depends, HTTPException, status, APIRouter
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from datetime import timedelta, date
from typing import List, Optional

from database import engine, get_db, Base, SessionLocal
from models import User, Profile, Medication, Reminder, History, UserRole
from schemas import (
    UserCreate, UserResponse, UserRoleSchema,
    ProfileCreate, ProfileUpdate, ProfileSchema,
    MedicationCreate, MedicationSchema,
    ReminderCreate, ReminderUpdate, ReminderSchema,
    DailyLogCheck, DailyLogItem, HistoryEntry
)
from auth import get_password_hash, verify_password, ACCESS_TOKEN_EXPIRE_MINUTES
from permissions import get_current_user_from_token, require_role, require_permission, Permission, ROLE_PERMISSIONS
from seed import seed_medications

# Import new architecture routers
from api.routes import auth_router, users_router

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="My Health API", version="2.0.0")

# Create router with /api prefix
api_router = APIRouter(prefix="/api")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include new architecture routers
app.include_router(auth_router, prefix="/api")
app.include_router(users_router, prefix="/api")  # Routes are /admin/users, /admin/users/{id}, etc.


# Seed medications on startup
@api_router.on_event("startup")
def startup_event():
    db = SessionLocal()
    try:
        seed_medications(db)
    finally:
        db.close()


# ============== LEGACY PROFILE ENDPOINTS ==============

@api_router.get("/profiles", response_model=List[ProfileSchema])
def get_profiles(
    current_user: User = Depends(get_current_user_from_token),
    db: Session = Depends(get_db),
    _: str = Depends(require_permission(Permission.PROFILES_READ))
):
    """Get all profiles for the current user's family."""
    profiles = db.query(Profile).filter(Profile.user_id == current_user.id).all()
    return profiles


@api_router.post("/profiles", response_model=ProfileSchema, status_code=status.HTTP_201_CREATED)
def create_profile(
    profile_data: ProfileCreate,
    current_user: User = Depends(get_current_user_from_token),
    db: Session = Depends(get_db),
    _: str = Depends(require_permission(Permission.PROFILES_CREATE))
):
    """Add a new family member profile."""
    new_profile = Profile(
        user_id=current_user.id,
        full_name=profile_data.full_name,
        height=profile_data.height,
        weight=profile_data.weight,
        gender=profile_data.gender,
        is_owner=False
    )
    db.add(new_profile)
    db.commit()
    db.refresh(new_profile)
    return new_profile


@api_router.put("/profiles/{profile_id}", response_model=ProfileSchema)
def update_profile(
    profile_id: int,
    profile_data: ProfileUpdate,
    current_user: User = Depends(get_current_user_from_token),
    db: Session = Depends(get_db),
    _: str = Depends(require_permission(Permission.PROFILES_UPDATE))
):
    """Update a profile."""
    # Admin can edit any profile, regular users can only edit their own profiles
    if current_user.role == UserRole.ADMIN.value:
        profile = db.query(Profile).filter(Profile.id == profile_id).first()
    else:
        profile = db.query(Profile).filter(
            Profile.id == profile_id,
            Profile.user_id == current_user.id
        ).first()
    
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    # Update fields
    update_data = profile_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(profile, field, value)

    db.commit()
    db.refresh(profile)
    return profile


@api_router.delete("/profiles/{profile_id}")
def delete_profile(
    profile_id: int,
    current_user: User = Depends(get_current_user_from_token),
    db: Session = Depends(get_db),
    _: str = Depends(require_permission(Permission.PROFILES_DELETE))
):
    """Delete a profile."""
    # Admin can delete any profile, regular users can only delete their own profiles
    if current_user.role == UserRole.ADMIN.value:
        profile = db.query(Profile).filter(Profile.id == profile_id).first()
    else:
        profile = db.query(Profile).filter(
            Profile.id == profile_id,
            Profile.user_id == current_user.id
        ).first()
    
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    if profile.is_owner:
        raise HTTPException(status_code=400, detail="Cannot delete owner profile")

    db.delete(profile)
    db.commit()
    return {"message": "Profile deleted successfully"}


# ============== MEDICATION ENDPOINTS ==============

@api_router.get("/medications", response_model=List[MedicationSchema])
def get_medications(
    db: Session = Depends(get_db),
    _: str = Depends(require_permission(Permission.MEDICATIONS_READ))
):
    """Get all medications from the shared directory."""
    medications = db.query(Medication).order_by(Medication.name).all()
    return medications


@api_router.post("/medications", response_model=MedicationSchema, status_code=status.HTTP_201_CREATED)
def create_medication(
    med_data: MedicationCreate,
    db: Session = Depends(get_db),
    _: str = Depends(require_permission(Permission.MEDICATIONS_CREATE))
):
    """Add a new medication to the shared directory (Admin only)."""
    # Check if already exists
    existing = db.query(Medication).filter(
        Medication.name.ilike(med_data.name)
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Medication already exists")

    new_med = Medication(name=med_data.name)
    db.add(new_med)
    db.commit()
    db.refresh(new_med)
    return new_med


@api_router.delete("/medications/{med_id}")
def delete_medication(
    med_id: int,
    db: Session = Depends(get_db),
    _: str = Depends(require_permission(Permission.MEDICATIONS_DELETE))
):
    """Delete a medication if not used in active reminders (Admin only)."""
    medication = db.query(Medication).filter(Medication.id == med_id).first()
    if not medication:
        raise HTTPException(status_code=404, detail="Medication not found")

    # Check if used in any reminders
    used = db.query(Reminder).filter(Reminder.med_id == med_id).first()
    if used:
        raise HTTPException(
            status_code=400,
            detail="Cannot delete medication used in active reminders"
        )

    db.delete(medication)
    db.commit()
    return {"message": "Medication deleted successfully"}


# ============== REMINDER ENDPOINTS ==============

@api_router.get("/reminders", response_model=List[ReminderSchema])
def get_reminders(
    profile_id: Optional[int] = None,
    current_user: User = Depends(get_current_user_from_token),
    db: Session = Depends(get_db),
    _: str = Depends(require_permission(Permission.REMINDERS_READ))
):
    """Get reminders for a specific profile."""
    query = db.query(Reminder, Medication.name.label("medication_name")).join(
        Medication, Reminder.med_id == Medication.id
    )

    if profile_id:
        # Verify profile belongs to user (admin can view any profile's reminders)
        if current_user.role == UserRole.ADMIN.value:
            profile = db.query(Profile).filter(Profile.id == profile_id).first()
        else:
            profile = db.query(Profile).filter(
                Profile.id == profile_id,
                Profile.user_id == current_user.id
            ).first()
        if not profile:
            raise HTTPException(status_code=404, detail="Profile not found")
        query = query.filter(Reminder.profile_id == profile_id)
    else:
        # Get all profiles for user (admin gets all profiles)
        if current_user.role == UserRole.ADMIN.value:
            profile_ids = [p.id for p in db.query(Profile).all()]
        else:
            profile_ids = [p.id for p in db.query(Profile).filter(Profile.user_id == current_user.id).all()]
        query = query.filter(Reminder.profile_id.in_(profile_ids))

    reminders = query.all()

    # Convert to response format
    result = []
    for reminder, med_name in reminders:
        reminder_dict = {
            "id": reminder.id,
            "profile_id": reminder.profile_id,
            "med_id": reminder.med_id,
            "time": reminder.time,
            "frequency": reminder.frequency,
            "start_date": reminder.start_date,
            "medication_name": med_name
        }
        result.append(reminder_dict)

    return result


@api_router.post("/reminders", response_model=ReminderSchema, status_code=status.HTTP_201_CREATED)
def create_reminder(
    reminder_data: ReminderCreate,
    current_user: User = Depends(get_current_user_from_token),
    db: Session = Depends(get_db),
    _: str = Depends(require_permission(Permission.REMINDERS_CREATE))
):
    """Create a new reminder."""
    # Verify profile belongs to user
    profile = db.query(Profile).filter(
        Profile.id == reminder_data.profile_id,
        Profile.user_id == current_user.id
    ).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    # Verify medication exists
    medication = db.query(Medication).filter(Medication.id == reminder_data.med_id).first()
    if not medication:
        raise HTTPException(status_code=404, detail="Medication not found")

    new_reminder = Reminder(**reminder_data.model_dump())
    db.add(new_reminder)
    db.commit()
    db.refresh(new_reminder)

    return ReminderSchema(
        id=new_reminder.id,
        profile_id=new_reminder.profile_id,
        med_id=new_reminder.med_id,
        time=new_reminder.time,
        frequency=new_reminder.frequency,
        start_date=new_reminder.start_date,
        medication_name=medication.name
    )


@api_router.put("/reminders/{reminder_id}", response_model=ReminderSchema)
def update_reminder(
    reminder_id: int,
    reminder_data: ReminderUpdate,
    current_user: User = Depends(get_current_user_from_token),
    db: Session = Depends(get_db),
    _: str = Depends(require_permission(Permission.REMINDERS_UPDATE))
):
    """Update a reminder."""
    # Admin can update any reminder, regular users can only update their own
    if current_user.role == UserRole.ADMIN.value:
        reminder = db.query(Reminder).filter(Reminder.id == reminder_id).first()
    else:
        reminder = db.query(Reminder).filter(
            Reminder.id == reminder_id,
            Reminder.profile_id.in_(
                db.query(Profile.id).filter(Profile.user_id == current_user.id)
            )
        ).first()
    
    if not reminder:
        raise HTTPException(status_code=404, detail="Reminder not found")

    update_data = reminder_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(reminder, field, value)

    db.commit()
    db.refresh(reminder)

    medication = db.query(Medication).filter(Medication.id == reminder.med_id).first()
    return ReminderSchema(
        id=reminder.id,
        profile_id=reminder.profile_id,
        med_id=reminder.med_id,
        time=reminder.time,
        frequency=reminder.frequency,
        start_date=reminder.start_date,
        medication_name=medication.name
    )


@api_router.delete("/reminders/{reminder_id}")
def delete_reminder(
    reminder_id: int,
    current_user: User = Depends(get_current_user_from_token),
    db: Session = Depends(get_db),
    _: str = Depends(require_permission(Permission.REMINDERS_DELETE))
):
    """Delete a reminder."""
    # Admin can delete any reminder, regular users can only delete their own
    if current_user.role == UserRole.ADMIN.value:
        reminder = db.query(Reminder).filter(Reminder.id == reminder_id).first()
    else:
        reminder = db.query(Reminder).filter(
            Reminder.id == reminder_id,
            Reminder.profile_id.in_(
                db.query(Profile.id).filter(Profile.user_id == current_user.id)
            )
        ).first()
    
    if not reminder:
        raise HTTPException(status_code=404, detail="Reminder not found")

    db.delete(reminder)
    db.commit()
    return {"message": "Reminder deleted successfully"}


# ============== DAILY LOG / HISTORY ENDPOINTS ==============

@api_router.get("/daily-log", response_model=List[DailyLogItem])
def get_daily_log(
    profile_id: int,
    date_str: str,
    current_user: User = Depends(get_current_user_from_token),
    db: Session = Depends(get_db),
    _: str = Depends(require_permission(Permission.HISTORY_READ))
):
    """Get daily log for a specific profile and date."""
    try:
        target_date = date.fromisoformat(date_str)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")

    # Verify profile belongs to user (admin can view any profile)
    if current_user.role == UserRole.ADMIN.value:
        profile = db.query(Profile).filter(Profile.id == profile_id).first()
    else:
        profile = db.query(Profile).filter(
            Profile.id == profile_id,
            Profile.user_id == current_user.id
        ).first()
    
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    # Get reminders for this profile
    reminders = db.query(Reminder, Medication.name.label("medication_name")).join(
        Medication, Reminder.med_id == Medication.id
    ).filter(Reminder.profile_id == profile_id).all()

    # Get history for this date
    history_entries = db.query(History).filter(
        History.profile_id == profile_id,
        History.date == target_date
    ).all()
    completed_ids = {h.reminder_id for h in history_entries}

    # Filter reminders by frequency
    from datetime import timedelta
    def should_show_reminder(reminder, target_date):
        """Check if reminder should be shown on target date based on frequency."""
        # Reminder must have started by target_date
        if reminder.start_date > target_date:
            return False

        days_since_start = (target_date - reminder.start_date).days

        if reminder.frequency == "daily":
            return True
        elif reminder.frequency == "weekly":
            # Show only on the same weekday as start_date
            return days_since_start % 7 == 0
        elif reminder.frequency == "as_needed":
            # Show only on the start date
            return days_since_start == 0
        else:
            # Default to daily for unknown frequencies
            return True

    # Build response
    result = []
    for reminder, med_name in reminders:
        if should_show_reminder(reminder, target_date):
            result.append(DailyLogItem(
                id=reminder.id,
                reminder_id=reminder.id,
                medication_name=med_name,
                time=reminder.time,
                is_completed=reminder.id in completed_ids
            ))

    return result


@api_router.post("/daily-log/check", response_model=HistoryEntry)
def check_daily_log(
    log_data: DailyLogCheck,
    current_user: User = Depends(get_current_user_from_token),
    db: Session = Depends(get_db),
    _: str = Depends(require_permission(Permission.HISTORY_CREATE))
):
    """Mark a medication as taken (create history entry)."""
    # Verify profile belongs to user (admin can mark for any profile)
    if current_user.role == UserRole.ADMIN.value:
        profile = db.query(Profile).filter(Profile.id == log_data.profile_id).first()
    else:
        profile = db.query(Profile).filter(
            Profile.id == log_data.profile_id,
            Profile.user_id == current_user.id
        ).first()
    
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    # Check if already exists
    existing = db.query(History).filter(
        History.reminder_id == log_data.reminder_id,
        History.date == log_data.date
    ).first()

    if existing:
        # Update existing
        existing.status = log_data.status
        db.commit()
        db.refresh(existing)
        return HistoryEntry(
            id=existing.id,
            reminder_id=existing.reminder_id,
            profile_id=existing.profile_id,
            date=existing.date,
            status=existing.status
        )
    else:
        # Create new
        new_history = History(
            reminder_id=log_data.reminder_id,
            profile_id=log_data.profile_id,
            date=log_data.date,
            status=log_data.status
        )
        db.add(new_history)
        db.commit()
        db.refresh(new_history)
        return HistoryEntry(
            id=new_history.id,
            reminder_id=new_history.reminder_id,
            profile_id=new_history.profile_id,
            date=new_history.date,
            status=new_history.status
        )


@api_router.get("/history", response_model=List[HistoryEntry])
def get_history(
    profile_id: int,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    current_user: User = Depends(get_current_user_from_token),
    db: Session = Depends(get_db),
    _: str = Depends(require_permission(Permission.HISTORY_READ))
):
    """Get history entries for a profile."""
    # Verify profile belongs to user (admin can view any profile's history)
    if current_user.role == UserRole.ADMIN.value:
        profile = db.query(Profile).filter(Profile.id == profile_id).first()
    else:
        profile = db.query(Profile).filter(
            Profile.id == profile_id,
            Profile.user_id == current_user.id
        ).first()
    
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    query = db.query(History).filter(History.profile_id == profile_id)

    if start_date:
        try:
            query = query.filter(History.date >= date.fromisoformat(start_date))
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid start_date format")

    if end_date:
        try:
            query = query.filter(History.date <= date.fromisoformat(end_date))
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid end_date format")

    return query.all()


# Health check
@api_router.get("/health")
def health_check():
    return {"status": "ok"}


# Include router with /api prefix
app.include_router(api_router)

# Import SessionLocal for startup event
from database import SessionLocal
