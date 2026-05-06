import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import AddReminderModal from '../components/AddReminderModal';

// Mock the reminder service
vi.mock('../services', () => ({
  reminderService: {
    create: vi.fn()
  }
}));

describe('AddReminderModal Component', () => {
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

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders modal with correct title', () => {
    render(<AddReminderModal {...defaultProps} />);
    
    expect(screen.getByText('Добавить напоминание')).toBeInTheDocument();
  });

  it('handles form submission correctly', async () => {
    // Mock successful API response
    vi.mocked(reminderService.create).mockResolvedValue({ data: { id: 1 } });
    
    render(<AddReminderModal {...defaultProps} />);
    
    // Fill out form
    fireEvent.change(screen.getByLabelText(/лекарство/i), { 
      target: { value: '1' } 
    });
    fireEvent.change(screen.getByLabelText(/время приема/i), { 
      target: { value: '09:00' } 
    });
    
    // Submit form
    fireEvent.click(screen.getByText('Сохранить'));
    
    // Check that API was called with correct data
    await waitFor(() => {
      expect(reminderService.create).toHaveBeenCalled();
    });
  });

  it('shows error when form is invalid', async () => {
    render(<AddReminderModal {...defaultProps} />);
    
    // Try to submit without filling required fields
    fireEvent.click(screen.getByText('Сохранить'));
    
    // Check that error is shown
    expect(screen.getByText(/выберите лекарство/i)).toBeInTheDocument();
  });
});