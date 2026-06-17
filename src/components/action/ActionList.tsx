import type { ActionItem } from '@/types';
import StatusBadge from '@/components/common/StatusBadge';
import { Calendar, User, ChevronRight } from 'lucide-react';
import { formatDate, getDaysUntilDue, isOverdue } from '@/utils/actionParser';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store';

interface ActionListProps {
  actions: ActionItem[];
  showMeeting?: boolean;
  emptyText?: string;
}

export default function ActionList({ actions, showMeeting = true, emptyText = '暂无行动项' }: ActionListProps) {
  const navigate = useNavigate();
  const { updateActionStatus, users, currentUser } = useAppStore();

  if (actions.length === 0) {
    return (
      <div className="text-center text-gray-400 py-8">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {actions.map((action, index) => {
        const assignee = users.find(u => u.id === action.assigneeId);
        const daysUntil = getDaysUntilDue(action.dueDate);
        const overdue = isOverdue(action.dueDate, action.status);
        const isAssignee = action.assigneeId === currentUser.id;

        return (
          <div
            key={action.id}
            className="card p-4 hover:shadow-md transition-all animate-slide-up"
            style={{ animationDelay: `${index * 50}ms` }}
          >
            <div className="flex items-start gap-4">
              <div className="flex-1">
                <p className={`text-gray-800 mb-2 ${
                  action.status === 'done' ? 'line-through text-gray-500' : ''
                }`}>
                  {action.content}
                </p>
                <div className="flex items-center gap-4 text-sm text-gray-500">
                  <div className="flex items-center gap-1">
                    <User size={14} />
                    <span>{assignee?.name || action.assigneeName}</span>
                    {isAssignee && <span className="text-primary-400">(我)</span>}
                  </div>
                  <div className={`flex items-center gap-1 ${overdue ? 'text-red-500 font-medium' : ''}`}>
                    <Calendar size={14} />
                    <span>
                      {overdue ? `已逾期 ${Math.abs(daysUntil)} 天` : 
                       daysUntil === 0 ? '今天截止' : 
                       `${formatDate(action.dueDate)} (${daysUntil > 0 ? `${daysUntil}天后` : `${Math.abs(daysUntil)}天前`})`}
                    </span>
                  </div>
                  {showMeeting && (
                    <span className="text-gray-400">
                      来源：{action.meetingTitle}
                    </span>
                  )}
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <StatusBadge status={action.status} />
                {isAssignee && action.status !== 'done' && (
                  <button
                    onClick={() => updateActionStatus(action.id, 'done')}
                    className="btn btn-success text-xs py-1 px-3"
                  >
                    完成
                  </button>
                )}
                <button
                  onClick={() => navigate(`/meetings/${action.meetingId}`)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <ChevronRight size={16} className="text-gray-400" />
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
