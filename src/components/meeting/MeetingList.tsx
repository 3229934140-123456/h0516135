import { useAppStore } from '@/store';
import MeetingCard from './MeetingCard';
import SearchBar from '@/components/common/SearchBar';
import { Filter, Plus } from 'lucide-react';
import { useState } from 'react';
import { meetingTypes, projects } from '@/utils/mockData';
import { useNavigate } from 'react-router-dom';

export default function MeetingList() {
  const navigate = useNavigate();
  const { meetings, meetingFilters, setMeetingFilters, users, getFilteredMeetings } = useAppStore();
  const [showFilters, setShowFilters] = useState(false);

  const filteredMeetings = getFilteredMeetings();

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-800">会议纪要</h2>
        <div className="flex items-center gap-3">
          <SearchBar
            value={meetingFilters.search}
            onChange={(v) => setMeetingFilters({ search: v })}
            placeholder="搜索会议主题、内容..."
            className="w-80"
          />
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`btn ${showFilters ? 'btn-primary' : 'btn-secondary'}`}
          >
            <Filter size={16} />
            筛选
          </button>
          <button
            onClick={() => navigate('/meetings/new')}
            className="btn btn-primary"
          >
            <Plus size={16} />
            新建
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="card p-4 mb-6 animate-slide-up">
          <div className="grid grid-cols-4 gap-4">
            <div>
              <label className="label">项目</label>
              <select
                value={meetingFilters.project}
                onChange={(e) => setMeetingFilters({ project: e.target.value })}
                className="input"
              >
                <option value="">全部项目</option>
                {projects.map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">会议类型</label>
              <select
                value={meetingFilters.meetingType}
                onChange={(e) => setMeetingFilters({ meetingType: e.target.value })}
                className="input"
              >
                <option value="">全部类型</option>
                {meetingTypes.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">参会人</label>
              <select
                value={meetingFilters.attendee}
                onChange={(e) => setMeetingFilters({ attendee: e.target.value })}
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
            <div>
              <label className="label">开始日期</label>
              <input
                type="date"
                value={meetingFilters.dateFrom}
                onChange={(e) => setMeetingFilters({ dateFrom: e.target.value })}
                className="input"
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <button
              onClick={() => setMeetingFilters({
                search: '',
                project: '',
                meetingType: '',
                attendee: '',
                dateFrom: '',
                dateTo: '',
              })}
              className="btn btn-secondary text-sm"
            >
              重置筛选
            </button>
          </div>
        </div>
      )}

      {filteredMeetings.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-4xl mb-4">📭</div>
          <p>暂无会议纪要</p>
          <button
            onClick={() => navigate('/meetings/new')}
            className="btn btn-primary mt-4"
          >
            创建第一个纪要
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {filteredMeetings.map((meeting, index) => (
            <MeetingCard key={meeting.id} meeting={meeting} index={index} />
          ))}
        </div>
      )}
    </div>
  );
}
