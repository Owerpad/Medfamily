import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import FamilyPage from '../pages/FamilyPage';
import { useProfileStore } from '../store/profileStore';
import apiService from '../services/apiService';

// Mock the store
vi.mock('../store/profileStore', () => ({
  useProfileStore: vi.fn(),
}));

// Mock the api service
vi.mock('../services/apiService', () => ({
  default: {
    getProfile: vi.fn(),
    updateProfile: vi.fn(),
  },
}));

describe('FamilyPage Component', () => {
  const mockSetProfile = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    useProfileStore.mockReturnValue({
      profile: null,
      setProfile: mockSetProfile,
    });
  });

  it('renders family members list with add button', async () => {
    const mockProfile = {
      id: 1,
      name: 'Test User',
      familyMembers: [
        { id: 2, name: 'Family Member 1', relation: 'Spouse' },
        { id: 3, name: 'Family Member 2', relation: 'Child' }
      ]
    };

    apiService.getProfile.mockResolvedValueOnce(mockProfile);

    render(<FamilyPage />);
    
    await waitFor(() => {
      expect(screen.getByText(/family members/i)).toBeInTheDocument();
      expect(screen.getByText(/family member 1/i)).toBeInTheDocument();
      expect(screen.getByText(/family member 2/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /add family member/i })).toBeInTheDocument();
    });
  });

  it('handles adding a new family member', async () => {
    const mockProfile = {
      id: 1,
      name: 'Test User',
      familyMembers: []
    };

    const mockUpdatedProfile = {
      id: 1,
      name: 'Test User',
      familyMembers: [
        { id: 2, name: 'New Family Member', relation: 'Parent' }
      ]
    };

    apiService.getProfile.mockResolvedValueOnce(mockProfile);
    apiService.updateProfile.mockResolvedValueOnce(mockUpdatedProfile);

    render(<FamilyPage />);
    
    await waitFor(() => {
      fireEvent.click(screen.getByRole('button', { name: /add family member/i }));
    });

    // Mock the alert behavior since it's not part of DOM
    const originalAlert = window.alert;
    window.alert = vi.fn();

    fireEvent.change(screen.getByLabelText(/name/i), {
      target: { value: 'New Family Member' },
    });
    
    fireEvent.change(screen.getByLabelText(/relation/i), {
      target: { value: 'Parent' },
    });
    
    fireEvent.click(screen.getByRole('button', { name: /save/i }));

    window.alert = originalAlert;
    
    await waitFor(() => {
      expect(apiService.updateProfile).toHaveBeenCalled();
    });
  });

  it('handles profile fetch error', async () => {
    apiService.getProfile.mockRejectedValueOnce(new Error('Network error'));
    
    render(<FamilyPage />);
    
    await waitFor(() => {
      expect(screen.getByText(/error loading family data/i)).toBeInTheDocument();
    });
  });
});