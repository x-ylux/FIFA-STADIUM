import React from 'react';
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import StadiumMap from './StadiumMap';
import { Sector } from '../types';

const mockSectors: Sector[] = [
  { id: "S1", name: "North Lower", occupancy: 1200, capacity: 1500, status: "Normal", crowdDensity: "Low", facilitiesAvailable: [], emergencyExits: [] },
  { id: "S2", name: "North Upper", occupancy: 1200, capacity: 1500, status: "Normal", crowdDensity: "Low", facilitiesAvailable: [], emergencyExits: [] },
  { id: "S3", name: "East VIP", occupancy: 1200, capacity: 1500, status: "Normal", crowdDensity: "Low", facilitiesAvailable: [], emergencyExits: [] },
  { id: "S4", name: "South Stand", occupancy: 1200, capacity: 1500, status: "Normal", crowdDensity: "Low", facilitiesAvailable: [], emergencyExits: [] },
  { id: "S5", name: "West Gate", occupancy: 1200, capacity: 1500, status: "Normal", crowdDensity: "Low", facilitiesAvailable: [], emergencyExits: [] },
  { id: "S6", name: "Pitch", occupancy: 1200, capacity: 1500, status: "Normal", crowdDensity: "Low", facilitiesAvailable: [], emergencyExits: [] }
];

test('renders StadiumMap correctly', () => {
  render(
    <StadiumMap 
      sectors={mockSectors} 
      activeAlerts={[]} 
      selectedSectorId={null} 
      onSelectSector={() => {}} 
    />
  );
  
  expect(screen.getByText('Interactive Grounds & Occupancy Map')).toBeInTheDocument();
  expect(screen.getByText('N ▲')).toBeInTheDocument();
});
