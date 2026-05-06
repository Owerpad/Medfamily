import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import Register from '../pages/Register';
import { useAuthStore } from '../store/authStore';
import apiService from '../services/apiService';

// Mock the store
vi.mock('../store/authStore', () => ({
  useAuthStore: vi.fn(),
}));

// Mock the api service
vi.mock('../services/apiService', () => ({
  default: {
    register: vi.fn(),
  },
}));

describe('Register Component', () => {
  const mockSetUser = vi.fn();
  const mockSetIsAuthenticated = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.mockReturnValue({
      setUser: mockSetUser,
      setIsAuthenticated: mockSetIsAuthenticated,
      isAuthenticated: false,
    });
  });

  it('renders registration form with all required fields', () => {
    render(<Register />);
    
    expect(screen.getByLabelText(/name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/confirm password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /register/i })).toBeInTheDocument();
  });

  it('handles successful registration', async () => {
    const mockResponse = {
      token: 'mock-token',
      user: { id: 1, name: 'Test User', email: 'test@example.com' },
    };
    
    apiService.register.mockResolvedValueOnce(mockResponse);

    render(<Register />);
    
    fireEvent.change(screen.getByLabelText(/name/i), {
      target: { value: 'Test User' },
    });
    
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'test@example.com' },
    });
    
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'password123' },
    });
    
    fireEvent.change(screen.getByLabelText(/confirm password/i), {
      target: { value: 'password123' },
    });
    
    fireEvent.click(screen.getByRole('button', { name: /register/i }));
    
    await waitFor(() => {
      expect(apiService.register).toHaveBeenCalledWith({
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123',
      });
      expect(mockSetUser).toHaveBeenCalledWith(mockResponse.user);
    });
  });

  it('shows error for password mismatch', async () => {
    render(<Register />);
    
    fireEvent.change(screen.getByLabelText(/name/i), {
      target: { value: 'Test User' },
    });
    
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'test@example.com' },
    });
    
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'password123' },
    });
    
    fireEvent.change(screen.getByLabelText(/confirm password/i), {
      target: { value: 'differentpassword' },
    });
    
    fireEvent.click(screen.getByRole('button', { name: /register/i }));
    
    await waitFor(() => {
      expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    });
  });
});