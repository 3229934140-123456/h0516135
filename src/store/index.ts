import { create } from 'zustand';
import type { Meeting, ActionItem, Notification, User, MeetingFilters, ActionFilters, ActionStatus, ActionHistoryLog } from '@/types';
import { storage } from '@/utils/storage';
import { parseActionsFromContent, createActionItem, generateId, isOverdue, getDaysUntilDue } from '@/utils/actionParser';
import { generateMeetingEmail, sendEmailMock } from '@/utils/emailService';

interface AppState {
  users: User[];
  meetings: Meeting[];
  actions: ActionItem[];
  notifications: Notification[];
  actionHistory: ActionHistoryLog[];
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
  reorderActions: (actionIds: string[], status: ActionStatus) => void;
  getFilteredActions: () => ActionItem[];
  getActionsByAssignee: (assigneeId: string) => ActionItem[];
  getActionsByMeeting: (meetingId: string) => ActionItem[];
  getActionHistoryByMeeting: (meetingId: string) => ActionHistoryLog[];
  getActionHistoryByAction: (actionId: string) => ActionHistoryLog[];

  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  getUnreadNotificationCount: () => number;
  getCurrentUserNotifications: () => Notification[];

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
  actionHistory: [],
  currentUser: {} as User,
  meetingFilters: {
    search: '',
    project: '',
    meetingType: '',
    attendee: '',
    dateFrom: '',
    dateTo: '',
  },
  actionFilters: {
    search: '',
    assignee: '',
    meetingId: '',
    status: '',
    dueDateRange: 'all',
  },
  loading: true,

