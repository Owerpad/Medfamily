import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { useAuthStore } from '../store/authStore';
import ProtectedRoute from '../components/ProtectedRoute';
import { Navigate } from 'react-router-dom';

// Mock the store
vi.mock('../store/authStore', () => ({
  useAuthStore: vi.fn(),
}));

// Mock react-router-dom Navigate component
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    Navigate: vi.fn(() => <div data-testid="navigate-component">Redirect</div>),
  };
});

describe('ProtectedRoute Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders children when user is authenticated', () => {
    useAuthStore.mockReturnValue({
      isAuthenticated: true,
      user: { id: 1, email: 'test@example.com' },
    });
    
    const TestComponent = () => <div data-testid="test-child">Test Content</div>;
    
    render(
      <ProtectedRoute>
        <TestComponent />
      </ProtectedRoute>
    );
    
    expect(screen.getByTestId('test-child')).toBeInTheDocument();
  });

  it('redirects to login when user is not authenticated', () => {
    useAuthStore.mockReturnValue({
      isAuthenticated: false,
      user: null,
    });
    
    const TestComponent = () => <div data-testid="test-child">Test Content</div>;
    
    render(
      <ProtectedRoute>
        <TestComponent />
      </ProtectedRoute>
    );
    
    expect(Navigate).toHaveBeenCalledWith({ to: '/login' }, expect.anything());
  });
});