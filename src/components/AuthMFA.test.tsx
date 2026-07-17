import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import AuthMFA from './AuthMFA';

test('renders AuthMFA form correctly', () => {
  render(<AuthMFA onLoginSuccess={() => {}} />);
  
  // Check for the title
  expect(screen.getByText('MetLife Stadium NYC/NJ')).toBeInTheDocument();
  
  // Check for roles
  expect(screen.getByText('Fan')).toBeInTheDocument();
  expect(screen.getByText('Security Chief')).toBeInTheDocument();
  expect(screen.getByText('Transit Lead')).toBeInTheDocument();
  expect(screen.getByText('Volunteer')).toBeInTheDocument();
});

test('submits Fan login successfully without MFA', async () => {
  const onLoginSuccess = vi.fn();
  render(<AuthMFA onLoginSuccess={onLoginSuccess} />);
  
  // Click on Fan role (it's the default anyway, but just to be sure)
  const fanButton = screen.getByText('Fan');
  fireEvent.click(fanButton);
  
  // Enter name
  const nameInput = screen.getByPlaceholderText('e.g., Emily Carter');
  fireEvent.change(nameInput, { target: { value: 'John Doe' } });
  
  // Submit
  const submitButton = screen.getByText('Enter Portal');
  fireEvent.click(submitButton);
  
  // Check that onLoginSuccess was called
  await waitFor(() => {
    expect(onLoginSuccess).toHaveBeenCalledTimes(1);
    expect(onLoginSuccess).toHaveBeenCalledWith(expect.objectContaining({
      role: 'Fan',
      operatorName: 'John Doe',
      mfaVerified: false
    }));
  });
});

test('Security Chief requires MFA', async () => {
  const onLoginSuccess = vi.fn();
  render(<AuthMFA onLoginSuccess={onLoginSuccess} />);
  
  // Select Security Chief
  const securityButton = screen.getByText('Security Chief');
  fireEvent.click(securityButton);
  
  // Verify MFA options appear
  expect(screen.getByText('MFA Verification Protocol')).toBeInTheDocument();
  expect(screen.getByText('Auth App')).toBeInTheDocument();
  
  // Enter credentials
  const idInput = screen.getByPlaceholderText('e.g., OFFICER_M_ALVAREZ');
  fireEvent.change(idInput, { target: { value: 'OFFICER_J_DOE' } });
  
  // Submit for OTP
  const submitButton = screen.getByText('Send Multi-Factor OTP');
  fireEvent.click(submitButton);
  
  // Wait for OTP step to appear
  await waitFor(() => {
    expect(screen.getByText(/Enter 6-Digit MFA Verification Code/i)).toBeInTheDocument();
  }, { timeout: 2000 });
  
  // Enter OTP
  const otpInput = screen.getByPlaceholderText('202600');
  fireEvent.change(otpInput, { target: { value: '202600' } });
  
  // Submit OTP
  const verifyButton = screen.getByText('Verify Identity');
  fireEvent.click(verifyButton);
  
  // Verify login success
  await waitFor(() => {
    expect(onLoginSuccess).toHaveBeenCalledTimes(1);
    expect(onLoginSuccess).toHaveBeenCalledWith(expect.objectContaining({
      role: 'Security Chief',
      operatorName: 'OFFICER_J_DOE',
      mfaVerified: true
    }));
  });
});
