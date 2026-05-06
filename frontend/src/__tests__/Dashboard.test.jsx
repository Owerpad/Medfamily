import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import Dashboard from '../pages/Dashboard';
import { useProfileStore } from '../store/profileStore';
import { useAuthStore } from '../store/authStore';
import apiService from '../services/apiService';

// Mock the stores
vi.mock('../store/profileStore', () => ({
  useProfileStore: vi.fn(),
}));

vi.mock('../store/authStore', () => ({
  useAuthStore: vi.fn(),
}));

// Mock the api service
vi.mock('../services/apiService', () => ({
  default: {
    getProfile: vi.fn(),
    getMedications: vi.fn(),
    getReminders: vi.fn(),
  },
}));

describe('Dashboard Component', () => {
  const mockSetProfile = vi.fn();
  const mockSetUser = vi.fn();
  const mockSetIsAuthenticated = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    useProfileStore.mockReturnValue({
      profile: null,
      setProfile: mockSetProfile,
    });
    
    useAuthStore.mockReturnValue({
      user: { id: 1, email: 'test@example.com' },
      setUser: mockSetUser,
      setIsAuthenticated: mockSetIsAuthenticated,
      isAuthenticated: true,
    });
  });

  it('renders dashboard with user info and navigation', async () => {
    const mockProfile = {
      id: 1,
      name: 'Test User',
      email: 'test@example.com',
      familyMembers: [
        { id: 2, name: 'Family Member 1', relation: 'Spouse' },
        { id: 3, name: 'Family Member 2', relation: 'Child' }
      ]
    };
    
    const mockMedications = [
      { id: 1, name: 'Medication 1', dosage: '10mg' },
      { id: 2, name: 'Medication 2', dosage: '20mg' }
    ];
    
    const mockReminders = [
      { id: 1, time: '09:00', medicationId: 1 },
      { id: 2, time: '15:00', medicationId: 2 }
    ];
    
    apiService.getProfile.mockResolvedValueOnce(mockProfile);
    apiService.getMedications.mockResolvedValueOnce(mockMedications);
    apiService.getReminders.mockResolvedValueOnce(mockReminders);

    render(<Dashboard />);
    
    await waitFor(() => {
      expect(screen.getByText(/welcome back/i)).toBeInTheDocument();
      expect(screen.getByText(/test user/i)).toBeInTheDocument();
      expect(screen.getByText(/family member 1/i)).toBeInTheDocument();
      expect(screen.getByText(/medication 1/i)).toBeInTheDocument();
      expect(screen.getByText(/09:00/i)).toBeInTheDocument();
    });
  });

  it('shows loading state while fetching data', () => {
    apiService.getProfile.mockImplementation(() => new Promise(() => {}));
    apiService.getMedications.mockImplementation(() => new Promise(() => {}));
    apiService.getReminders.mockImplementation(() => new Promise(() => {}));

    render(<Dashboard />);
    
    expect(screen.getByText(/loading dashboard/i)).toBeInTheDocument();
  });

  it('handles profile fetch error', async () => {
    apiService.getProfile.mockRejectedValueOnce(new Error('Network error'));
    
    render(<Dashboard />);
    
    await waitFor(() => {
      expect(screen.getByText(/error loading dashboard/i)).toBeInTheDocument();
    });
  });
});