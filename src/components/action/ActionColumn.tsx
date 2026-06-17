import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import type { ActionItem, ActionStatus } from '@/types';
import ActionCard from './ActionCard';

interface ActionColumnProps {
  title: string;
  status: ActionStatus;
  actions: ActionItem[];
  color: string;
}

export default function ActionColumn({ title, status, actions, color }: ActionColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-2 mb-4">
        <div className={`w-3 h-3 rounded-full ${color}`} />
        <h3 className="font-semibold text-gray-700">{title}</h3>
        <span className="text-sm text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
          {actions.length}
        </span>
      </div>
      
      <div
        ref={setNodeRef}
        className={`min-h-[500px] rounded-lg p-3 transition-colors ${
          isOver ? 'drop-target' : 'bg-gray-50'
        }`}
      >
        <SortableContext items={actions.map(a => a.id)} strategy={verticalListSortingStrategy}>
          <div className="space-y-3">
            {actions.length === 0 ? (
              <div className="text-center text-gray-400 py-8 text-sm">
                暂无行动项
              </div>
            ) : (
              actions.map((action, index) => (
                <div
                  key={action.id}
                  style={{
                    animationDelay: `${index * 50}ms`,
                  }}
                  className="animate-slide-up"
                >
                  <ActionCard action={action} />
                </div>
              ))
            )}
          </div>
        </SortableContext>
      </div>
    </div>
  );
}
