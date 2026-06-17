import type { User, Meeting, ActionItem, Notification, ActionHistoryLog } from '@/types';

export const mockUsers: User[] = [
  { id: 'u1', name: '张明', email: 'zhangming@example.com', avatar: '👨‍💼', role: 'admin' },
  { id: 'u2', name: '李华', email: 'lihua@example.com', avatar: '👩‍💻', role: 'member' },
  { id: 'u3', name: '王强', email: 'wangqiang@example.com', avatar: '👨‍🔬', role: 'member' },
  { id: 'u4', name: '刘芳', email: 'liufang@example.com', avatar: '👩‍🎨', role: 'member' },
  { id: 'u5', name: '陈伟', email: 'chenwei@example.com', avatar: '👨‍💻', role: 'member' },
];

const today = new Date();
const formatDate = (d: Date) => d.toISOString().split('T')[0];
const daysAgo = (n: number) => {
  const d = new Date(today);
  d.setDate(d.getDate() - n);
  return formatDate(d);
};
const daysLater = (n: number) => {
  const d = new Date(today);
  d.setDate(d.getDate() + n);
  return formatDate(d);
};

export const mockActions: ActionItem[] = [
  {
    id: 'a1',
    meetingId: 'm1',
    meetingTitle: '产品迭代周会 - 第12周',
    content: '完成会议纪要模块的API设计文档',
    assigneeId: 'u2',
    assigneeName: '李华',
    dueDate: daysLater(3),
    status: 'in-progress',
    sortOrder: 0,
    createdAt: daysAgo(1),
    updatedAt: daysAgo(1),
    createdBy: 'u1',
  },
  {
    id: 'a2',
    meetingId: 'm1',
    meetingTitle: '产品迭代周会 - 第12周',
    content: '准备行动项追踪功能的原型设计',
    assigneeId: 'u4',
    assigneeName: '刘芳',
    dueDate: daysLater(5),
    status: 'todo',
    sortOrder: 0,
    createdAt: daysAgo(1),
    updatedAt: daysAgo(1),
    createdBy: 'u1',
  },
  {
    id: 'a3',
    meetingId: 'm2',
    meetingTitle: '技术架构评审会',
    content: '完成数据库表结构设计并提交审核',
    assigneeId: 'u3',
    assigneeName: '王强',
    dueDate: daysLater(2),
    status: 'todo',
    sortOrder: 0,
    createdAt: daysAgo(2),
    updatedAt: daysAgo(2),
    createdBy: 'u1',
  },
  {
    id: 'a4',
    meetingId: 'm2',
    meetingTitle: '技术架构评审会',
    content: '评估拖拽库@dnd-kit的性能表现',
    assigneeId: 'u5',
    assigneeName: '陈伟',
    dueDate: daysAgo(1),
    status: 'done',
    sortOrder: 0,
    createdAt: daysAgo(5),
    updatedAt: daysAgo(1),
    createdBy: 'u1',
  },
  {
    id: 'a5',
    meetingId: 'm3',
    meetingTitle: '项目进度同步会',
    content: '整理Q3季度产品路线图并同步给团队',
    assigneeId: 'u1',
    assigneeName: '张明',
    dueDate: daysLater(7),
    status: 'todo',
    sortOrder: 0,
    createdAt: daysAgo(3),
    updatedAt: daysAgo(3),
    createdBy: 'u1',
  },
  {
    id: 'a6',
    meetingId: 'm3',
    meetingTitle: '项目进度同步会',
    content: '修复用户反馈的3个高优先级Bug',
    assigneeId: 'u2',
    assigneeName: '李华',
    dueDate: daysLater(1),
    status: 'in-progress',
    sortOrder: 1,
    createdAt: daysAgo(3),
    updatedAt: daysAgo(1),
    createdBy: 'u1',
  },
];

