import type { ActionItem, User } from '@/types';

export interface ParsedAction {
  content: string;
  assigneeName: string;
  dueDate: string;
}

const actionRegex = /@(\S+)\s+#Action\s+([^，。\n]+)(?:[，,]\s*截止[：:]\s*(\d{4}-\d{2}-\d{2}))?/g;
const mentionRegex = /@(\S+)/g;

export function parseActionsFromContent(content: string, users: User[]): ParsedAction[] {
  const actions: ParsedAction[] = [];
  let match;

  while ((match = actionRegex.exec(content)) !== null) {
    const assigneeName = match[1];
    const actionContent = match[2].trim();
    const dueDate = match[3] || getDefaultDueDate();

    const user = users.find(u => u.name === assigneeName);
    if (user) {
      actions.push({
        content: actionContent,
        assigneeName,
        dueDate,
      });
    }
  }

  return actions;
}

export function parseMentions(content: string, users: User[]): User[] {
  const mentions: User[] = [];
  let match;

  while ((match = mentionRegex.exec(content)) !== null) {
    const userName = match[1];
    const user = users.find(u => u.name === userName);
    if (user && !mentions.find(m => m.id === user.id)) {
      mentions.push(user);
    }
  }

  return mentions;
}

export function highlightContent(content: string, users: User[]): string {
  let highlighted = content;

  highlighted = highlighted.replace(mentionRegex, (match, name) => {
    const user = users.find(u => u.name === name);
    return user ? `<span class="mention">${match}</span>` : match;
  });

  highlighted = highlighted.replace(/#Action/g, '<span class="action-tag">#Action</span>');

  return highlighted;
}

export function createActionItem(
  parsed: ParsedAction,
  meetingId: string,
  meetingTitle: string,
  users: User[],
  createdBy: string,
  sortOrder: number = 0
): ActionItem | null {
  const user = users.find(u => u.name === parsed.assigneeName);
  if (!user) return null;

  return {
    id: `a${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    meetingId,
    meetingTitle,
    content: parsed.content,
    assigneeId: user.id,
    assigneeName: user.name,
    dueDate: parsed.dueDate,
    status: 'todo',
    sortOrder,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy,
  };
}

function getDefaultDueDate(): string {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  return date.toISOString().split('T')[0];
}

export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function formatDateTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getDaysUntilDue(dueDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate);
  due.setHours(0, 0, 0, 0);
  const diff = due.getTime() - today.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function isOverdue(dueDate: string, status: string): boolean {
  return status !== 'done' && getDaysUntilDue(dueDate) < 0;
}

export function generateId(prefix: string): string {
  return `${prefix}${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
