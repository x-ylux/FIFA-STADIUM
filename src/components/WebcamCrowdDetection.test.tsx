import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import WebcamCrowdDetection from './WebcamCrowdDetection';

// Mock navigator.mediaDevices
const mockGetUserMedia = vi.fn().mockResolvedValue({
  getTracks: () => [{ stop: vi.fn() }]
});

Object.defineProperty(global.navigator, 'mediaDevices', {
  value: {
    getUserMedia: mockGetUserMedia,
  },
  writable: true,
});

test('renders WebcamCrowdDetection correctly', () => {
  render(<WebcamCrowdDetection />);
  
  expect(screen.getByText('Live Crowd Detection')).toBeInTheDocument();
  expect(screen.getByText('Enable Camera feed')).toBeInTheDocument();
  expect(screen.getByText('CAMERA OFFLINE')).toBeInTheDocument();
});

test('starts camera successfully', async () => {
  render(<WebcamCrowdDetection />);
  
  const enableButton = screen.getByText('Enable Camera feed');
  fireEvent.click(enableButton);
  
  await waitFor(() => {
    expect(mockGetUserMedia).toHaveBeenCalledWith({ video: true });
  });
  
  expect(screen.getByText('Stop Feed')).toBeInTheDocument();
});