export const mockMeetings: Meeting[] = [
  {
    id: 'm1',
    title: '产品迭代周会 - 第12周',
    meetingType: '产品周会',
    project: '智能办公平台',
    date: daysAgo(1),
    startTime: '10:00',
    endTime: '11:30',
    attendees: ['u1', 'u2', 'u3', 'u4'],
    attendeeNames: ['张明', '李华', '王强', '刘芳'],
    discussionPoints: `讨论了新版本功能优先级，确定了Q3 roadmap。

主要议题：
1. 会议纪要模块的功能边界
2. 行动项追踪的用户体验设计
3. 邮件通知功能的实现方案

@李华 介绍了后端API的初步设计思路，@刘芳 展示了几个交互原型方案。`,
    decisions: `1. 优先开发会议纪要模块，目标下月底上线
2. 行动项追踪功能采用拖拽式看板设计
3. 邮件通知使用模板化内容，内嵌个人待办清单
4. @王强 负责数据库设计评审`,
    actionItems: mockActions.filter(a => a.meetingId === 'm1'),
    createdBy: 'u1',
    createdAt: daysAgo(1) + 'T11:30:00Z',
    updatedAt: daysAgo(1) + 'T11:30:00Z',
  },
  {
    id: 'm2',
    title: '技术架构评审会',
    meetingType: '技术评审',
    project: '智能办公平台',
    date: daysAgo(4),
    startTime: '14:00',
    endTime: '16:00',
    attendees: ['u1', 'u3', 'u5'],
    attendeeNames: ['张明', '王强', '陈伟'],
    discussionPoints: `评审了智能办公平台的技术架构方案。

重点讨论：
- 前端状态管理方案选择（Zustand vs Redux）
- 数据持久化策略
- 拖拽功能的性能考量

最终确定使用Zustand管理全局状态，localStorage作为临时数据存储。`,
    decisions: `1. 采用Zustand作为状态管理方案
2. 使用@dnd-kit实现看板拖拽功能
3. 第一阶段使用localStorage模拟后端，后续对接真实API
4. @陈伟 #Action 完成数据库表结构设计并提交审核，截止:${daysLater(2)}`,
    actionItems: mockActions.filter(a => a.meetingId === 'm2'),
    createdBy: 'u1',
    createdAt: daysAgo(4) + 'T16:00:00Z',
    updatedAt: daysAgo(4) + 'T16:00:00Z',
  },
  {
    id: 'm3',
    title: '项目进度同步会',
    meetingType: '项目同步',
    project: '智能办公平台',
    date: daysAgo(7),
    startTime: '09:30',
    endTime: '10:30',
    attendees: ['u1', 'u2', 'u3', 'u4', 'u5'],
    attendeeNames: ['张明', '李华', '王强', '刘芳', '陈伟'],
    discussionPoints: `同步了Q2季度项目完成情况，讨论Q3计划。

各模块进度：
- 前端：85%，待优化用户体验
- 后端：70%，API接口开发中
- 设计：90%，仅剩高保真调整`,
    decisions: `1. Q3重点推进会议纪要和行动项追踪功能
2. 每周五下午进行进度同步
3. @张明 #Action 整理Q3季度产品路线图并同步给团队，截止:${daysLater(7)}
4. @李华 #Action 修复用户反馈的3个高优先级Bug，截止:${daysLater(1)}`,
    actionItems: mockActions.filter(a => a.meetingId === 'm3'),
    createdBy: 'u1',
    createdAt: daysAgo(7) + 'T10:30:00Z',
    updatedAt: daysAgo(7) + 'T10:30:00Z',
  },
  {
    id: 'm4',
    title: '产品周会 - 第11周',
    meetingType: '产品周会',
    project: '智能办公平台',
    date: daysAgo(8),
    startTime: '10:00',
    endTime: '11:00',
    attendees: ['u1', 'u2', 'u4'],
    attendeeNames: ['张明', '李华', '刘芳'],
    discussionPoints: `回顾了上周工作，讨论本周计划。`,
    decisions: `1. 完成用户调研问卷设计
2. @刘芳 #Action 优化首页仪表盘设计，截止:${daysAgo(5)}`,
    actionItems: [],
    createdBy: 'u1',
    createdAt: daysAgo(8) + 'T11:00:00Z',
    updatedAt: daysAgo(8) + 'T11:00:00Z',
  },
];

export const mockNotifications: Notification[] = [
  {
    id: 'n1',
    type: 'action-assigned',
    recipientId: 'u1',
    content: '张明给你分配了新的行动项（来自「产品迭代周会 - 第12周」）：完成会议纪要模块的API设计文档',
    meetingId: 'm1',
    meetingTitle: '产品迭代周会 - 第12周',
    relatedId: 'a1',
    relatedType: 'action',
    read: false,
    createdAt: daysAgo(1) + 'T11:30:00Z',
  },
  {
    id: 'n2',
    type: 'action-assigned',
    recipientId: 'u4',
    content: '张明给你分配了新的行动项（来自「产品迭代周会 - 第12周」）：准备行动项追踪功能的原型设计',
    meetingId: 'm1',
    meetingTitle: '产品迭代周会 - 第12周',
    relatedId: 'a2',
    relatedType: 'action',
    read: false,
    createdAt: daysAgo(1) + 'T11:30:00Z',
  },
  {
    id: 'n3',
    type: 'action-completed',
    recipientId: 'u1',
    content: '陈伟完成了行动项（来自「技术架构评审会」）：评估拖拽库@dnd-kit的性能表现',
    meetingId: 'm2',
    meetingTitle: '技术架构评审会',
    relatedId: 'a4',
    relatedType: 'action',
    read: false,
    createdAt: daysAgo(1) + 'T09:00:00Z',
  },
  {
    id: 'n4',
    type: 'action-assigned',
    recipientId: 'u1',
    content: '张明给你分配了新的行动项（来自「项目进度同步会」）：整理Q3季度产品路线图并同步给团队',
    meetingId: 'm3',
    meetingTitle: '项目进度同步会',
    relatedId: 'a5',
    relatedType: 'action',
    read: true,
    createdAt: daysAgo(3) + 'T10:30:00Z',
  },
  {
    id: 'n5',
    type: 'action-assigned',
    recipientId: 'u2',
    content: '张明给你分配了新的行动项（来自「项目进度同步会」）：修复用户反馈的3个高优先级Bug',
    meetingId: 'm3',
    meetingTitle: '项目进度同步会',
    relatedId: 'a6',
    relatedType: 'action',
    read: true,
    createdAt: daysAgo(3) + 'T10:30:00Z',
  },
  {
    id: 'n6',
    type: 'action-completed',
    recipientId: 'u1',
    content: '王强完成了行动项（来自「技术架构评审会」）：完成数据库表结构设计并提交审核',
    meetingId: 'm2',
    meetingTitle: '技术架构评审会',
    relatedId: 'a3',
    relatedType: 'action',
    read: false,
    createdAt: daysAgo(0) + 'T09:00:00Z',
  },
];

