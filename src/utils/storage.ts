import type { Meeting, ActionItem, Notification, User } from '@/types';
import { mockMeetings, mockActions, mockNotifications, mockUsers, currentUser } from './mockData';

const STORAGE_KEYS = {
  MEETINGS: 'meeting_tracker_meetings',
  ACTIONS: 'meeting_tracker_actions',
  NOTIFICATIONS: 'meeting_tracker_notifications',
  USERS: 'meeting_tracker_users',
  CURRENT_USER: 'meeting_tracker_current_user',
};

export const storage = {
  init() {
    if (!localStorage.getItem(STORAGE_KEYS.MEETINGS)) {
      this.saveMeetings(mockMeetings);
      this.saveActions(mockActions);
      this.saveNotifications(mockNotifications);
      this.saveUsers(mockUsers);
      this.saveCurrentUser(currentUser);
    }
  },

  getMeetings(): Meeting[] {
    const data = localStorage.getItem(STORAGE_KEYS.MEETINGS);
    return data ? JSON.parse(data) : [];
  },

  saveMeetings(meetings: Meeting[]) {
    localStorage.setItem(STORAGE_KEYS.MEETINGS, JSON.stringify(meetings));
  },

  getActions(): ActionItem[] {
    const data = localStorage.getItem(STORAGE_KEYS.ACTIONS);
    return data ? JSON.parse(data) : [];
  },

  saveActions(actions: ActionItem[]) {
    localStorage.setItem(STORAGE_KEYS.ACTIONS, JSON.stringify(actions));
  },

  getNotifications(): Notification[] {
    const data = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
    return data ? JSON.parse(data) : [];
  },

  saveNotifications(notifications: Notification[]) {
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications));
  },

  getUsers(): User[] {
    const data = localStorage.getItem(STORAGE_KEYS.USERS);
    return data ? JSON.parse(data) : [];
  },

  saveUsers(users: User[]) {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  },

  getCurrentUser(): User {
    const data = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    return data ? JSON.parse(data) : currentUser;
  },

  saveCurrentUser(user: User) {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
  },

  clearAll() {
    Object.values(STORAGE_KEYS).forEach(key => localStorage.removeItem(key));
  },
};
