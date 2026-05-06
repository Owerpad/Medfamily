# Frontend Testing Documentation

This directory contains comprehensive tests for the MedFamily frontend application, covering React components, user flows, and API integration.

## Test Structure

### Component Tests
- `Login.test.jsx` - Tests login form functionality, validation, and authentication flow
- `Register.test.jsx` - Tests registration form functionality, validation, and user creation
- `Dashboard.test.jsx` - Tests dashboard page rendering, data fetching, and error handling
- `FamilyPage.test.jsx` - Tests family member management functionality
- `Navbar.test.jsx` - Tests navigation bar components and authentication state handling
- `ProtectedRoute.test.jsx` - Tests protected route component for authentication checks

### User Flow Tests
- `userFlows.test.jsx` - Comprehensive tests for end-to-end user authentication and navigation flows

## Testing Coverage

### Authentication Flows
- User registration with form validation
- User login with error handling
- Session management and authentication state
- Redirect behavior for unauthenticated users

### User Interface
- Component rendering and state management
- Form validation and user input handling
- Navigation between application pages
- Protected route behavior

### Data Management
- Profile data fetching and display
- Family member management
- Medication and reminder data handling
- Error states and loading indicators

### API Integration
- Mocked API service calls for testing
- Data validation and transformation
- Error handling for API failures
- Loading states during data fetching

## Running Tests

Tests can be run using the following commands:

```bash
# Run all tests
npm test

# Run tests with coverage
npm test -- --coverage

# Run specific test file
npm test src/__tests__/Login.test.jsx
```

All tests use Vitest and React Testing Library with proper mocking of external dependencies.