import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { useAuthStore } from '../store/authStore';
import Navbar from '../components/Navbar';

// Mock the store
vi.mock('../store/authStore', () => ({
  useAuthStore: vi.fn(),
}));

describe('Navbar Component', () => {
  const mockSetUser = vi.fn();
  const mockSetIsAuthenticated = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.mockReturnValue({
      user: { id: 1, name: 'Test User', email: 'test@example.com' },
      setUser: mockSetUser,
      setIsAuthenticated: mockSetIsAuthenticated,
      isAuthenticated: true,
    });
  });

  it('renders navigation links for authenticated user', () => {
    render(<Navbar />);
    
    expect(screen.getByText(/dashboard/i)).toBeInTheDocument();
    expect(screen.getByText(/medications/i)).toBeInTheDocument();
    expect(screen.getByText(/calendar/i)).toBeInTheDocument();
    expect(screen.getByText(/family/i)).toBeInTheDocument();
    expect(screen.getByText(/logout/i)).toBeInTheDocument();
  });

  it('handles logout functionality', async () => {
    render(<Navbar />);
    
    fireEvent.click(screen.getByText(/logout/i));
    
    await waitFor(() => {
      expect(mockSetUser).toHaveBeenCalledWith(null);
      expect(mockSetIsAuthenticated).toHaveBeenCalledWith(false);
    });
  });

  it('renders login link when user is not authenticated', () => {
    useAuthStore.mockReturnValue({
      user: null,
      setUser: mockSetUser,
      setIsAuthenticated: mockSetIsAuthenticated,
      isAuthenticated: false,
    });
    
    render(<Navbar />);
    
    expect(screen.getByText(/login/i)).toBeInTheDocument();
    expect(screen.getByText(/register/i)).toBeInTheDocument();
  });
});