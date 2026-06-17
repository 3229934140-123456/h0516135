import { useAppStore } from '@/store';
import { useNavigate } from 'react-router-dom';
import { Calendar, ChevronRight } from 'lucide-react';
import { formatDate } from '@/utils/actionParser';

export default function RecentMeetings() {
  const navigate = useNavigate();
  const { meetings } = useAppStore();
  const recentMeetings = [...meetings].sort((a, b) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  ).slice(0, 5);

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-800">最近会议</h3>
        <button
          onClick={() => navigate('/meetings')}
          className="text-sm text-primary-400 hover:text-primary-500 flex items-center gap-1"
        >
          查看全部
          <ChevronRight size={14} />
        </button>
      </div>
      
      <div className="space-y-3">
        {recentMeetings.map((meeting, index) => (
          <div
            key={meeting.id}
            onClick={() => navigate(`/meetings/${meeting.id}`)}
            className="flex items-center gap-4 p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors animate-slide-up"
            style={{ animationDelay: `${index * 50}ms` }}
          >
            <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-primary-100 to-primary-200 flex flex-col items-center justify-center text-primary-700">
              <span className="text-xs font-medium">
                {new Date(meeting.date).toLocaleDateString('zh-CN', { month: 'short' })}
              </span>
              <span className="text-lg font-bold -mt-1">
                {new Date(meeting.date).getDate()}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-medium text-gray-800 truncate">{meeting.title}</h4>
              <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                <span className="px-1.5 py-0.5 bg-primary-50 text-primary-600 rounded">
                  {meeting.meetingType}
                </span>
                <span>{meeting.startTime} - {meeting.endTime}</span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm font-medium text-gray-700">
                {meeting.actionItems.length}
              </div>
              <div className="text-xs text-gray-400">行动项</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
