import { useAppStore } from '@/store';
import StatsCard from '@/components/dashboard/StatsCard';
import RecentMeetings from '@/components/dashboard/RecentMeetings';
import ActionList from '@/components/action/ActionList';
import { FileText, ListTodo, CheckCircle2, AlertTriangle, Plus, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Dashboard() {
  const navigate = useNavigate();
  const { getStats, currentUser, actions } = useAppStore();
  const stats = getStats();

  const myPendingActions = actions
    .filter(a => a.assigneeId === currentUser.id && a.status !== 'done')
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 5);

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            你好，{currentUser.name} 👋
          </h1>
          <p className="text-gray-500 mt-1">以下是你的工作概览</p>
        </div>
        <button
          onClick={() => navigate('/meetings/new')}
          className="btn btn-primary"
        >
          <Plus size={18} />
          创建纪要
        </button>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatsCard
          title="会议总数"
          value={stats.totalMeetings}
          icon={<FileText size={24} className="text-primary-500" />}
          color="bg-primary-50"
          subtitle="全部会议纪要"
        />
        <StatsCard
          title="我的待办"
          value={stats.pendingActions}
          icon={<ListTodo size={24} className="text-amber-500" />}
          color="bg-amber-50"
          subtitle="待处理行动项"
        />
        <StatsCard
          title="已完成"
          value={stats.completedActions}
          icon={<CheckCircle2 size={24} className="text-emerald-500" />}
          color="bg-emerald-50"
          subtitle={`完成率 ${stats.completionRate}%`}
        />
        <StatsCard
          title="已逾期"
          value={stats.overdueActions}
          icon={<AlertTriangle size={24} className="text-red-500" />}
          color="bg-red-50"
          subtitle="需要尽快处理"
        />
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2">
          <RecentMeetings />
        </div>
        <div>
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-800">我的待办</h3>
              <button
                onClick={() => navigate('/my-tasks')}
                className="text-sm text-primary-400 hover:text-primary-500 flex items-center gap-1"
              >
                查看全部
                <ArrowRight size={14} />
              </button>
            </div>
            <ActionList
              actions={myPendingActions}
              showMeeting={true}
              emptyText="暂无待办事项，太棒了！🎉"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
