// Test setup for React components
import '@testing-library/jest-dom';
import { configure } from '@testing-library/react';
import { vi } from 'vitest';

// Mock window.location for testing
global.window = {
  ...global.window,
  location: {
    ...global.window.location,
    pathname: '/',
    assign: vi.fn(),
    reload: vi.fn(),
  },
};

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
  writable: true,
});

// Mock API service
const mockApiService = {
  login: vi.fn(),
  register: vi.fn(),
  getProfile: vi.fn(),
  updateProfile: vi.fn(),
  getMedications: vi.fn(),
  createMedication: vi.fn(),
  updateMedication: vi.fn(),
  deleteMedication: vi.fn(),
  getReminders: vi.fn(),
  createReminder: vi.fn(),
  updateReminder: vi.fn(),
  deleteReminder: vi.fn(),
};

// Mock store
const mockStore = {
  useProfileStore: vi.fn(() => ({
    profile: null,
    setProfile: vi.fn(),
    clearProfile: vi.fn(),
  })),
  useAuthStore: vi.fn(() => ({
    user: null,
    setUser: vi.fn(),
    clearUser: vi.fn(),
    isAuthenticated: false,
  })),
};

// Mock the imports
vi.mock('../services/apiService', () => ({
  default: mockApiService,
}));

vi.mock('../store/profileStore', () => ({
  default: mockStore.useProfileStore,
}));

vi.mock('../store/authStore', () => ({
  default: mockStore.useAuthStore,
}));

// Configure testing library
configure({ testIdAttribute: 'data-testid' });