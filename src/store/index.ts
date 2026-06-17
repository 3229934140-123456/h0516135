import { create } from 'zustand';
import type { Meeting, ActionItem, Notification, User, MeetingFilters, ActionFilters, ActionStatus } from '@/types';
import { storage } from '@/utils/storage';
import { parseActionsFromContent, createActionItem, generateId, isOverdue } from '@/utils/actionParser';
import { generateMeetingEmail, sendEmailMock } from '@/utils/emailService';

interface AppState {
  users: User[];
  meetings: Meeting[];
  actions: ActionItem[];
  notifications: Notification[];
  currentUser: User;
  meetingFilters: MeetingFilters;
  actionFilters: ActionFilters;
  loading: boolean;

  init: () => void;
  setMeetingFilters: (filters: Partial<MeetingFilters>) => void;
  setActionFilters: (filters: Partial<ActionFilters>) => void;

  createMeeting: (meeting: Omit<Meeting, 'id' | 'actionItems' | 'createdAt' | 'updatedAt'>) => Meeting;
  updateMeeting: (id: string, updates: Partial<Meeting>) => void;
  deleteMeeting: (id: string) => void;
  getMeetingById: (id: string) => Meeting | undefined;
  getFilteredMeetings: () => Meeting[];
  getUnfinishedActionsFromLastMeeting: (meetingType: string, excludeMeetingId?: string) => ActionItem[];

  updateActionStatus: (actionId: string, status: ActionStatus) => void;
  getFilteredActions: () => ActionItem[];
  getActionsByAssignee: (assigneeId: string) => ActionItem[];
  getActionsByMeeting: (meetingId: string) => ActionItem[];

  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  getUnreadNotificationCount: () => number;

  sendMeetingEmail: (meetingId: string) => Promise<boolean>;

  getStats: () => {
    totalMeetings: number;
    totalActions: number;
    pendingActions: number;
    completedActions: number;
    completionRate: number;
    overdueActions: number;
  };
}

