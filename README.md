# MedFamily Project Documentation

## 1. Project Overview

MedFamily is a web application for managing medication schedules for entire families. The application provides a comprehensive solution for tracking medication intake, setting reminders, and managing family health information. The system implements modern security practices including two-factor authentication and role-based access control (RBAC).

## 2. Key Features Implemented

### 2.1 Two-Factor Authentication (2FA)
- **Access and Refresh Token System**: Implements a secure token-based authentication system
- **Token Management**: Access tokens (15 minutes) and refresh tokens (7 days) with proper expiration handling
- **Secure Logout**: Fully secure logout with token revocation

### 2.2 Role-Based Access Control (RBAC)
- **User Roles**: Supports 'user' and 'admin' roles with distinct permissions
- **Access Matrix**: 
  - **User**: Access to own data and family profiles
  - **Admin**: Full access including user management and all system features
- **Admin Registration**: Special PIN code (0000) required for admin registration

### 2.3 Auto-Refresh Functionality
- **Frontend Auto-Refresh**: Automatic token refresh mechanism on the frontend
- **Seamless Experience**: Users don't experience logout due to token expiration

## 3. Tech Stack

### 3.1 Backend Technologies
- **Framework**: FastAPI (0.109.0)
- **Database**: SQLite (with potential PostgreSQL support)
- **ORM**: SQLAlchemy (2.0)
- **Authentication**: JWT tokens with python-jose, passlib for password hashing
- **Validation**: Pydantic (2.5)
- **Testing**: pytest (7.4.3)
- **Security**: bcrypt for password hashing

### 3.2 Frontend Technologies
- **Framework**: React (18)
- **Build Tool**: Vite (5)
- **State Management**: Zustand (4)
- **HTTP Client**: Axios (1.x)
- **Routing**: React Router (6)
- **UI Components**: React Calendar, React Modal

### 3.3 Infrastructure
- **Containerization**: Docker + Docker Compose
- **Web Server**: Nginx for frontend
- **Deployment**: Ready for containerized deployment

## 4. How to Run the Application

### 4.1 Using Docker Compose (Recommended)
```bash
docker-compose up --build
```

After running:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8000
- **Swagger UI**: http://localhost:8000/docs

### 4.2 Local Development

#### Backend Setup
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

#### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

## 5. How to Run Tests

### 5.1 Backend Tests
```bash
cd backend
python -m pytest tests/
```

Or run with specific test runner:
```bash
cd backend
python run_tests.py
```

### 5.2 Frontend Tests
Frontend tests use Vitest with React testing patterns. Tests are typically run via:
```bash
cd frontend
npm test
```

## 6. Project Structure Explanation

```
medfamily/
├── backend/
│   ├── api/                     # API endpoints
│   │   ├── deps.py              # Dependency injection
│   │   └── routes/              # API route handlers
│   │       ├── auth.py          # Authentication endpoints
│   │       └── users.py         # Admin user management
│   ├── services/                # Business logic
│   │   ├── auth_service.py      # Authentication logic
│   │   └── user_service.py      # User management logic
│   ├── repositories/            # Data access layer
│   │   ├── user_repository.py   # User data operations
│   │   └── token_repository.py  # Token management
│   ├── models/                  # Database models
│   │   ├── user.py              # User model
│   │   ├── profile.py           # Family profile model
│   │   ├── medication.py        # Medication model
│   │   ├── reminder.py          # Reminder model
│   │   ├── history.py           # History model
│   │   └── refresh_token.py     # Refresh token model
│   ├── schemas/                 # Pydantic models for validation
│   ├── auth.py                  # Authentication utilities
│   ├── database.py              # Database connection
│   ├── main.py                  # Application entry point
│   ├── permissions.py           # Access control logic
│   ├── requirements.txt         # Python dependencies
│   └── tests/                   # Unit tests
│
├── frontend/
│   ├── src/
│   │   ├── components/          # Reusable UI components
│   │   │   ├── Navbar.jsx       # Navigation bar
│   │   │   ├── ProtectedRoute.jsx # Protected routes
│   │   │   └── AddReminderModal.jsx # Reminder modal
│   │   ├── pages/               # Page components
│   │   │   ├── Login.jsx        # Login page
│   │   │   ├── Register.jsx     # Registration page
│   │   │   ├── Dashboard.jsx    # Main dashboard
│   │   │   ├── CalendarPage.jsx # Calendar view
│   │   │   ├── FamilyPage.jsx   # Family profiles
│   │   │   ├── MedicationsPage.jsx # Medication management
│   │   │   └── AdminPage.jsx    # Admin panel
│   │   ├── services/            # API and utility services
│   │   │   ├── api.js           # Axios configuration with interceptors
│   │   │   └── index.js         # Service exports
│   │   ├── store/               # State management with Zustand
│   │   │   ├── authStore.js     # Authentication state
│   │   │   └── profileStore.js  # Profile state
│   │   ├── App.jsx              # Main application component
│   │   └── main.jsx             # Entry point
│   ├── package.json             # Frontend dependencies
│   ├── vite.config.js           # Vite configuration
│   └── Dockerfile               # Frontend Dockerfile
│
├── docker-compose.yml           # Docker orchestration
└── README.md                    # This documentation file
```

## 7. Known Limitations or Future Improvements

### 7.1 Current Limitations
- **Database Choice**: SQLite is used for development; requires PostgreSQL migration for production
- **Frontend Testing**: Limited frontend test coverage (primarily component testing)
- **Monitoring**: No comprehensive logging or monitoring system
- **User Experience**: Some UI elements require refinement

### 7.2 Future Improvements
- **Production Database**: Migration to PostgreSQL or other enterprise databases
- **Enhanced Testing**: Add more comprehensive frontend and backend tests
- **Authentication Enhancements**: Support for OAuth, password reset functionality
- **UI/UX Improvements**: Better calendar view, mobile responsiveness, and accessibility
- **Notification System**: Push notifications or SMS integration for reminders
- **Analytics Dashboard**: Additional analytics and reporting features
- **Multi-language Support**: Internationalization support
- **API Documentation**: Improve API auto-documentation
- **Performance**: Optimization for larger datasets and concurrent users

## Security Features Implemented

### 7.1 Authentication Security
- Access tokens (15 minute expiration) with secure storage
- Refresh tokens (7 day expiration) with SHA256 hashing before storage
- Token revocation upon logout and session management
- Protection against token replay attacks

### 7.2 Access Control
- RBAC with role-based permissions
- Endpoint-level access control
- Data validation and sanitization
- Session management with secure token handling

## License

MIT

## Contact

- **Project Repository:** GitHub repository
- **Version:** 2.0.0
- **Last Updated:** May 2026