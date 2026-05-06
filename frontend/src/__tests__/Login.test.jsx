import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import Login from '../pages/Login';
import { useAuthStore } from '../store/authStore';
import apiService from '../services/apiService';

// Mock the store
vi.mock('../store/authStore', () => ({
  useAuthStore: vi.fn(),
}));

// Mock the api service
vi.mock('../services/apiService', () => ({
  default: {
    login: vi.fn(),
  },
}));

describe('Login Component', () => {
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

  it('renders login form with email and password inputs', () => {
    render(<Login />);
    
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /login/i })).toBeInTheDocument();
  });

  it('handles form submission with valid credentials', async () => {
    const mockResponse = {
      token: 'mock-token',
      user: { id: 1, email: 'test@example.com' },
    };
    
    apiService.login.mockResolvedValueOnce(mockResponse);

    render(<Login />);
    
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'test@example.com' },
    });
    
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'password123' },
    });
    
    fireEvent.click(screen.getByRole('button', { name: /login/i }));
    
    await waitFor(() => {
      expect(apiService.login).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password123',
      });
      expect(mockSetUser).toHaveBeenCalledWith(mockResponse.user);
    });
  });

  it('shows error message for invalid credentials', async () => {
    apiService.login.mockRejectedValueOnce(new Error('Invalid credentials'));
    
    render(<Login />);
    
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'test@example.com' },
    });
    
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'wrongpassword' },
    });
    
    fireEvent.click(screen.getByRole('button', { name: /login/i }));
    
    await waitFor(() => {
      expect(screen.getByText(/invalid credentials/i)).toBeInTheDocument();
    });
  });
});