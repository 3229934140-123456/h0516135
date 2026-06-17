import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, Users, FileText, ChevronRight } from 'lucide-react';
import type { Meeting } from '@/types';
import { formatDate } from '@/utils/actionParser';
import { useAppStore } from '@/store';
import StatusBadge from '@/components/common/StatusBadge';

interface MeetingCardProps {
  meeting: Meeting;
  index: number;
}

export default function MeetingCard({ meeting, index }: MeetingCardProps) {
  const navigate = useNavigate();
  const { users } = useAppStore();

  const todoCount = meeting.actionItems.filter(a => a.status === 'todo').length;
  const inProgressCount = meeting.actionItems.filter(a => a.status === 'in-progress').length;
  const doneCount = meeting.actionItems.filter(a => a.status === 'done').length;

  const attendeeAvatars = meeting.attendees
    .map(id => users.find(u => u.id === id))
    .filter(Boolean)
    .slice(0, 4);

  return (
    <div
      onClick={() => navigate(`/meetings/${meeting.id}`)}
      className="card p-5 cursor-pointer animate-slide-up"
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-semibold text-gray-800 mb-1">{meeting.title}</h3>
          <div className="flex items-center gap-3 text-xs text-gray-500">
            <span className="px-2 py-0.5 bg-primary-50 text-primary-600 rounded">
              {meeting.meetingType}
            </span>
            <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded">
              {meeting.project}
            </span>
          </div>
        </div>
        <ChevronRight size={20} className="text-gray-300 group-hover:text-primary-400 transition-colors" />
      </div>

      <div className="flex items-center gap-4 text-sm text-gray-500 mb-4">
        <div className="flex items-center gap-1">
          <Calendar size={14} />
          <span>{formatDate(meeting.date)}</span>
        </div>
        <div className="flex items-center gap-1">
          <Clock size={14} />
          <span>{meeting.startTime} - {meeting.endTime}</span>
        </div>
        <div className="flex items-center gap-1">
          <Users size={14} />
          <span>{meeting.attendees.length} 人参会</span>
        </div>
      </div>

      {meeting.actionItems.length > 0 && (
        <div className="flex items-center gap-3 mb-4">
          {todoCount > 0 && (
            <div className="flex items-center gap-1 text-xs">
              <div className="w-2 h-2 rounded-full bg-gray-400" />
              <span className="text-gray-500">{todoCount} 待办</span>
            </div>
          )}
          {inProgressCount > 0 && (
            <div className="flex items-center gap-1 text-xs">
              <div className="w-2 h-2 rounded-full bg-amber-500" />
              <span className="text-amber-600">{inProgressCount} 进行中</span>
            </div>
          )}
          {doneCount > 0 && (
            <div className="flex items-center gap-1 text-xs">
              <div className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-emerald-600">{doneCount} 已完成</span>
            </div>
          )}
        </div>
      )}

      <div className="flex items-center justify-between pt-3 border-t border-gray-100">
        <div className="flex -space-x-2">
          {attendeeAvatars.map((user, i) => (
            <div
              key={user?.id}
              className="w-7 h-7 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-sm border-2 border-white"
              title={user?.name}
            >
              {user?.avatar}
            </div>
          ))}
          {meeting.attendees.length > 4 && (
            <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center text-xs text-gray-600 border-2 border-white">
              +{meeting.attendees.length - 4}
            </div>
          )}
        </div>
        <div className="flex items-center gap-1 text-xs text-gray-400">
          <FileText size={12} />
          <span>{meeting.actionItems.length} 个行动项</span>
        </div>
      </div>
    </div>
  );
}