export const useAppStore = create<AppState>((set, get) => ({
  users: [],
  meetings: [],
  actions: [],
  notifications: [],
  currentUser: {} as User,
  meetingFilters: {
    search: '',
    project: '',
    attendee: '',
    dateFrom: '',
    dateTo: '',
  },
  actionFilters: {
    search: '',
    assignee: '',
    meetingId: '',
    status: '',
  },
  loading: true,

  init: () => {
    storage.init();
    set({
      users: storage.getUsers(),
      meetings: storage.getMeetings(),
      actions: storage.getActions(),
      notifications: storage.getNotifications(),
      currentUser: storage.getCurrentUser(),
      loading: false,
    });
  },

  setMeetingFilters: (filters) => {
    set(state => ({
      meetingFilters: { ...state.meetingFilters, ...filters },
    }));
  },

  setActionFilters: (filters) => {
    set(state => ({
      actionFilters: { ...state.actionFilters, ...filters },
    }));
  },

  createMeeting: (meetingData) => {
    const { users, currentUser } = get();
    const meetingId = generateId('m');

    const allContent = `${meetingData.discussionPoints}\n${meetingData.decisions}`;
    const parsedActions = parseActionsFromContent(allContent, users);
    const actionItems = parsedActions
      .map(parsed => createActionItem(parsed, meetingId, meetingData.title, users, currentUser.id))
      .filter(Boolean) as ActionItem[];

    const newMeeting: Meeting = {
      ...meetingData,
      id: meetingId,
      actionItems,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const newNotifications: Notification[] = actionItems.map(action => ({
      id: generateId('n'),
      type: 'action-assigned',
      recipientId: action.assigneeId,
      content: `${currentUser.name}给你分配了新的行动项：${action.content}`,
      relatedId: action.id,
      relatedType: 'action',
      read: false,
      createdAt: new Date().toISOString(),
    }));

    set(state => {
      const updatedMeetings = [newMeeting, ...state.meetings];
      const updatedActions = [...actionItems, ...state.actions];
      const updatedNotifications = [...newNotifications, ...state.notifications];
      
      storage.saveMeetings(updatedMeetings);
      storage.saveActions(updatedActions);
      storage.saveNotifications(updatedNotifications);
      
      return {
        meetings: updatedMeetings,
        actions: updatedActions,
        notifications: updatedNotifications,
      };
    });

    return newMeeting;
  },

  updateMeeting: (id, updates) => {
    const { users, currentUser, meetings, actions } = get();
    const meetingIndex = meetings.findIndex(m => m.id === id);
    if (meetingIndex === -1) return;

    const existingMeeting = meetings[meetingIndex];
    const allContent = `${updates.discussionPoints || existingMeeting.discussionPoints}\n${updates.decisions || existingMeeting.decisions}`;
    const parsedActions = parseActionsFromContent(allContent, users);
    
    const existingActionContents = new Set(
      existingMeeting.actionItems.map(a => `${a.assigneeId}:${a.content}`)
    );

    const newActions = parsedActions
      .filter(parsed => {
        const user = users.find(u => u.name === parsed.assigneeName);
        return user && !existingActionContents.has(`${user.id}:${parsed.content}`);
      })
      .map(parsed => createActionItem(parsed, id, existingMeeting.title, users, currentUser.id))
      .filter(Boolean) as ActionItem[];

    const newNotifications: Notification[] = newActions.map(action => ({
      id: generateId('n'),
      type: 'action-assigned',
      recipientId: action.assigneeId,
      content: `${currentUser.name}给你分配了新的行动项：${action.content}`,
      relatedId: action.id,
      relatedType: 'action',
      read: false,
      createdAt: new Date().toISOString(),
    }));

    const updatedMeeting: Meeting = {
      ...existingMeeting,
      ...updates,
      actionItems: [...existingMeeting.actionItems, ...newActions],
      updatedAt: new Date().toISOString(),
    };

    set(state => {
      const updatedMeetings = [...state.meetings];
      updatedMeetings[meetingIndex] = updatedMeeting;
      const updatedActions = [...newActions, ...state.actions];
      const updatedNotifications = [...newNotifications, ...state.notifications];

      storage.saveMeetings(updatedMeetings);
      storage.saveActions(updatedActions);
      storage.saveNotifications(updatedNotifications);

      return {
        meetings: updatedMeetings,
        actions: updatedActions,
        notifications: updatedNotifications,
      };
    });
  },

  deleteMeeting: (id) => {
    set(state => {
      const updatedMeetings = state.meetings.filter(m => m.id !== id);
      const updatedActions = state.actions.filter(a => a.meetingId !== id);
      
      storage.saveMeetings(updatedMeetings);
      storage.saveActions(updatedActions);
      
      return {
        meetings: updatedMeetings,
        actions: updatedActions,
      };
    });
  },

  getMeetingById: (id) => {
    return get().meetings.find(m => m.id === id);
  },

  getFilteredMeetings: () => {
    const { meetings, meetingFilters } = get();
    const { search, project, attendee, dateFrom, dateTo } = meetingFilters;

    return meetings.filter(meeting => {
      if (search) {
        const searchLower = search.toLowerCase();
        const inTitle = meeting.title.toLowerCase().includes(searchLower);
        const inDiscussion = meeting.discussionPoints.toLowerCase().includes(searchLower);
        const inDecisions = meeting.decisions.toLowerCase().includes(searchLower);
        if (!inTitle && !inDiscussion && !inDecisions) return false;
      }
      if (project && meeting.project !== project) return false;
      if (attendee && !meeting.attendees.includes(attendee)) return false;
      if (dateFrom && meeting.date < dateFrom) return false;
      if (dateTo && meeting.date > dateTo) return false;
      return true;
    });
  },

  getUnfinishedActionsFromLastMeeting: (meetingType, excludeMeetingId) => {
    const { meetings, actions } = get();
    const sameTypeMeetings = meetings
      .filter(m => m.meetingType === meetingType && m.id !== excludeMeetingId)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    if (sameTypeMeetings.length === 0) return [];

    const lastMeeting = sameTypeMeetings[0];
    return actions.filter(
      a => a.meetingId === lastMeeting.id && a.status !== 'done'
    );
  },

  updateActionStatus: (actionId, status) => {
    const { actions, meetings, currentUser, notifications } = get();
    const actionIndex = actions.findIndex(a => a.id === actionId);
    if (actionIndex === -1) return;

    const existingAction = actions[actionIndex];
    const wasNotDone = existingAction.status !== 'done';
    const isNowDone = status === 'done';

    const updatedAction: ActionItem = {
      ...existingAction,
      status,
      updatedAt: new Date().toISOString(),
    };

    const newNotifications: Notification[] = [];
    if (wasNotDone && isNowDone) {
      const meeting = meetings.find(m => m.id === existingAction.meetingId);
      if (meeting && meeting.createdBy !== currentUser.id) {
        newNotifications.push({
          id: generateId('n'),
          type: 'action-completed',
          recipientId: meeting.createdBy,
          content: `${currentUser.name}完成了行动项：${existingAction.content}`,
          relatedId: existingAction.id,
          relatedType: 'action',
          read: false,
          createdAt: new Date().toISOString(),
        });
      }
    }

    set(state => {
      const updatedActions = [...state.actions];
      updatedActions[actionIndex] = updatedAction;

      const updatedMeetings = state.meetings.map(meeting => {
        if (meeting.id === existingAction.meetingId) {
          return {
            ...meeting,
            actionItems: meeting.actionItems.map(a =>
              a.id === actionId ? updatedAction : a
            ),
          };
        }
        return meeting;
      });

      const updatedNotifications = [...newNotifications, ...state.notifications];

      storage.saveActions(updatedActions);
      storage.saveMeetings(updatedMeetings);
      storage.saveNotifications(updatedNotifications);

      return {
        actions: updatedActions,
        meetings: updatedMeetings,
        notifications: updatedNotifications,
      };
    });
  },

  getFilteredActions: () => {
    const { actions, actionFilters } = get();
    const { search, assignee, meetingId, status } = actionFilters;

    return actions.filter(action => {
      if (search && !action.content.toLowerCase().includes(search.toLowerCase())) return false;
      if (assignee && action.assigneeId !== assignee) return false;
      if (meetingId && action.meetingId !== meetingId) return false;
      if (status && action.status !== status) return false;
      return true;
    });
  },

  getActionsByAssignee: (assigneeId) => {
    return get().actions.filter(a => a.assigneeId === assigneeId);
  },

  getActionsByMeeting: (meetingId) => {
    return get().actions.filter(a => a.meetingId === meetingId);
  },

  markNotificationRead: (notificationId) => {
    set(state => {
      const updatedNotifications = state.notifications.map(n =>
        n.id === notificationId ? { ...n, read: true } : n
      );
      storage.saveNotifications(updatedNotifications);
      return { notifications: updatedNotifications };
    });
  },

  markAllNotificationsRead: () => {
    set(state => {
      const updatedNotifications = state.notifications.map(n => ({ ...n, read: true }));
      storage.saveNotifications(updatedNotifications);
      return { notifications: updatedNotifications };
    });
  },

  getUnreadNotificationCount: () => {
    return get().notifications.filter(n => !n.read).length;
  },

  sendMeetingEmail: async (meetingId) => {
    const { meetings, users, currentUser } = get();
    const meeting = meetings.find(m => m.id === meetingId);
    if (!meeting) return false;

    const email = generateMeetingEmail(meeting, users, currentUser.name);
    return await sendEmailMock(email);
  },

  getStats: () => {
    const { meetings, actions, currentUser } = get();
    const userActions = actions.filter(a => a.assigneeId === currentUser.id);
    const totalActions = userActions.length;
    const pendingActions = userActions.filter(a => a.status !== 'done').length;
    const completedActions = userActions.filter(a => a.status === 'done').length;
    const completionRate = totalActions > 0 ? Math.round((completedActions / totalActions) * 100) : 0;
    const overdueActions = userActions.filter(a => isOverdue(a.dueDate, a.status)).length;

    return {
      totalMeetings: meetings.length,
      totalActions,
      pendingActions,
      completedActions,
      completionRate,
      overdueActions,
    };
  },
}));
