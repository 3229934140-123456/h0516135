import type { Meeting, ActionItem, Notification, User, ActionHistoryLog } from '@/types';
import { mockMeetings, mockActions, mockNotifications, mockUsers, currentUser, mockActionHistory } from './mockData';

const STORAGE_KEYS = {
  MEETINGS: 'meeting_tracker_meetings',
  ACTIONS: 'meeting_tracker_actions',
  NOTIFICATIONS: 'meeting_tracker_notifications',
  USERS: 'meeting_tracker_users',
  CURRENT_USER: 'meeting_tracker_current_user',
  ACTION_HISTORY: 'meeting_tracker_action_history',
};

export const storage = {
  init() {
    if (!localStorage.getItem(STORAGE_KEYS.MEETINGS)) {
      this.saveMeetings(mockMeetings);
      this.saveActions(mockActions);
      this.saveNotifications(mockNotifications);
      this.saveUsers(mockUsers);
      this.saveCurrentUser(currentUser);
      this.saveActionHistory(mockActionHistory);
    } else {
      this.migrateData();
    }
  },

  migrateData() {
    const actions = this.getActions();
    const meetings = this.getMeetings();
    const notifications = this.getNotifications();
    const filters = localStorage.getItem('meeting_tracker_meeting_filters');
    const history = localStorage.getItem(STORAGE_KEYS.ACTION_HISTORY);
    
    if (!history) {
      this.saveActionHistory(mockActionHistory);
    }

    let actionsChanged = false;
    const migratedActions = actions.map((action, index) => {
      if (action.sortOrder === undefined) {
        actionsChanged = true;
        return { ...action, sortOrder: index };
      }
      return action;
    });
    if (actionsChanged) {
      this.saveActions(migratedActions);
    }

    const migratedMeetings = meetings.map(meeting => ({
      ...meeting,
      actionItems: meeting.actionItems.map(ai => {
        const migrated = migratedActions.find(a => a.id === ai.id);
        return migrated || ai;
      })
    }));
    if (actionsChanged) {
      this.saveMeetings(migratedMeetings);
    }

    let notificationsChanged = false;
    const migratedNotifications = notifications.map(n => {
      if (!n.meetingId && n.relatedType === 'action') {
        const action = migratedActions.find(a => a.id === n.relatedId);
        if (action) {
          notificationsChanged = true;
          const meeting = meetings.find(m => m.id === action.meetingId);
          const mt = action.meetingTitle || meeting?.title || '';
          return {
            ...n,
            meetingId: action.meetingId,
            meetingTitle: mt,
            content: n.content.replace(
              /给你分配了新的行动项：/,
              `给你分配了新的行动项（来自「${mt}」）：`
            ).replace(
              /完成了行动项：/,
              `完成了行动项（来自「${mt}」）：`
            ),
          };
        }
      }
      return n;
    });
    if (notificationsChanged) {
      this.saveNotifications(migratedNotifications);
    }

    if (filters) {
      try {
        const parsed = JSON.parse(filters);
        if (parsed.attendee && !parsed.meetingType) {
          const oldTypes = ['产品周会', '技术评审', '项目同步', '需求评审', '团队例会', '其他'];
          if (oldTypes.includes(parsed.attendee)) {
            parsed.meetingType = parsed.attendee;
            parsed.attendee = '';
            localStorage.setItem('meeting_tracker_meeting_filters', JSON.stringify(parsed));
          }
        }
      } catch (e) {
        // ignore
      }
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

  getActionHistory(): ActionHistoryLog[] {
    const data = localStorage.getItem(STORAGE_KEYS.ACTION_HISTORY);
    return data ? JSON.parse(data) : [];
  },

  saveActionHistory(history: ActionHistoryLog[]) {
    localStorage.setItem(STORAGE_KEYS.ACTION_HISTORY, JSON.stringify(history));
  },
};
