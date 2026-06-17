## 1. 架构设计

```mermaid
graph TD
    A["前端 React + Vite"] --> B["状态管理<br/>React Context + useReducer"]
    A --> C["路由<br/>React Router v6"]
    A --> D["UI 组件<br/>TailwindCSS + Lucide Icons"]
    A --> E["数据持久化<br/>localStorage + Mock API"]
    B --> F["会议纪要模块"]
    B --> G["行动项模块"]
    B --> H["用户模块"]
    B --> I["通知模块"]
    F --> J["数据存储<br/>Mock Data Service"]
    G --> J
    H --> J
    I --> K["邮件功能<br/>模拟邮件服务"]
```

## 2. 技术说明

- **前端框架**：React@18 + TypeScript + Vite@5
- **构建工具**：Vite (vite-init 初始化)
- **样式方案**：TailwindCSS@3.4.14
- **路由管理**：React Router v6
- **状态管理**：React Context + useReducer（轻量级，无需Redux）
- **图标库**：Lucide React
- **拖拽库**：@dnd-kit/core + @dnd-kit/sortable（看板拖拽）
- **富文本编辑**：自定义ContentEditable组件（轻量级，满足@提及和#Action标签需求）
- **数据存储**：localStorage + Mock数据服务（模拟后端API）
- **后端**：无，纯前端实现，数据持久化到localStorage
- **数据库**：无，使用localStorage模拟

## 3. 路由定义

| 路由路径 | 页面名称 | 用途说明 |
|----------|----------|----------|
| `/` | 仪表盘首页 | 数据概览、快速操作入口 |
| `/meetings` | 纪要列表页 | 所有会议纪要列表、搜索过滤 |
| `/meetings/new` | 创建纪要页 | 新建会议纪要 |
| `/meetings/:id` | 纪要详情页 | 查看/编辑单个会议纪要 |
| `/actions` | 行动项看板 | 行动项看板视图、拖拽更新 |
| `/my-tasks` | 个人待办 | 个人相关行动项列表 |
| `/users` | 用户管理 | 团队成员列表（模拟数据） |

## 4. 类型定义（TypeScript）

```typescript
// 用户类型
interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: 'member' | 'admin';
}

// 行动项状态
type ActionStatus = 'todo' | 'in-progress' | 'done';

// 行动项类型
interface ActionItem {
  id: string;
  meetingId: string;
  content: string;
  assigneeId: string;
  assigneeName: string;
  dueDate: string;
  status: ActionStatus;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

// 会议纪要类型
interface Meeting {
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

// 通知类型
interface Notification {
  id: string;
  type: 'action-completed' | 'meeting-created' | 'action-assigned';
  recipientId: string;
  content: string;
  relatedId: string;
  read: boolean;
  createdAt: string;
}

// 应用状态
interface AppState {
  users: User[];
  meetings: Meeting[];
  actions: ActionItem[];
  notifications: Notification[];
  currentUser: User;
}
```

## 5. 数据模型（ER图）

```mermaid
erDiagram
    USER ||--o{ MEETING : creates
    USER ||--o{ ACTION_ITEM : assigned
    USER ||--o{ NOTIFICATION : receives
    MEETING ||--o{ ACTION_ITEM : contains
    MEETING }o--|| USER : "attended by"

    USER {
        string id PK
        string name
        string email
        string avatar
        string role
    }

    MEETING {
        string id PK
        string title
        string meetingType
        string project
        string date
        string attendees FK
        string discussionPoints
        string decisions
        string createdBy FK
    }

    ACTION_ITEM {
        string id PK
        string meetingId FK
        string content
        string assigneeId FK
        string dueDate
        string status
        string createdBy FK
    }

    NOTIFICATION {
        string id PK
        string type
        string recipientId FK
        string content
        string relatedId
        boolean read
    }
```

## 6. Mock 数据结构