export const mockActionHistory: ActionHistoryLog[] = [
  {
    id: 'h1',
    actionId: 'a1',
    meetingId: 'm1',
    type: 'created',
    operatorId: 'u1',
    operatorName: '张明',
    timestamp: daysAgo(1) + 'T11:30:00Z',
  },
  {
    id: 'h2',
    actionId: 'a1',
    meetingId: 'm1',
    type: 'status-changed',
    oldStatus: 'todo',
    newStatus: 'in-progress',
    operatorId: 'u2',
    operatorName: '李华',
    timestamp: daysAgo(1) + 'T14:00:00Z',
  },
  {
    id: 'h3',
    actionId: 'a2',
    meetingId: 'm1',
    type: 'created',
    operatorId: 'u1',
    operatorName: '张明',
    timestamp: daysAgo(1) + 'T11:30:00Z',
  },
  {
    id: 'h4',
    actionId: 'a3',
    meetingId: 'm2',
    type: 'created',
    operatorId: 'u1',
    operatorName: '张明',
    timestamp: daysAgo(4) + 'T16:00:00Z',
  },
  {
    id: 'h5',
    actionId: 'a3',
    meetingId: 'm2',
    type: 'status-changed',
    oldStatus: 'todo',
    newStatus: 'in-progress',
    operatorId: 'u3',
    operatorName: '王强',
    timestamp: daysAgo(2) + 'T10:00:00Z',
  },
  {
    id: 'h6',
    actionId: 'a3',
    meetingId: 'm2',
    type: 'status-changed',
    oldStatus: 'in-progress',
    newStatus: 'done',
    operatorId: 'u3',
    operatorName: '王强',
    timestamp: daysAgo(0) + 'T09:00:00Z',
  },
  {
    id: 'h7',
    actionId: 'a4',
    meetingId: 'm2',
    type: 'created',
    operatorId: 'u1',
    operatorName: '张明',
    timestamp: daysAgo(5) + 'T16:00:00Z',
  },
  {
    id: 'h8',
    actionId: 'a4',
    meetingId: 'm2',
    type: 'status-changed',
    oldStatus: 'todo',
    newStatus: 'in-progress',
    operatorId: 'u5',
    operatorName: '陈伟',
    timestamp: daysAgo(3) + 'T11:00:00Z',
  },
  {
    id: 'h9',
    actionId: 'a4',
    meetingId: 'm2',
    type: 'status-changed',
    oldStatus: 'in-progress',
    newStatus: 'done',
    operatorId: 'u5',
    operatorName: '陈伟',
    timestamp: daysAgo(1) + 'T18:00:00Z',
  },
  {
    id: 'h10',
    actionId: 'a5',
    meetingId: 'm3',
    type: 'created',
    operatorId: 'u1',
    operatorName: '张明',
    timestamp: daysAgo(7) + 'T10:30:00Z',
  },
  {
    id: 'h11',
    actionId: 'a6',
    meetingId: 'm3',
    type: 'created',
    operatorId: 'u1',
    operatorName: '张明',
    timestamp: daysAgo(7) + 'T10:30:00Z',
  },
  {
    id: 'h12',
    actionId: 'a6',
    meetingId: 'm3',
    type: 'status-changed',
    oldStatus: 'todo',
    newStatus: 'in-progress',
    operatorId: 'u2',
    operatorName: '李华',
    timestamp: daysAgo(1) + 'T09:00:00Z',
  },
];

export const currentUser = mockUsers[0];

export const meetingTypes = ['产品周会', '技术评审', '项目同步', '需求评审', '团队例会', '其他'];
export const projects = ['智能办公平台', '客户管理系统', '数据分析平台', '移动端App', '其他'];
