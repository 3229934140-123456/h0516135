import { useState } from 'react';
import { useAppStore } from '@/store';
import ActionList from '@/components/action/ActionList';
import { Filter, ListTodo, Clock, CheckCircle2, AlertTriangle } from 'lucide-react';
import type { ActionStatus } from '@/types';

const statusTabs = [
  { key: '', label: '全部', icon: ListTodo },
  { key: 'todo', label: '未开始', icon: Clock },
  { key: 'in-progress', label: '进行中', icon: Clock },
  { key: 'done', label: '已完成', icon: CheckCircle2 },
];

export default function MyTasks() {
  const { actions, currentUser, actionFilters, setActionFilters } = useAppStore();
  const [activeTab, setActiveTab] = useState<ActionStatus | ''>('');

  const myActions = actions
    .filter(a => a.assigneeId === currentUser.id)
    .filter(a => activeTab ? a.status === activeTab : true)
    .sort((a, b) => {
      if (a.status === 'done' && b.status !== 'done') return 1;
      if (a.status !== 'done' && b.status === 'done') return -1;
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    });

  const overdueCount = actions.filter(
    a => a.assigneeId === currentUser.id && 
    a.status !== 'done' && 
    new Date(a.dueDate) < new Date()
  ).length;

  const stats = {
    total: actions.filter(a => a.assigneeId === currentUser.id).length,
    todo: actions.filter(a => a.assigneeId === currentUser.id && a.status === 'todo').length,
    inProgress: actions.filter(a => a.assigneeId === currentUser.id && a.status === 'in-progress').length,
    done: actions.filter(a => a.assigneeId === currentUser.id && a.status === 'done').length,
  };

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">我的待办</h1>
          <p className="text-gray-500 mt-1">管理和追踪分配给你的行动项</p>
        </div>
        {overdueCount > 0 && (
          <div className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-lg">
            <AlertTriangle size={18} />
            <span className="font-medium">{overdueCount} 项已逾期</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary-50 rounded-lg">
              <ListTodo size={20} className="text-primary-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
              <p className="text-xs text-gray-500">总计</p>
            </div>
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gray-50 rounded-lg">
              <Clock size={20} className="text-gray-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{stats.todo}</p>
              <p className="text-xs text-gray-500">未开始</p>
            </div>
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-50 rounded-lg">
              <Clock size={20} className="text-amber-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{stats.inProgress}</p>
              <p className="text-xs text-gray-500">进行中</p>
            </div>
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-50 rounded-lg">
              <CheckCircle2 size={20} className="text-emerald-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{stats.done}</p>
              <p className="text-xs text-gray-500">已完成</p>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="border-b border-gray-100">
          <div className="flex">
            {statusTabs.map(tab => {
              const Icon = tab.icon;
              const count = tab.key === '' ? stats.total : stats[tab.key as keyof typeof stats];
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key as ActionStatus | '')}
                  className={`flex items-center gap-2 px-6 py-4 border-b-2 transition-colors ${
                    activeTab === tab.key
                      ? 'border-primary-500 text-primary-600 font-medium'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <Icon size={16} />
                  {tab.label}
                  <span className={`px-2 py-0.5 rounded-full text-xs ${
                    activeTab === tab.key ? 'bg-primary-50 text-primary-600' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-6">
          <ActionList
            actions={myActions}
            showMeeting={true}
            emptyText={
              activeTab === 'done'
                ? '还没有已完成的行动项，加油！💪'
                : activeTab === 'todo'
                ? '没有待开始的行动项，太棒了！🎉'
                : activeTab === 'in-progress'
                ? '没有进行中的行动项，效率很高！👏'
                : '暂无待办事项，去创造一些吧！📝'
            }
          />
        </div>
      </div>
    </div>
  );
}
