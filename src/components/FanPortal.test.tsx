import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { expect, test, vi, describe, beforeEach } from 'vitest';
import FanPortal from './FanPortal';
import { Sector, Transport, SafetyAlert, UserSession } from '../types';

const mockSectors: Sector[] = [
  { id: "S1", name: "North Lower", occupancy: 1200, capacity: 1500, status: "Normal", crowdDensity: "Low", facilitiesAvailable: ["Restrooms"], emergencyExits: [] },
  { id: "S2", name: "North Upper", occupancy: 1400, capacity: 1500, status: "Normal", crowdDensity: "High", facilitiesAvailable: [], emergencyExits: [] }
];

const mockTransports: Transport[] = [
  { id: "T1", type: "Express Rail", line: "NJ Transit", waitTime: 5, availability: "High", statusText: "On schedule" }
];

const mockSession: UserSession = {
  role: 'Fan',
  operatorName: 'Jane Doe',
  operatorId: 'FAN_123',
  mfaVerified: false
};

const mockAlerts: SafetyAlert[] = [
  { id: "A1", severity: "Warning", sectorId: "S1", message: "Concourse bottle-neck at sector S1", status: "Active", timestamp: new Date().toISOString(), operatorId: "OP_123" }
];

describe('FanPortal Component', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  test('renders FanPortal correctly with live components and translations', () => {
    render(
      <FanPortal 
        session={mockSession} 
        sectors={mockSectors} 
        transports={mockTransports}
        activeAlerts={mockAlerts}
        selectedSectorId={null}
        onSelectSector={vi.fn()}
        onBeamTicketToStaff={vi.fn()}
      />
    );

    expect(screen.getByText('Multilingual GenAI Assistant')).toBeInTheDocument();
    expect(screen.getByText('Live Transportation & Shuttle Wait Times')).toBeInTheDocument();
    expect(screen.getByText('Digital Ticket Wallet (Secure NFC simulation)')).toBeInTheDocument();
    expect(screen.getByText('NJ Transit')).toBeInTheDocument();
  });

  test('triggers SOS Emergency broadcast', () => {
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

    render(
      <FanPortal 
        session={mockSession} 
        sectors={mockSectors} 
        transports={mockTransports}
        activeAlerts={mockAlerts}
        selectedSectorId={null}
        onSelectSector={vi.fn()}
        onBeamTicketToStaff={vi.fn()}
      />
    );

    const sosBtn = screen.getByText('SOS EMERGENCY');
    fireEvent.click(sosBtn);

    expect(alertSpy).toHaveBeenCalledWith(expect.stringContaining("SOS Emergency Triggered"));
  });

  test('toggles Screen Reader Mode (high contrast accessibility)', () => {
    render(
      <FanPortal 
        session={mockSession} 
        sectors={mockSectors} 
        transports={mockTransports}
        activeAlerts={mockAlerts}
        selectedSectorId={null}
        onSelectSector={vi.fn()}
        onBeamTicketToStaff={vi.fn()}
      />
    );

    const checkbox = screen.getByLabelText('Screen Reader Mode');
    expect(checkbox).not.toBeChecked();

    fireEvent.click(checkbox);
    expect(checkbox).toBeChecked();
  });

  test('changes language and displays Spanish translations', () => {
    render(
      <FanPortal 
        session={mockSession} 
        sectors={mockSectors} 
        transports={mockTransports}
        activeAlerts={mockAlerts}
        selectedSectorId={null}
        onSelectSector={vi.fn()}
        onBeamTicketToStaff={vi.fn()}
      />
    );

    const select = screen.getByLabelText('Select Language');
    fireEvent.change(select, { target: { value: 'Spanish' } });

    // The greeting and headings should translate
    expect(screen.getByText('Asistente de IA Generativa Multilingüe')).toBeInTheDocument();
    expect(screen.getByText('Tiempos de Espera de Transporte y Lanzaderas en Vivo')).toBeInTheDocument();
    expect(screen.getByText('Billetera de Boletos Digital (simulación NFC segura)')).toBeInTheDocument();
  });

  test('sends chat message and renders GenAI chatbot response', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch').mockImplementation(() =>
      Promise.resolve({
        json: () => Promise.resolve({ success: true, text: "Gemini: The closest aid station is near S1." })
      } as any)
    );

    render(
      <FanPortal 
        session={mockSession} 
        sectors={mockSectors} 
        transports={mockTransports}
        activeAlerts={mockAlerts}
        selectedSectorId={null}
        onSelectSector={vi.fn()}
        onBeamTicketToStaff={vi.fn()}
      />
    );

    const input = screen.getByPlaceholderText('Type a message... English...');
    fireEvent.change(input, { target: { value: "Where is first aid?" } });

    const submitBtn = screen.getByLabelText('Send');
    fireEvent.click(submitBtn);

    expect(fetchSpy).toHaveBeenCalled();
    
    // Check that user message is in chat
    expect(screen.getByText('Where is first aid?')).toBeInTheDocument();

    // Wait for mock AI response to render
    await waitFor(() => {
      expect(screen.getByText('Gemini: The closest aid station is near S1.')).toBeInTheDocument();
    });
  });

  test('updates ticket inputs and successfully beams E2EE payload to staff', async () => {
    vi.useFakeTimers();
    const onBeamMock = vi.fn();

    render(
      <FanPortal 
        session={mockSession} 
        sectors={mockSectors} 
        transports={mockTransports}
        activeAlerts={mockAlerts}
        selectedSectorId={null}
        onSelectSector={vi.fn()}
        onBeamTicketToStaff={onBeamMock}
      />
    );

    // Update ticket ID
    const ticketIdInput = screen.getByDisplayValue('TKT-2026-F9872');
    fireEvent.change(ticketIdInput, { target: { value: 'TKT-777-VIP' } });

    // Update holder name
    const holderInput = screen.getByLabelText('Holder Name');
    fireEvent.change(holderInput, { target: { value: 'Jane the VIP' } });

    // Check VIP Access box
    const vipCheckbox = screen.getByLabelText('VIP Access');
    fireEvent.click(vipCheckbox);

    // Beam payload
    const beamBtn = screen.getByText('Beam Payload to Staff Network');
    fireEvent.click(beamBtn);

    expect(onBeamMock).toHaveBeenCalledWith(expect.any(String));
    expect(screen.getByText('Beamed Successfully!')).toBeInTheDocument();

    // Advances timers to verify success toast fades out
    act(() => {
      vi.advanceTimersByTime(3500);
    });

    expect(screen.queryByText('Beamed Successfully!')).not.toBeInTheDocument();
    vi.useRealTimers();
  });

  test('clicking dynamic quick suggestion chip populates chat input', () => {
    render(
      <FanPortal 
        session={mockSession} 
        sectors={mockSectors} 
        transports={mockTransports}
        activeAlerts={mockAlerts}
        selectedSectorId={null}
        onSelectSector={vi.fn()}
        onBeamTicketToStaff={vi.fn()}
      />
    );

    const chip = screen.getByRole('button', { name: 'First Aid?' });
    fireEvent.click(chip);

    const input = screen.getByPlaceholderText('Type a message... English...');
    expect(input).toHaveValue('Where is the closest first aid station?');
  });
});
