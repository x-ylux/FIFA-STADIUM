import React from 'react';
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import FanPortal from './FanPortal';
import { Sector, Transport, SafetyAlert, UserSession } from '../types';

const mockSectors: Sector[] = [
  { id: "S1", name: "North Lower", occupancy: 1200, capacity: 1500, status: "Normal", crowdDensity: "Low", facilitiesAvailable: [], emergencyExits: [] },
  { id: "S2", name: "North Upper", occupancy: 1200, capacity: 1500, status: "Normal", crowdDensity: "Low", facilitiesAvailable: [], emergencyExits: [] },
  { id: "S3", name: "East VIP", occupancy: 1200, capacity: 1500, status: "Normal", crowdDensity: "Low", facilitiesAvailable: [], emergencyExits: [] },
  { id: "S4", name: "South Stand", occupancy: 1200, capacity: 1500, status: "Normal", crowdDensity: "Low", facilitiesAvailable: [], emergencyExits: [] },
  { id: "S5", name: "West Gate", occupancy: 1200, capacity: 1500, status: "Normal", crowdDensity: "Low", facilitiesAvailable: [], emergencyExits: [] },
  { id: "S6", name: "Pitch", occupancy: 1200, capacity: 1500, status: "Normal", crowdDensity: "Low", facilitiesAvailable: [], emergencyExits: [] }
];

const mockTransports: Transport[] = [
  {
    id: "T1",
    type: "Express Rail",
    line: "NJ Transit",
    waitTime: 5,
    availability: "High",
    statusText: "On schedule"
  }
];

const mockSession: UserSession = {
  role: 'Fan',
  operatorName: 'Jane Doe',
  operatorId: 'FAN_123',
  mfaVerified: false
};

test('renders FanPortal correctly', () => {
  render(
    <FanPortal 
      session={mockSession} 
      sectors={mockSectors} 
      transports={mockTransports}
      activeAlerts={[]}
      selectedSectorId={null}
      onSelectSector={() => {}}
      onBeamTicketToStaff={() => {}}
    />
  );
  
  expect(screen.getByText('Multilingual GenAI Assistant')).toBeInTheDocument();
});
