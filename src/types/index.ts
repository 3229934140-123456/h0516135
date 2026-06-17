export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: 'member' | 'admin';
}

export type ActionStatus = 'todo' | 'in-progress' | 'done';

export interface ActionItem {
  id: string;
  meetingId: string;
  meetingTitle: string;
  content: string;
  assigneeId: string;
  assigneeName: string;
  dueDate: string;
  status: ActionStatus;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export type ActionHistoryType = 'created' | 'status-changed' | 'deleted';

export interface ActionHistoryLog {
  id: string;
  actionId: string;
  meetingId: string;
  type: ActionHistoryType;
  oldStatus?: ActionStatus;
  newStatus?: ActionStatus;
  operatorId: string;
  operatorName: string;
  timestamp: string;
}

export interface Notification {
  id: string;
  type: 'action-completed' | 'meeting-created' | 'action-assigned';
  recipientId: string;
  content: string;
  meetingId?: string;
  meetingTitle?: string;
  relatedId: string;
  relatedType: 'meeting' | 'action';
  read: boolean;
  createdAt: string;
}

export interface Meeting {
  id: string;
  title: string;
  meetingType: string;
  project: string;
  date: string;
  startTime: string;
  endTime: string;
  attendees: string[];
  attendeeNames: string[];
  discussionPoints: string;
  decisions: string;
  actionItems: ActionItem[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface MeetingFilters {
  search: string;
  project: string;
  meetingType: string;
  attendee: string;
  dateFrom: string;
  dateTo: string;
}

export interface ActionFilters {
  search: string;
  assignee: string;
  meetingId: string;
  status: ActionStatus | '';
  dueDateRange: 'all' | 'this-week' | 'next-week' | 'overdue';
}

export type PageAnimation = 'fade-in' | 'slide-up' | 'scale-in';
