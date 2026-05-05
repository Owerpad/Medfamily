# models/__init__.py
# Import all models to ensure they are registered with Base.metadata

from .user import User, UserRole  # UserRole exported from user.py
from .profile import Profile
from .medication import Medication
from .reminder import Reminder
from .history import History
from .refresh_token import RefreshToken

# Export all models
__all__ = [
    "User",
    "UserRole",
    "Profile",
    "Medication",
    "Reminder",
    "History",
    "RefreshToken",
]
