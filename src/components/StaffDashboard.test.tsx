import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { expect, test, vi, describe, beforeEach } from 'vitest';
import StaffDashboard from './StaffDashboard';
import { Sector, UserSession, Transport, SafetyAlert, AuditLog } from '../types';

const mockSectors: Sector[] = [
  { id: "S1", name: "North Lower", occupancy: 1200, capacity: 1500, status: "Normal", crowdDensity: "Low", facilitiesAvailable: ["Restrooms", "Concessions"], emergencyExits: ["Gate A", "Gate B"] },
  { id: "S2", name: "North Upper", occupancy: 1400, capacity: 1500, status: "Normal", crowdDensity: "High", facilitiesAvailable: ["Concessions"], emergencyExits: ["Gate C"] }
];

const mockTransports: Transport[] = [
  { id: "T1", type: "Express Rail", line: "NJ Transit", waitTime: 5, availability: "High", statusText: "On schedule" }
];

const mockAlerts: SafetyAlert[] = [
  { id: "A1", severity: "Warning", sectorId: "S1", message: "Heavy congestion near concessions", status: "Active", timestamp: new Date().toISOString(), operatorId: "OP_123" }
];

const mockAuditLogs: AuditLog[] = [
  { id: "L1", timestamp: new Date().toISOString(), event: "TICKET_VALIDATION", details: "Ticket TKT-123 validated successfully", operator: "John Doe", role: "Security Chief", encryptedPayload: "464946415f544553545f5041594c4f4144", integrityHash: "abcd" }
];

const chiefSession: UserSession = {
  role: 'Security Chief',
  operatorName: 'John Doe',
  operatorId: 'OP_123',
  mfaVerified: true
};

const volunteerSession: UserSession = {
  role: 'Volunteer',
  operatorName: 'Jane Smith',
  operatorId: 'OP_456',
  mfaVerified: true
};

// Mock Recharts to avoid layout issues in tests
vi.mock('recharts', () => {
  return {
    ResponsiveContainer: ({ children }: any) => <div>{children}</div>,
    AreaChart: ({ children }: any) => <svg>{children}</svg>,
    Area: () => <g>Area</g>,
    XAxis: () => <g>XAxis</g>,
    YAxis: () => <g>YAxis</g>,
    Tooltip: () => <g>Tooltip</g>,
    CartesianGrid: () => <g>CartesianGrid</g>,
    LineChart: ({ children }: any) => <svg>{children}</svg>,
    Line: () => <g>Line</g>,
  };
});

