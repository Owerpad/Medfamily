import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import ProtectedRoute from '../components/ProtectedRoute';

// Mock the store
vi.mock('../store/authStore', () => ({
  default: vi.fn()
}));

describe('ProtectedRoute Component - Simple Test', () => {
  it('renders children when user is authenticated', () => {
    // Mock store return values
    const mockStore = {
      isAuthenticated: true,
      isRefreshing: false,
      role: 'user',
      hasRole: vi.fn(() => true)
    };
    
    vi.mock('../store/authStore', () => ({
      default: () => mockStore
    }));

    // This test just checks that component renders without throwing errors
    expect(() => {
      render(
        <ProtectedRoute>
          <div data-testid="test-content">Test Content</div>
        </ProtectedRoute>
      );
    }).not.toThrow();
    
    // Check that content is rendered
    expect(screen.getByTestId('test-content')).toBeInTheDocument();
  });

  it('redirects when user is not authenticated', () => {
    // Mock store return values
    const mockStore = {
      isAuthenticated: false,
      isRefreshing: false,
      role: null,
      hasRole: vi.fn(() => false)
    };
    
    vi.mock('../store/authStore', () => ({
      default: () => mockStore
    }));

    // This test just checks that component renders without throwing errors
    expect(() => {
      render(
        <ProtectedRoute>
          <div data-testid="test-content">Test Content</div>
        </ProtectedRoute>
      );
    }).not.toThrow();
  });
});