import React from 'react';
import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import StaffDashboard from './StaffDashboard';
import { Sector, UserSession } from '../types';

const mockSectors: Sector[] = [
  { id: "S1", name: "North Lower", occupancy: 1200, capacity: 1500, status: "Normal", crowdDensity: "Low", facilitiesAvailable: [], emergencyExits: [] },
  { id: "S2", name: "North Upper", occupancy: 1200, capacity: 1500, status: "Normal", crowdDensity: "Low", facilitiesAvailable: [], emergencyExits: [] },
  { id: "S3", name: "East VIP", occupancy: 1200, capacity: 1500, status: "Normal", crowdDensity: "Low", facilitiesAvailable: [], emergencyExits: [] },
  { id: "S4", name: "South Stand", occupancy: 1200, capacity: 1500, status: "Normal", crowdDensity: "Low", facilitiesAvailable: [], emergencyExits: [] },
  { id: "S5", name: "West Gate", occupancy: 1200, capacity: 1500, status: "Normal", crowdDensity: "Low", facilitiesAvailable: [], emergencyExits: [] },
  { id: "S6", name: "Pitch", occupancy: 1200, capacity: 1500, status: "Normal", crowdDensity: "Low", facilitiesAvailable: [], emergencyExits: [] }
];

const mockSession: UserSession = {
  role: 'Security Chief',
  operatorName: 'John Doe',
  operatorId: 'OP_123',
  mfaVerified: true
};

// Mock Recharts to avoid ResizeObserver issues
vi.mock('recharts', () => {
  const OriginalModule = vi.importActual('recharts');
  return {
    ...OriginalModule,
    ResponsiveContainer: ({ children }: any) => <div>{children}</div>,
    AreaChart: () => <div>AreaChart</div>,
    Area: () => <div>Area</div>,
    XAxis: () => <div>XAxis</div>,
    YAxis: () => <div>YAxis</div>,
    Tooltip: () => <div>Tooltip</div>,
    CartesianGrid: () => <div>CartesianGrid</div>,
    LineChart: () => <div>LineChart</div>,
    Line: () => <div>Line</div>,
  };
});

test('renders StaffDashboard correctly', () => {
  render(
    <StaffDashboard 
      session={mockSession} 
      sectors={mockSectors} 
      transports={[]}
      activeAlerts={[]}
      auditLogs={[]}
      ticketStats={{ totalScanned: 100, successful: 95, failed: 5, vipCheckedIn: 10 }}
      selectedSectorId={null}
      onSelectSector={() => {}}
      onRaiseAlert={() => {}}
      onResolveAlert={() => {}}
      onValidateTicket={async () => {}}
      beamedPayload=""
      onSyncOfflineLogs={() => {}}
      onRoleOverride={() => {}}
    />
  );
  
  expect(screen.getByText(/STAFF_OPERATOR/i)).toBeInTheDocument();
  expect(screen.getByText('Total Scanned Tickets')).toBeInTheDocument();
  expect(screen.getByText(/Real-time Safety Alert Dispatch/i)).toBeInTheDocument();
  expect(screen.getByText('Operations GenAI Assistant')).toBeInTheDocument();
});
