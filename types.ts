export interface UserProfile {
  name: string;
  email: string;
  skills: string[];
  experience: string[];
  education: string[];
  preferences: {
    roles: string[];
    locations: string[];
    type: 'internship' | 'full-time' | 'contract' | 'scholarship';
  };
  rawText?: string;
}

export interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  description: string;
  url?: string;
  matchScore: number;
  matchReason?: string;
  status: 'new' | 'analyzing' | 'matched' | 'applied' | 'rejected';
  dateFound: string;
  source: string;
}

export interface LogEntry {
  id: string;
  timestamp: Date;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'action';
}

export interface AgentState {
  isScanning: boolean;
  isApplying: boolean;
  totalScanned: number;
  totalApplied: number;
  successRate: number;
}