```typescript
// 模拟用户数据
const mockUsers: User[] = [
  { id: 'u1', name: '张明', email: 'zhangming@example.com', avatar: '👨‍💼', role: 'admin' },
  { id: 'u2', name: '李华', email: 'lihua@example.com', avatar: '👩‍💻', role: 'member' },
  { id: 'u3', name: '王强', email: 'wangqiang@example.com', avatar: '👨‍🔬', role: 'member' },
  { id: 'u4', name: '刘芳', email: 'liufang@example.com', avatar: '👩‍🎨', role: 'member' },
  { id: 'u5', name: '陈伟', email: 'chenwei@example.com', avatar: '👨‍💻', role: 'member' },
];

// 模拟会议数据
const mockMeetings: Meeting[] = [
  {
    id: 'm1',
    title: '产品迭代周会 - 第12周',
    meetingType: '产品周会',
    project: '智能办公平台',
    date: '2026-06-16',
    startTime: '10:00',
    endTime: '11:30',
    attendees: ['u1', 'u2', 'u3', 'u4'],
    attendeeNames: ['张明', '李华', '王强', '刘芳'],
    discussionPoints: '讨论了新版本功能优先级，确定了Q3 roadmap...',
    decisions: '1. 优先开发会议纪要模块\n2. 行动项追踪功能下月上线',
    actionItems: [...],
    createdBy: 'u1',
    createdAt: '2026-06-16T10:00:00Z',
    updatedAt: '2026-06-16T11:30:00Z',
  },
];
```

## 7. 核心模块设计

### 7.1 会议纪要模块
- **MeetingContext**: 管理会议数据的增删改查
- **createMeeting()**: 创建新会议，自动提取行动项
- **updateMeeting()**: 更新会议内容
- **searchMeetings()**: 全文搜索，支持按项目、参会人过滤
- **getUnfinishedActionsFromLastMeeting()**: 获取上次同类会议未完成行动项
- **sendMeetingEmail()**: 模拟发送邮件功能

### 7.2 行动项模块
- **ActionContext**: 管理行动项状态
- **extractActionsFromContent()**: 从富文本中解析@提及和#Action标签
- **updateActionStatus()**: 更新行动项状态（支持拖拽）
- **getActionsByAssignee()**: 按负责人筛选行动项
- **getActionsByMeeting()**: 按会议筛选行动项

### 7.3 富文本解析模块
- 正则匹配 `@用户名` 和 `#Action` 标签
- 自动提取行动项内容、负责人
- 支持设定截止日期语法：`@李华 #Action 完成API设计，截止:2026-06-20`

### 7.4 通知模块
- 行动项完成时自动通知纪要创建人
- 行动项分配时通知负责人
- 未读消息计数

## 8. 组件目录结构

```
src/
├── components/
│   ├── layout/
│   │   ├── Layout.tsx          # 主布局
│   │   ├── Sidebar.tsx         # 侧边导航
│   │   └── Header.tsx          # 顶部栏
│   ├── meeting/
│   │   ├── MeetingForm.tsx     # 会议表单
│   │   ├── MeetingCard.tsx     # 会议卡片
│   │   ├── MeetingList.tsx     # 会议列表
│   │   └── RichEditor.tsx      # 富文本编辑器
│   ├── action/
│   │   ├── ActionCard.tsx      # 行动项卡片
│   │   ├── ActionKanban.tsx    # 看板视图
│   │   ├── ActionColumn.tsx    # 看板列
│   │   └── ActionList.tsx      # 行动项列表
│   ├── common/
│   │   ├── UserAvatar.tsx      # 用户头像
│   │   ├── SearchBar.tsx       # 搜索框
│   │   ├── DatePicker.tsx      # 日期选择
│   │   ├── StatusBadge.tsx     # 状态标签
│   │   └── NotificationBell.tsx # 通知铃铛
│   └── dashboard/
│       ├── StatsCard.tsx       # 统计卡片
│       └── RecentMeetings.tsx  # 最近会议
├── contexts/
│   ├── MeetingContext.tsx      # 会议状态管理
│   ├── ActionContext.tsx       # 行动项状态管理
│   └── UserContext.tsx         # 用户状态管理
├── types/
│   └── index.ts                # 类型定义
├── utils/
│   ├── actionParser.ts         # 行动项解析
│   ├── emailService.ts         # 邮件服务
│   ├── storage.ts              # 本地存储
│   └── mockData.ts             # Mock数据
├── pages/
│   ├── Dashboard.tsx           # 仪表盘
│   ├── MeetingList.tsx         # 会议列表
│   ├── MeetingDetail.tsx       # 会议详情
│   ├── CreateMeeting.tsx       # 创建会议
│   ├── ActionKanban.tsx        # 行动项看板
│   └── MyTasks.tsx             # 个人待办
├── App.tsx
├── main.tsx
└── index.css
```
