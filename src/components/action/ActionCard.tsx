import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Calendar, User } from 'lucide-react';
import type { ActionItem } from '@/types';
import StatusBadge from '@/components/common/StatusBadge';
import { formatDate, getDaysUntilDue, isOverdue } from '@/utils/actionParser';
import { useAppStore } from '@/store';
import { useNavigate } from 'react-router-dom';

interface ActionCardProps {
  action: ActionItem;
  draggable?: boolean;
}

export default function ActionCard({ action, draggable = true }: ActionCardProps) {
  const navigate = useNavigate();
  const { users } = useAppStore();
  const assignee = users.find(u => u.id === action.assigneeId);
  
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: action.id,
    disabled: !draggable,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const daysUntil = getDaysUntilDue(action.dueDate);
  const overdue = isOverdue(action.dueDate, action.status);

  const handleClick = (e: React.MouseEvent) => {
    if (!isDragging) {
      e.stopPropagation();
      navigate(`/meetings/${action.meetingId}`);
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...(draggable ? attributes : {})}
      {...(draggable ? listeners : {})}
      onClick={handleClick}
      className={`card p-4 cursor-pointer group ${
        isDragging ? 'dragging' : ''
      } ${action.status === 'done' ? 'opacity-75' : ''}`}
    >
      <p className={`text-sm text-gray-800 mb-3 ${
        action.status === 'done' ? 'line-through text-gray-500' : ''
      }`}>
        {action.content}
      </p>
      
      <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
        <div className="flex items-center gap-1">
          <User size={12} />
          <span>{assignee?.name || action.assigneeName}</span>
        </div>
        <div className={`flex items-center gap-1 ${overdue ? 'text-red-500 font-medium' : ''}`}>
          <Calendar size={12} />
          <span>
            {overdue ? `已逾期 ${Math.abs(daysUntil)} 天` : 
             daysUntil === 0 ? '今天截止' : 
             daysUntil > 0 ? `${daysUntil} 天后截止` : formatDate(action.dueDate)}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <StatusBadge status={action.status} />
        <span className="text-xs text-gray-400 group-hover:text-primary-400 transition-colors">
          {action.meetingTitle}
        </span>
      </div>
    </div>
  );
}
