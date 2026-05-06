import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import AddReminderModal from '../components/AddReminderModal';

// Mock the reminder service
vi.mock('../services', () => ({
  reminderService: {
    create: vi.fn()
  }
}));

describe('AddReminderModal Component - Simple Test', () => {
  const mockOnClose = vi.fn();
  const mockOnAdded = vi.fn();
  const mockMedications = [
    { id: 1, name: 'Аспирин' },
    { id: 2, name: 'Витамин C' }
  ];

  const defaultProps = {
    isOpen: true,
    onClose: mockOnClose,
    onAdded: mockOnAdded,
    medications: mockMedications,
    profileId: 1
  };

  it('renders modal without throwing errors', () => {
    expect(() => {
      render(<AddReminderModal {...defaultProps} />);
    }).not.toThrow();
  });

  it('renders modal title correctly', () => {
    render(<AddReminderModal {...defaultProps} />);
    
    expect(screen.getByText('Добавить напоминание')).toBeInTheDocument();
  });

  it('renders medication select dropdown', () => {
    render(<AddReminderModal {...defaultProps} />);
    
    const select = screen.getByLabelText(/лекарство/i);
    expect(select).toBeInTheDocument();
    
    // Check that options are rendered
    expect(screen.getByText('Аспирин')).toBeInTheDocument();
    expect(screen.getByText('Витамин C')).toBeInTheDocument();
  });

  it('handles form submission with validation', () => {
    render(<AddReminderModal {...defaultProps} />);
    
    // Try to submit without filling required fields
    fireEvent.click(screen.getByText('Сохранить'));
    
    // Check that error is shown for required fields
    expect(screen.getByText(/выберите лекарство/i)).toBeInTheDocument();
  });
});