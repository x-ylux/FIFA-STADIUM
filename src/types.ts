export interface Sector {
  id: string;
  name: string;
  occupancy: number;
  capacity: number;
  crowdDensity: "Low" | "Medium" | "High" | "Critical";
  status: "Normal" | "Alert" | "Evacuate";
  facilitiesAvailable: string[];
  emergencyExits: string[];
}

export interface Transport {
  id: string;
  line: string;
  type: "Metro" | "Shuttle" | "Express Rail" | "Taxi";
  waitTime: number;
  availability: "High" | "Moderate" | "Limited" | "Suspended";
  statusText: string;
}

export interface SafetyAlert {
  id: string;
  timestamp: string;
  severity: "Info" | "Warning" | "Critical";
  sectorId: string;
  message: string;
  status: "Active" | "Resolved";
  operatorId: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  event: string;
  role: string;
  operator: string;
  details: string;
  encryptedPayload: string;
  integrityHash: string;
}

export interface SystemHealth {
  throughput: number;
  latency: number;
  errorRate: number;
  uptime: number;
  connectionCount: number;
  cpuUsage: number;
  nodeStatus: string;
  apiVersions: {
    auth: string;
    gateway: string;
  };
}

export type UserRole = "Fan" | "Security Chief" | "Transit Lead" | "Volunteer";

export interface UserSession {
  role: UserRole;
  operatorName: string;
  operatorId: string;
  mfaVerified: boolean;
}