  init: () => {
    storage.init();
    set({
      users: storage.getUsers(),
      meetings: storage.getMeetings(),
      actions: storage.getActions(),
      notifications: storage.getNotifications(),
      actionHistory: storage.getActionHistory(),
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
      .map((parsed, index) => createActionItem(parsed, meetingId, meetingData.title, users, currentUser.id, index))
      .filter(Boolean) as ActionItem[];

    const newMeeting: Meeting = {
      ...meetingData,
      id: meetingId,
      actionItems,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const now = new Date().toISOString();
    const newNotifications: Notification[] = actionItems.map(action => ({
      id: generateId('n'),
      type: 'action-assigned',
      recipientId: action.assigneeId,
      content: `${currentUser.name}给你分配了新的行动项（来自「${meetingData.title}」）：${action.content}`,
      meetingId,
      meetingTitle: meetingData.title,
      relatedId: action.id,
      relatedType: 'action',
      read: false,
      createdAt: now,
    }));

    const newHistory: ActionHistoryLog[] = actionItems.map(action => ({
      id: generateId('h'),
      actionId: action.id,
      meetingId,
      type: 'created',
      operatorId: currentUser.id,
      operatorName: currentUser.name,
      timestamp: now,
    }));

    set(state => {
      const updatedMeetings = [newMeeting, ...state.meetings];
      const updatedActions = [...actionItems, ...state.actions];
      const updatedNotifications = [...newNotifications, ...state.notifications];
      const updatedHistory = [...newHistory, ...state.actionHistory];
      
      storage.saveMeetings(updatedMeetings);
      storage.saveActions(updatedActions);
      storage.saveNotifications(updatedNotifications);
      storage.saveActionHistory(updatedHistory);
      
      return {
        meetings: updatedMeetings,
        actions: updatedActions,
        notifications: updatedNotifications,
        actionHistory: updatedHistory,
      };
    });

    return newMeeting;
  },

  updateMeeting: (id, updates) => {
    const { users, currentUser, meetings, actions } = get();
    const meetingIndex = meetings.findIndex(m => m.id === id);
    if (meetingIndex === -1) return;

    const existingMeeting = meetings[meetingIndex];

    const contentChanged =
      updates.discussionPoints !== undefined ||
      updates.decisions !== undefined;

    const newTitle = updates.title !== undefined ? updates.title : existingMeeting.title;
    const titleChanged = updates.title !== undefined && updates.title !== existingMeeting.title;

    const now = new Date().toISOString();
    let keptActionIds = new Set<string>();
    let deletedActionIds: string[] = [];
    let newActions: ActionItem[] = [];
    let newNotifications: Notification[] = [];
    let createdHistory: ActionHistoryLog[] = [];
    let deletedHistory: ActionHistoryLog[] = [];

    if (contentChanged) {
      const newDiscussion = updates.discussionPoints !== undefined ? updates.discussionPoints : existingMeeting.discussionPoints;
      const newDecisions = updates.decisions !== undefined ? updates.decisions : existingMeeting.decisions;
      const allContent = `${newDiscussion}\n${newDecisions}`;
      const parsedActions = parseActionsFromContent(allContent, users);

      const parsedActionKeys = new Set(
        parsedActions.map(p => {
          const user = users.find(u => u.name === p.assigneeName);
          return user ? `${user.id}:${p.content}` : null;
        }).filter(Boolean) as string[]
      );

      existingMeeting.actionItems.forEach(action => {
        const key = `${action.assigneeId}:${action.content}`;
        if (parsedActionKeys.has(key)) {
          keptActionIds.add(action.id);
        }
      });

      deletedActionIds = existingMeeting.actionItems
        .filter(a => !keptActionIds.has(a.id))
        .map(a => a.id);

      const keptActions = existingMeeting.actionItems.filter(a => keptActionIds.has(a.id));
      newActions = parsedActions
        .filter(parsed => {
          const user = users.find(u => u.name === parsed.assigneeName);
          if (!user) return false;
          const existing = existingMeeting.actionItems.find(
            a => a.assigneeId === user.id && a.content === parsed.content
          );
          if (existing) {
            keptActionIds.add(existing.id);
            return false;
          }
          return true;
        })
        .map((parsed, index) => createActionItem(parsed, id, newTitle, users, currentUser.id, keptActions.length + index))
        .filter(Boolean) as ActionItem[];

      newNotifications = newActions.map(action => ({
        id: generateId('n'),
        type: 'action-assigned' as const,
        recipientId: action.assigneeId,
        content: `${currentUser.name}给你分配了新的行动项（来自「${newTitle}」）：${action.content}`,
        meetingId: id,
        meetingTitle: newTitle,
        relatedId: action.id,
        relatedType: 'action' as const,
        read: false,
        createdAt: now,
      }));

      createdHistory = newActions.map(action => ({
        id: generateId('h'),
        actionId: action.id,
        meetingId: id,
        type: 'created' as const,
        operatorId: currentUser.id,
        operatorName: currentUser.name,
        timestamp: now,
      }));

      deletedHistory = deletedActionIds.map(aid => {
        const existing = existingMeeting.actionItems.find(a => a.id === aid);
        return {
          id: generateId('h'),
          actionId: aid,
          meetingId: id,
          type: 'deleted' as const,
          oldStatus: existing?.status,
          operatorId: currentUser.id,
          operatorName: currentUser.name,
          timestamp: now,
        };
      });
    } else {
      existingMeeting.actionItems.forEach(a => keptActionIds.add(a.id));
    }

    const keptActionsList = existingMeeting.actionItems
      .filter(a => keptActionIds.has(a.id))
      .map(a => titleChanged ? { ...a, meetingTitle: newTitle } : a);

    const updatedMeetingActions = [...keptActionsList, ...newActions];

    const updatedMeeting: Meeting = {
      ...existingMeeting,
      ...updates,
      actionItems: updatedMeetingActions,
      updatedAt: now,
    };

    set(state => {
      const updatedMeetings = [...state.meetings];
      updatedMeetings[meetingIndex] = updatedMeeting;

      let updatedActions = state.actions
        .filter(a => a.meetingId !== id || keptActionIds.has(a.id))
        .concat(newActions);

      if (titleChanged) {
        updatedActions = updatedActions.map(a =>
          a.meetingId === id ? { ...a, meetingTitle: newTitle } : a
        );
      }

      let updatedNotifications = [...newNotifications, ...state.notifications]
        .filter(n => !deletedActionIds.includes(n.relatedId));

      if (titleChanged) {
        updatedNotifications = updatedNotifications.map(n => {
          if (n.meetingId === id && n.meetingTitle) {
            const oldTitle = n.meetingTitle;
            const newContent = n.content.replace(
              `（来自「${oldTitle}」）`,
              `（来自「${newTitle}」）`
            );
            return {
              ...n,
              meetingTitle: newTitle,
              content: newContent,
            };
          }
          return n;
        });
      }

      const updatedHistory = [...createdHistory, ...deletedHistory, ...state.actionHistory];

      storage.saveMeetings(updatedMeetings);
      storage.saveActions(updatedActions);
      storage.saveNotifications(updatedNotifications);
      storage.saveActionHistory(updatedHistory);

      return {
        meetings: updatedMeetings,
        actions: updatedActions,
        notifications: updatedNotifications,
        actionHistory: updatedHistory,
      };
    });
  },

  deleteMeeting: (id) => {
    set(state => {
      const updatedMeetings = state.meetings.filter(m => m.id !== id);
      const updatedActions = state.actions.filter(a => a.meetingId !== id);
      const updatedNotifications = state.notifications.filter(n => !state.actions.filter(a => a.meetingId === id).map(a => a.id).includes(n.relatedId));
      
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

  getMeetingById: (id) => {
    return get().meetings.find(m => m.id === id);
  },

  getFilteredMeetings: () => {
    const { meetings, meetingFilters } = get();
    const { search, project, meetingType, attendee, dateFrom, dateTo } = meetingFilters;

    return meetings.filter(meeting => {
      if (search) {
        const searchLower = search.toLowerCase();
        const inTitle = meeting.title.toLowerCase().includes(searchLower);
        const inDiscussion = meeting.discussionPoints.toLowerCase().includes(searchLower);
        const inDecisions = meeting.decisions.toLowerCase().includes(searchLower);
        if (!inTitle && !inDiscussion && !inDecisions) return false;
      }
      if (project && meeting.project !== project) return false;
      if (meetingType && meeting.meetingType !== meetingType) return false;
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
    const { actions, meetings, currentUser, notifications, actionHistory } = get();
    const actionIndex = actions.findIndex(a => a.id === actionId);
    if (actionIndex === -1) return;

    const existingAction = actions[actionIndex];
    if (existingAction.status === status) return;

    const wasNotDone = existingAction.status !== 'done';
    const isNowDone = status === 'done';

    const now = new Date().toISOString();
    const updatedAction: ActionItem = {
      ...existingAction,
      status,
      updatedAt: now,
    };

    const newNotifications: Notification[] = [];
    if (wasNotDone && isNowDone) {
      const meeting = meetings.find(m => m.id === existingAction.meetingId);
      if (meeting && meeting.createdBy !== currentUser.id) {
        const mt = existingAction.meetingTitle || meeting.title;
        newNotifications.push({
          id: generateId('n'),
          type: 'action-completed',
          recipientId: meeting.createdBy,
          content: `${currentUser.name}完成了行动项（来自「${mt}」）：${existingAction.content}`,
          meetingId: existingAction.meetingId,
          meetingTitle: mt,
          relatedId: existingAction.id,
          relatedType: 'action',
          read: false,
          createdAt: now,
        });
      }
    }

    const statusChangeHistory: ActionHistoryLog = {
      id: generateId('h'),
      actionId: existingAction.id,
      meetingId: existingAction.meetingId,
      type: 'status-changed',
      oldStatus: existingAction.status,
      newStatus: status,
      operatorId: currentUser.id,
      operatorName: currentUser.name,
      timestamp: now,
    };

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
      const updatedHistory = [statusChangeHistory, ...state.actionHistory];

      storage.saveActions(updatedActions);
      storage.saveMeetings(updatedMeetings);
      storage.saveNotifications(updatedNotifications);
      storage.saveActionHistory(updatedHistory);

      return {
        actions: updatedActions,
        meetings: updatedMeetings,
        notifications: updatedNotifications,
        actionHistory: updatedHistory,
      };
    });
  },

  reorderActions: (actionIds, status) => {
    const { currentUser, actionHistory } = get();
    let changedActions: { id: string; oldStatus: ActionStatus }[] = [];

    set(state => {
      const now = new Date().toISOString();
      const updatedActions = state.actions.map(action => {
        const index = actionIds.indexOf(action.id);
        if (index !== -1) {
          if (action.status !== status) {
            changedActions.push({ id: action.id, oldStatus: action.status });
          }
          return {
            ...action,
            sortOrder: index,
            status,
            updatedAt: now,
          };
        }
        return action;
      });

      const updatedMeetings = state.meetings.map(meeting => ({
        ...meeting,
        actionItems: meeting.actionItems.map(ai => {
          const updated = updatedActions.find(a => a.id === ai.id);
          return updated || ai;
        }),
      }));

      if (changedActions.length > 0) {
        const changeHistory = changedActions.map(c => ({
          id: generateId('h'),
          actionId: c.id,
          meetingId: updatedActions.find(a => a.id === c.id)?.meetingId || '',
          type: 'status-changed' as const,
          oldStatus: c.oldStatus,
          newStatus: status,
          operatorId: currentUser.id,
          operatorName: currentUser.name,
          timestamp: now,
        }));
        const updatedHistory = [...changeHistory, ...state.actionHistory];
        storage.saveActionHistory(updatedHistory);
        state.actionHistory = updatedHistory;
      }

      storage.saveActions(updatedActions);
      storage.saveMeetings(updatedMeetings);

      return {
        ...state,
        actions: updatedActions,
        meetings: updatedMeetings,
      };
    });
  },

  getFilteredActions: () => {
    const { actions, actionFilters } = get();
    const { search, assignee, meetingId, status, dueDateRange } = actionFilters;

    const getWeekRange = () => {
      const now = new Date();
      const dayOfWeek = now.getDay();
      const monday = new Date(now);
      monday.setDate(now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
      monday.setHours(0, 0, 0, 0);
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      sunday.setHours(23, 59, 59, 999);
      return { start: monday, end: sunday };
    };

    const getNextWeekRange = () => {
      const { start, end } = getWeekRange();
      const nextStart = new Date(start);
      nextStart.setDate(start.getDate() + 7);
      const nextEnd = new Date(end);
      nextEnd.setDate(end.getDate() + 7);
      return { start: nextStart, end: nextEnd };
    };

    return actions
      .filter(action => {
        if (search && !action.content.toLowerCase().includes(search.toLowerCase())) return false;
        if (assignee && action.assigneeId !== assignee) return false;
        if (meetingId && action.meetingId !== meetingId) return false;
        if (status && action.status !== status) return false;
        if (dueDateRange !== 'all') {
          const due = new Date(action.dueDate);
          if (dueDateRange === 'this-week') {
            const { start, end } = getWeekRange();
            if (due < start || due > end) return false;
          } else if (dueDateRange === 'next-week') {
            const { start, end } = getNextWeekRange();
            if (due < start || due > end) return false;
          } else if (dueDateRange === 'overdue') {
            if (!isOverdue(action.dueDate, action.status)) return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (a.status !== b.status) return 0;
        return (a.sortOrder || 0) - (b.sortOrder || 0);
      });
  },

  getActionsByAssignee: (assigneeId) => {
    return get().actions
      .filter(a => a.assigneeId === assigneeId)
      .sort((a, b) => {
        if (a.status !== b.status) {
          const statusOrder = { 'todo': 0, 'in-progress': 1, 'done': 2 };
          return statusOrder[a.status] - statusOrder[b.status];
        }
        return (a.sortOrder || 0) - (b.sortOrder || 0);
      });
  },

  getActionsByMeeting: (meetingId) => {
    return get().actions
      .filter(a => a.meetingId === meetingId)
      .sort((a, b) => {
        if (a.status !== b.status) {
          const statusOrder = { 'todo': 0, 'in-progress': 1, 'done': 2 };
          return statusOrder[a.status] - statusOrder[b.status];
        }
        return (a.sortOrder || 0) - (b.sortOrder || 0);
      });
  },

  getActionHistoryByMeeting: (meetingId) => {
    return get().actionHistory
      .filter(h => h.meetingId === meetingId)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  },

  getActionHistoryByAction: (actionId) => {
    return get().actionHistory
      .filter(h => h.actionId === actionId)
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  },

  markNotificationRead: (notificationId) => {
    const { currentUser } = get();
    set(state => {
      const updatedNotifications = state.notifications.map(n =>
        n.id === notificationId && n.recipientId === currentUser.id ? { ...n, read: true } : n
      );
      storage.saveNotifications(updatedNotifications);
      return { notifications: updatedNotifications };
    });
  },

  markAllNotificationsRead: () => {
    const { currentUser } = get();
    set(state => {
      const updatedNotifications = state.notifications.map(n =>
        n.recipientId === currentUser.id ? { ...n, read: true } : n
      );
      storage.saveNotifications(updatedNotifications);
      return { notifications: updatedNotifications };
    });
  },

  getUnreadNotificationCount: () => {
    const { notifications, currentUser } = get();
    return notifications.filter(n => !n.read && n.recipientId === currentUser.id).length;
  },

  getCurrentUserNotifications: () => {
    const { notifications, currentUser, meetings } = get();
    return notifications
      .filter(n => n.recipientId === currentUser.id)
      .map(n => {
        if (n.meetingId && n.meetingTitle) {
          const meeting = meetings.find(m => m.id === n.meetingId);
          if (meeting && meeting.title !== n.meetingTitle) {
            const oldTitle = n.meetingTitle;
            return {
              ...n,
              meetingTitle: meeting.title,
              content: n.content.replace(
                `（来自「${oldTitle}」）`,
                `（来自「${meeting.title}」）`
              ),
            };
          }
        }
        return n;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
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
