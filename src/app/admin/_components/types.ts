export interface AdminSession {
  _id: string;
  programName: string;
  sessionDate: string;
  sessionTime: string;
  sessionType: string;
  meetingType?: string;
  meetingLink?: string;
  teamsLink?: string;
  capacity: number;
}

export interface AdminRegistration {
  _id: string;
  name: string;
  email: string;
  language: string;
  programName: string;
  agencyName?: string;
  isNYCPSStaff: boolean;
  status: string;
  sessionId: string;
  emailSent: boolean;
  createdAt: string;
}

export interface AdminCrawlRegistration {
  _id: string;
  name: string;
  email: string;
  status: string;
  emailSent: boolean;
  crawlId: string | null;
  crawlName: string;
  crawlLocation: string;
  crawlAddress: string;
  crawlDate: string;
  crawlTime: string;
  crawlEndTime?: string;
  createdAt: string;
}

export interface AdminCrawl {
  id: string;
  name: string;
  location: string;
  address: string;
  date: string;
  time: string;
  endTime?: string;
  borough?: string;
  capacity: number;
  description: string;
  _count?: { registrations: number };
}

export type StatusFilter = 'all' | 'confirmed' | 'cancelled';
export type EmailFilter = 'all' | 'sent' | 'pending';

export function matchesStatus(status: string, filter: StatusFilter) {
  return filter === 'all' || status.toLowerCase() === filter;
}

export function matchesEmail(emailSent: boolean | undefined, filter: EmailFilter) {
  return filter === 'all' || (filter === 'sent' ? emailSent === true : !emailSent);
}