describe('StaffDashboard Component', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  test('renders StaffDashboard with core widgets and telemetry data', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch').mockImplementation(() =>
      Promise.resolve({
        json: () => Promise.resolve({
          throughput: 1500,
          latency: 20,
          errorRate: 0.02,
          uptime: 180,
          connectionCount: 600,
          cpuUsage: 15.5,
          nodeStatus: "HEALTHY",
          apiVersions: { auth: "OAuth2.0-MFA", gateway: "E2EE-gRPC" }
        })
      } as any)
    );

    await act(async () => {
      render(
        <StaffDashboard 
          session={chiefSession} 
          sectors={mockSectors} 
          transports={mockTransports}
          activeAlerts={mockAlerts}
          auditLogs={mockAuditLogs}
          ticketStats={{ totalScanned: 100, successful: 95, failed: 5, vipCheckedIn: 10 }}
          selectedSectorId={null}
          onSelectSector={vi.fn()}
          onRaiseAlert={vi.fn()}
          onResolveAlert={vi.fn()}
          onValidateTicket={vi.fn().mockResolvedValue({ success: true })}
          beamedPayload=""
          onSyncOfflineLogs={vi.fn()}
          onRoleOverride={vi.fn()}
        />
      );
    });

    expect(screen.getByText(/STAFF_OPERATOR: John Doe/i)).toBeInTheDocument();
    expect(screen.getByText(/Security Chief Clearance/i)).toBeInTheDocument();
    expect(screen.getByText('Total Scanned Tickets')).toBeInTheDocument();
    expect(screen.getByText('100')).toBeInTheDocument();
    expect(screen.getByText('95')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('Ops Copilot (AI Triage)')).toBeInTheDocument();
  });

  test('toggles online and offline synchronization modes', async () => {
    const onSyncOfflineLogsMock = vi.fn();
    
    render(
      <StaffDashboard 
        session={chiefSession} 
        sectors={mockSectors} 
        transports={mockTransports}
        activeAlerts={mockAlerts}
        auditLogs={mockAuditLogs}
        ticketStats={{ totalScanned: 100, successful: 95, failed: 5, vipCheckedIn: 10 }}
        selectedSectorId={null}
        onSelectSector={vi.fn()}
        onRaiseAlert={vi.fn()}
        onResolveAlert={vi.fn()}
        onValidateTicket={vi.fn()}
        beamedPayload=""
        onSyncOfflineLogs={onSyncOfflineLogsMock}
        onRoleOverride={vi.fn()}
      />
    );

    const toggleBtn = screen.getByText(/ONLINE \(Cloud Sync Connected\)/i);
    expect(toggleBtn).toBeInTheDocument();

    // Toggle offline
    fireEvent.click(toggleBtn);
    expect(screen.getByText(/OFFLINE \(Local Queue Active\)/i)).toBeInTheDocument();

    // Toggle back to online should not sync anything since queue is empty
    fireEvent.click(screen.getByText(/OFFLINE \(Local Queue Active\)/i));
    expect(onSyncOfflineLogsMock).not.toHaveBeenCalled();
  });

  test('role-based alert dispatching: Security Chief has Critical order clearance', async () => {
    const onRaiseAlertMock = vi.fn();
    
    const { container } = render(
      <StaffDashboard 
        session={chiefSession} 
        sectors={mockSectors} 
        transports={mockTransports}
        activeAlerts={mockAlerts}
        auditLogs={mockAuditLogs}
        ticketStats={{ totalScanned: 100, successful: 95, failed: 5, vipCheckedIn: 10 }}
        selectedSectorId={null}
        onSelectSector={vi.fn()}
        onRaiseAlert={onRaiseAlertMock}
        onResolveAlert={vi.fn()}
        onValidateTicket={vi.fn()}
        beamedPayload=""
        onSyncOfflineLogs={vi.fn()}
        onRoleOverride={vi.fn()}
      />
    );

    // Fill the message
    const alertTextarea = screen.getByPlaceholderText(/Crowd congestion detected/i);
    fireEvent.change(alertTextarea, { target: { value: "Evacuate sector A!" } });

    // Change severity select to Critical
    const selects = container.querySelectorAll('select');
    const severitySelect = selects[0];
    fireEvent.change(severitySelect, { target: { value: "Critical" } });

    // Submit
    const dispatchBtn = screen.getByText('Broadcast Active Incident Alert');
    fireEvent.click(dispatchBtn);

    expect(onRaiseAlertMock).toHaveBeenCalledWith({
      severity: "Critical",
      sectorId: "S1",
      message: "Evacuate sector A!"
    });
    expect(screen.getByText(/Success: Critical alert dispatched/i)).toBeInTheDocument();
  });

  test('role-based alert dispatching: Volunteer is denied Critical order clearance', async () => {
    const onRaiseAlertMock = vi.fn();
    
    const { container } = render(
      <StaffDashboard 
        session={volunteerSession} 
        sectors={mockSectors} 
        transports={mockTransports}
        activeAlerts={mockAlerts}
        auditLogs={mockAuditLogs}
        ticketStats={{ totalScanned: 100, successful: 95, failed: 5, vipCheckedIn: 10 }}
        selectedSectorId={null}
        onSelectSector={vi.fn()}
        onRaiseAlert={onRaiseAlertMock}
        onResolveAlert={vi.fn()}
        onValidateTicket={vi.fn()}
        beamedPayload=""
        onSyncOfflineLogs={vi.fn()}
        onRoleOverride={vi.fn()}
      />
    );

    // Fill message
    const alertTextarea = screen.getByPlaceholderText(/Crowd congestion detected/i);
    fireEvent.change(alertTextarea, { target: { value: "Evacuate sector B immediately!" } });

    // Change severity select to Critical
    const selects = container.querySelectorAll('select');
    const severitySelect = selects[0];
    fireEvent.change(severitySelect, { target: { value: "Critical" } });

    // Submit
    const dispatchBtn = screen.getByText('Broadcast Active Incident Alert');
    fireEvent.click(dispatchBtn);

    expect(onRaiseAlertMock).not.toHaveBeenCalled();
    expect(screen.getByText(/Action Denied: Only the Security Chief has clearance/i)).toBeInTheDocument();
  });

  test('validates ticket online successfully', async () => {
    const onValidateTicketMock = vi.fn().mockResolvedValue({
      success: true,
      decryptedTicket: {
        ticketId: "TKT-999",
        holderName: "Test Fan",
        isVip: true,
        gateId: "NORTH-GATE-A"
      },
      message: "Access Granted"
    });

    render(
      <StaffDashboard 
        session={chiefSession} 
        sectors={mockSectors} 
        transports={mockTransports}
        activeAlerts={mockAlerts}
        auditLogs={mockAuditLogs}
        ticketStats={{ totalScanned: 100, successful: 95, failed: 5, vipCheckedIn: 10 }}
        selectedSectorId={null}
        onSelectSector={vi.fn()}
        onRaiseAlert={vi.fn()}
        onResolveAlert={vi.fn()}
        onValidateTicket={onValidateTicketMock}
        beamedPayload=""
        onSyncOfflineLogs={vi.fn()}
        onRoleOverride={vi.fn()}
      />
    );

    const input = screen.getByPlaceholderText(/Paste hexadecimal stream/i);
    fireEvent.change(input, { target: { value: "464946415f54455354" } });

    const validateBtn = screen.getByText(/Decrypt & Validate Gate Ticket/i);
    fireEvent.click(validateBtn);

    // Wait for simulate scan delay
    await screen.findByText(/Decryption validated securely/i, {}, { timeout: 3000 });
    expect(onValidateTicketMock).toHaveBeenCalledWith("464946415f54455354");
    expect(screen.getByText(/Test Fan/i)).toBeInTheDocument();
  });

  test('validates ticket in offline mode (local queue)', async () => {
    render(
      <StaffDashboard 
        session={chiefSession} 
        sectors={mockSectors} 
        transports={mockTransports}
        activeAlerts={mockAlerts}
        auditLogs={mockAuditLogs}
        ticketStats={{ totalScanned: 100, successful: 95, failed: 5, vipCheckedIn: 10 }}
        selectedSectorId={null}
        onSelectSector={vi.fn()}
        onRaiseAlert={vi.fn()}
        onResolveAlert={vi.fn()}
        onValidateTicket={vi.fn()}
        beamedPayload=""
        onSyncOfflineLogs={vi.fn()}
        onRoleOverride={vi.fn()}
      />
    );

    // Toggle offline
    fireEvent.click(screen.getByText(/ONLINE \(Cloud Sync Connected\)/i));

    const input = screen.getByPlaceholderText(/Paste hexadecimal stream/i);
    fireEvent.change(input, { target: { value: "ABCDEF" } });

    const validateBtn = screen.getByText(/Decrypt & Validate Gate Ticket/i);
    fireEvent.click(validateBtn);

    await screen.findByText(/Offline Synced Bearer/i, {}, { timeout: 3000 });
    expect(screen.getByText(/1 queued/i)).toBeInTheDocument();
  });

  test('submits query to Ops Copilot successfully', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch').mockImplementation(() =>
      Promise.resolve({
        json: () => Promise.resolve({ success: true, reply: "Copilot Response: Redirecting fans to North Gate." })
      } as any)
    );

    render(
      <StaffDashboard 
        session={chiefSession} 
        sectors={mockSectors} 
        transports={mockTransports}
        activeAlerts={mockAlerts}
        auditLogs={mockAuditLogs}
        ticketStats={{ totalScanned: 100, successful: 95, failed: 5, vipCheckedIn: 10 }}
        selectedSectorId={null}
        onSelectSector={vi.fn()}
        onRaiseAlert={vi.fn()}
        onResolveAlert={vi.fn()}
        onValidateTicket={vi.fn()}
        beamedPayload=""
        onSyncOfflineLogs={vi.fn()}
        onRoleOverride={vi.fn()}
      />
    );

    const input = screen.getByPlaceholderText('Ask Ops Copilot...');
    fireEvent.change(input, { target: { value: "Where is the bottleneck?" } });

    const submitBtn = screen.getByRole('button', { name: 'Send to Ops Copilot' }); // Submit button has Send icon, no text label
    fireEvent.submit(submitBtn);

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalled();
    });

    expect(screen.getByText(/Redirecting fans to North Gate/i)).toBeInTheDocument();
  });

  test('submits query to GenAI Assistant successfully', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch').mockImplementation(() =>
      Promise.resolve({
        json: () => Promise.resolve({ success: true, text: "GenAI Response: Sector S2 capacity is high." })
      } as any)
    );

    render(
      <StaffDashboard 
        session={chiefSession} 
        sectors={mockSectors} 
        transports={mockTransports}
        activeAlerts={mockAlerts}
        auditLogs={mockAuditLogs}
        ticketStats={{ totalScanned: 100, successful: 95, failed: 5, vipCheckedIn: 10 }}
        selectedSectorId={null}
        onSelectSector={vi.fn()}
        onRaiseAlert={vi.fn()}
        onResolveAlert={vi.fn()}
        onValidateTicket={vi.fn()}
        beamedPayload=""
        onSyncOfflineLogs={vi.fn()}
        onRoleOverride={vi.fn()}
      />
    );

    const input = screen.getByPlaceholderText('Type operational query...');
    fireEvent.change(input, { target: { value: "Analyze current capacity" } });

    fireEvent.submit(input);

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalled();
    });

    expect(screen.getByText(/Sector S2 capacity is high/i)).toBeInTheDocument();
  });

  test('decrypts audit logs and exports audit register', async () => {
    const originalCreateElement = document.createElement.bind(document);
    const clickMock = vi.fn();
    const linkMock = originalCreateElement('a');
    linkMock.click = clickMock;

    const createElementSpy = vi.spyOn(document, 'createElement').mockImplementation((tagName) => {
      if (tagName === 'a') return linkMock;
      return originalCreateElement(tagName);
    });

    render(
      <StaffDashboard 
        session={chiefSession} 
        sectors={mockSectors} 
        transports={mockTransports}
        activeAlerts={mockAlerts}
        auditLogs={mockAuditLogs}
        ticketStats={{ totalScanned: 100, successful: 95, failed: 5, vipCheckedIn: 10 }}
        selectedSectorId={null}
        onSelectSector={vi.fn()}
        onRaiseAlert={vi.fn()}
        onResolveAlert={vi.fn()}
        onValidateTicket={vi.fn()}
        beamedPayload=""
        onSyncOfflineLogs={vi.fn()}
        onRoleOverride={vi.fn()}
      />
    );

    // Decrypt log click
    const decryptBtn = screen.getByText('Decrypt E2EE');
    fireEvent.click(decryptBtn);

    expect(screen.getByText('Hide Plaintext')).toBeInTheDocument();

    // Export button click
    const exportBtn = screen.getByText('Export Audit Register (JSON)');
    fireEvent.click(exportBtn);

    expect(createElementSpy).toHaveBeenCalledWith('a');
    expect(clickMock).toHaveBeenCalled();
  });
});
