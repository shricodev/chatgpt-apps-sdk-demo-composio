export type MeetingPerson = {
  name: string;
  company: string;
  title?: string;
  email?: string;
  role?: string;
  status?: string;
  avatarInitials?: string;
  avatarColor?: string;
};

export type MeetingNote = {
  heading?: string;
  items: string[];
};

export type MeetingActionItem = {
  description: string;
  owner?: string;
  due?: string;
  status?: "open" | "blocked" | "done";
};

export type MeetingData = {
  id?: string;
  title: string;
  subtitle?: string;
  scheduledFor?: string;
  durationMinutes?: number;
  location?: string;
  meetingType?: string;
  facilitator?: string;
  summary?: string;
  tags?: string[];
  notes: MeetingNote[];
  attendees: MeetingPerson[];
  actionItems?: MeetingActionItem[];
};
