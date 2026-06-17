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
  const { actions, updateActionStatus, reorderActions, actionFilters, setActionFilters, users } = useAppStore();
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

  const filteredActions = actions.filter(action => {
    if (actionFilters.search && !action.content.toLowerCase().includes(actionFilters.search.toLowerCase())) {
      return false;
    }
    if (actionFilters.assignee && action.assigneeId !== actionFilters.assignee) {
      return false;
    }
    return true;
  });

  const getActionsByStatus = (status: ActionStatus) =>
    filteredActions
      .filter(a => a.status === status)
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeAction = actions.find(a => a.id === activeId);
    if (!activeAction) return;

    const overIsColumn = columns.some(col => col.status === overId);
    const targetStatus = overIsColumn
      ? overId as ActionStatus
      : (actions.find(a => a.id === overId)?.status || activeAction.status);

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
                <option value="">全部</option>
                {users.map(user => (
                  <option key={user.id} value={user.id}>
                    {user.avatar} {user.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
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
