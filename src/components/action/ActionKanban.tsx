import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import { useAppStore } from '@/store';
import type { ActionItem, ActionStatus } from '@/types';
import ActionColumn from './ActionColumn';
import SearchBar from '@/components/common/SearchBar';
import { Filter } from 'lucide-react';
import { useState } from 'react';

const columns = [
  { status: 'todo' as ActionStatus, title: '未开始', color: 'bg-gray-400' },
  { status: 'in-progress' as ActionStatus, title: '进行中', color: 'bg-amber-500' },
  { status: 'done' as ActionStatus, title: '已完成', color: 'bg-emerald-500' },
];

export default function ActionKanban() {
  const { updateActionStatus, reorderActions, actionFilters, setActionFilters, users, getFilteredActions } = useAppStore();
  const [showFilters, setShowFilters] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const filteredActions = getFilteredActions();

  const dueDateOptions: Array<{ value: 'all' | 'this-week' | 'next-week' | 'overdue'; label: string }> = [
    { value: 'all', label: '全部截止日期' },
    { value: 'this-week', label: '📅 本周要交付' },
    { value: 'next-week', label: '📆 下周要交付' },
    { value: 'overdue', label: '⚠️ 已逾期' },
  ];

  const getActionsByStatus = (status: ActionStatus) =>
    filteredActions
      .filter(a => a.status === status)
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeAction = filteredActions.find(a => a.id === activeId);
    if (!activeAction) return;

    const overIsColumn = columns.some(col => col.status === overId);
    const targetStatus = overIsColumn
      ? overId as ActionStatus
      : (filteredActions.find(a => a.id === overId)?.status || activeAction.status);

    const columnActions = filteredActions
      .filter(a => a.status === targetStatus)
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

    let orderedIds = columnActions.map(a => a.id);

    if (!overIsColumn) {
      const overIndex = orderedIds.indexOf(overId);
      const activeIndex = orderedIds.indexOf(activeId);
      if (activeIndex !== -1) {
        orderedIds.splice(activeIndex, 1);
      }
      if (overIndex !== -1) {
        orderedIds.splice(overIndex, 0, activeId);
      } else {
        orderedIds.push(activeId);
      }
    } else if (!orderedIds.includes(activeId)) {
      orderedIds.push(activeId);
    }

    if (targetStatus !== activeAction.status) {
      updateActionStatus(activeId, targetStatus);
    }

    reorderActions(orderedIds, targetStatus);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-800">行动项看板</h2>
        <div className="flex items-center gap-3">
          <SearchBar
            value={actionFilters.search}
            onChange={(v) => setActionFilters({ search: v })}
            placeholder="搜索行动项..."
            className="w-64"
          />
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`btn ${showFilters ? 'btn-primary' : 'btn-secondary'}`}
          >
            <Filter size={16} />
            筛选
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="card p-4 mb-6 animate-slide-up">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="label">负责人</label>
              <select
                value={actionFilters.assignee}
                onChange={(e) => setActionFilters({ assignee: e.target.value })}
                className="input"
              >
                <option value="">全部负责人</option>
                {users.map(user => (
                  <option key={user.id} value={user.id}>
                    {user.avatar} {user.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">截止日期</label>
              <select
                value={actionFilters.dueDateRange}
                onChange={(e) => setActionFilters({ dueDateRange: e.target.value as any })}
                className="input"
              >
                {dueDateOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <button
                onClick={() => setActionFilters({
                  search: '',
                  assignee: '',
                  meetingId: '',
                  status: '',
                  dueDateRange: 'all',
                })}
                className="btn btn-secondary w-full"
              >
                重置筛选
              </button>
            </div>
          </div>
          {actionFilters.assignee || actionFilters.dueDateRange !== 'all' ? (
            <div className="mt-3 pt-3 border-t border-gray-100">
              <p className="text-xs text-gray-500">
                当前筛选：
                {actionFilters.assignee && <span className="ml-1 inline-block badge badge-in-progress">负责人：{users.find(u => u.id === actionFilters.assignee)?.name}</span>}
                {actionFilters.dueDateRange !== 'all' && <span className="ml-1 inline-block badge badge-todo">{dueDateOptions.find(o => o.value === actionFilters.dueDateRange)?.label}</span>}
                <span className="ml-2 text-primary-500 font-medium">共 {filteredActions.length} 条行动项</span>
              </p>
            </div>
          ) : null}
        </div>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <div className="flex gap-6">
          {columns.map(col => (
            <ActionColumn
              key={col.status}
              title={col.title}
              status={col.status}
              actions={getActionsByStatus(col.status)}
              color={col.color}
            />
          ))}
        </div>
      </DndContext>
    </div>
  );
}
