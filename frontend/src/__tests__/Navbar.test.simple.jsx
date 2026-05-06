import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import Navbar from '../components/Navbar';

// Mock the store
vi.mock('../store/authStore', () => ({
  default: vi.fn()
}));

vi.mock('../store/profileStore', () => ({
  default: vi.fn()
}));

describe('Navbar Component - Simple Test', () => {
  it('renders navigation links correctly', () => {
    // Mock store return values
    const mockStore = {
      isAuthenticated: true,
      role: 'user',
      hasRole: vi.fn(() => true)
    };
    
    vi.mock('../store/authStore', () => ({
      default: () => mockStore
    }));

    // This test just checks that component renders without throwing errors
    expect(() => {
      render(<Navbar />);
    }).not.toThrow();
    
    // Check that basic elements are present
    expect(screen.getByText(/моё здоровье/i)).toBeInTheDocument();
  });
});