import type { Meeting, ActionItem, User } from '@/types';
import { highlightContent } from './actionParser';

export interface EmailContent {
  to: string[];
  subject: string;
  html: string;
}

export function generateMeetingEmail(
  meeting: Meeting,
  users: User[],
  creatorName: string
): EmailContent {
  const attendeeEmails = meeting.attendees
    .map(id => users.find(u => u.id === id)?.email)
    .filter(Boolean) as string[];

  const subject = `【会议纪要】${meeting.title}`;

  const html = generateEmailHtml(meeting, users, creatorName);

  return {
    to: attendeeEmails,
    subject,
    html,
  };
}

function generateEmailHtml(meeting: Meeting, users: User[], creatorName: string): string {
  const actionsByAssignee = groupActionsByAssignee(meeting.actionItems);
  const discussionHtml = highlightContent(meeting.discussionPoints, users);
  const decisionsHtml = highlightContent(meeting.decisions, users);

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #333;">
      <div style="background: linear-gradient(135deg, #1e3a5f 0%, #3b82f6 100%); padding: 24px; border-radius: 8px 8px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 20px;">${meeting.title}</h1>
        <p style="color: rgba(255,255,255,0.9); margin: 8px 0 0 0; font-size: 14px;">
          ${formatDate(meeting.date)} ${meeting.startTime} - ${meeting.endTime}
        </p>
      </div>
      
      <div style="background: white; padding: 24px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
        <div style="margin-bottom: 20px;">
          <h2 style="font-size: 14px; color: #6b7280; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 0.5px;">项目</h2>
          <p style="margin: 0; font-size: 15px;">${meeting.project} · ${meeting.meetingType}</p>
        </div>
        
        <div style="margin-bottom: 20px;">
          <h2 style="font-size: 14px; color: #6b7280; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 0.5px;">参会人</h2>
          <div style="display: flex; flex-wrap: wrap; gap: 8px;">
            ${meeting.attendeeNames.map(name => `
              <span style="background: #f3f4f6; padding: 4px 12px; border-radius: 20px; font-size: 13px;">${name}</span>
            `).join('')}
          </div>
        </div>
        
        <div style="margin-bottom: 20px;">
          <h2 style="font-size: 14px; color: #6b7280; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 0.5px;">讨论要点</h2>
          <div style="background: #f9fafb; padding: 16px; border-radius: 6px; line-height: 1.6; font-size: 14px; white-space: pre-wrap;">${discussionHtml}</div>
        </div>
        
        <div style="margin-bottom: 20px;">
          <h2 style="font-size: 14px; color: #6b7280; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 0.5px;">决策结论</h2>
          <div style="background: #eff6ff; padding: 16px; border-radius: 6px; line-height: 1.6; font-size: 14px; white-space: pre-wrap;">${decisionsHtml}</div>
        </div>
        
        <div style="border-top: 1px solid #e5e7eb; padding-top: 20px;">
          <h2 style="font-size: 14px; color: #6b7280; margin: 0 0 16px 0; text-transform: uppercase; letter-spacing: 0.5px;">📋 您的待办事项</h2>
          ${renderPersonalActions(actionsByAssignee, users)}
        </div>
        
        <div style="margin-top: 24px; padding-top: 20px; border-top: 1px solid #e5e7eb; text-align: center; color: #9ca3af; font-size: 12px;">
          <p>此邮件由会议纪要系统自动发送</p>
          <p>创建人：${creatorName}</p>
        </div>
      </div>
    </div>
  `;
}

function groupActionsByAssignee(actions: ActionItem[]): Map<string, ActionItem[]> {
  const map = new Map<string, ActionItem[]>();
  actions.forEach(action => {
    if (!map.has(action.assigneeId)) {
      map.set(action.assigneeId, []);
    }
    map.get(action.assigneeId)!.push(action);
  });
  return map;
}

function renderPersonalActions(
  actionsByAssignee: Map<string, ActionItem[]>,
  users: User[]
): string {
  let html = '';
  
  actionsByAssignee.forEach((actions, assigneeId) => {
    const user = users.find(u => u.id === assigneeId);
    if (!user) return;
    
    const statusColors: Record<string, string> = {
      'todo': '#6b7280',
      'in-progress': '#f59e0b',
      'done': '#10b981',
    };
    
    const statusLabels: Record<string, string> = {
      'todo': '未开始',
      'in-progress': '进行中',
      'done': '已完成',
    };
    
    html += `
      <div style="margin-bottom: 16px;">
        <h3 style="font-size: 14px; margin: 0 0 8px 0; color: #374151;">
          ${user.avatar} ${user.name}
        </h3>
        <div style="display: flex; flex-direction: column; gap: 8px;">
          ${actions.map(action => `
            <div style="background: white; border: 1px solid #e5e7eb; border-radius: 6px; padding: 12px;">
              <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 12px;">
                <div style="flex: 1;">
                  <p style="margin: 0 0 8px 0; font-size: 14px; color: #1f2937;">${action.content}</p>
                  <div style="display: flex; gap: 12px; font-size: 12px;">
                    <span style="color: #6b7280;">📅 截止：${formatDate(action.dueDate)}</span>
                    <span style="display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 12px; background: ${statusColors[action.status]}20; color: ${statusColors[action.status]};">
                      ${statusLabels[action.status]}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  });
  
  if (!html) {
    html = '<p style="color: #9ca3af; font-size: 14px;">暂无待办事项</p>';
  }
  
  return html;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function sendEmailMock(email: EmailContent): Promise<boolean> {
  console.log('📧 发送模拟邮件：', email);
  return new Promise(resolve => {
    setTimeout(() => {
      console.log('✅ 邮件发送成功！');
      resolve(true);
    }, 1000);
  });
}
