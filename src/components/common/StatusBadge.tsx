import type { ActionStatus } from '@/types';
import { Clock, Play, CheckCircle } from 'lucide-react';

interface StatusBadgeProps {
  status: ActionStatus;
}

const statusConfig = {
  todo: {
    label: '未开始',
    icon: Clock,
    className: 'badge-todo',
  },
  'in-progress': {
    label: '进行中',
    icon: Play,
    className: 'badge-in-progress',
  },
  done: {
    label: '已完成',
    icon: CheckCircle,
    className: 'badge-done',
  },
};

export default function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <span className={`badge ${config.className}`}>
      <Icon size={12} />
      {config.label}
    </span>
  );
}
