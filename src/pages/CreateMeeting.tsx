import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Mail, Send } from 'lucide-react';
import { useAppStore } from '@/store';
import RichEditor from '@/components/meeting/RichEditor';
import { meetingTypes, projects } from '@/utils/mockData';
import ActionList from '@/components/action/ActionList';
import { generateId } from '@/utils/actionParser';

export default function CreateMeeting() {
  const navigate = useNavigate();
  const { createMeeting, users, currentUser, getUnfinishedActionsFromLastMeeting, sendMeetingEmail } = useAppStore();

  const today = new Date().toISOString().split('T')[0];
  
  const [formData, setFormData] = useState({
    title: '',
    meetingType: '产品周会',
    project: '智能办公平台',
    date: today,
    startTime: '10:00',
    endTime: '11:00',
    attendees: [currentUser.id],
    discussionPoints: '',
    decisions: '',
  });

  const [unfinishedActions, setUnfinishedActions] = useState<ReturnType<typeof getUnfinishedActionsFromLastMeeting>>([]);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    if (formData.meetingType) {
      const actions = getUnfinishedActionsFromLastMeeting(formData.meetingType);
      setUnfinishedActions(actions);
    }
  }, [formData.meetingType, getUnfinishedActionsFromLastMeeting]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const attendeeNames = formData.attendees
      .map(id => users.find(u => u.id === id)?.name)
      .filter(Boolean) as string[];

    const meeting = createMeeting({
      ...formData,
      attendeeNames,
      createdBy: currentUser.id,
    });

    setShowSuccess(true);
    setTimeout(() => {
      navigate(`/meetings/${meeting.id}`);
    }, 1000);
  };

  const handleAttendeeToggle = (userId: string) => {
    setFormData(prev => ({
      ...prev,
      attendees: prev.attendees.includes(userId)
        ? prev.attendees.filter(id => id !== userId)
        : [...prev.attendees, userId],
    }));
  };

  const handleSendEmail = async () => {
    setSendingEmail(true);
    // 先保存会议
    const attendeeNames = formData.attendees
      .map(id => users.find(u => u.id === id)?.name)
      .filter(Boolean) as string[];

    const meeting = createMeeting({
      ...formData,
      attendeeNames,
      createdBy: currentUser.id,
    });

    // 发送邮件
    await sendMeetingEmail(meeting.id);
    setSendingEmail(false);
    setShowSuccess(true);
    
    setTimeout(() => {
      navigate(`/meetings/${meeting.id}`);
    }, 1000);
  };

  if (showSuccess) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center animate-scale-in">
          <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-emerald-100 flex items-center justify-center">
            <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center text-white">
              ✓
            </div>
          </div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">保存成功！</h2>
          <p className="text-gray-500">正在跳转到会议详情...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in max-w-5xl mx-auto">
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => navigate('/meetings')}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ArrowLeft size={20} className="text-gray-600" />
        </button>
        <h1 className="text-2xl font-bold text-gray-800">创建会议纪要</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">基础信息</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">会议主题</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                placeholder="请输入会议主题"
                className="input"
                required
              />
            </div>
            <div>
              <label className="label">会议类型</label>
              <select
                value={formData.meetingType}
                onChange={(e) => setFormData(prev => ({ ...prev, meetingType: e.target.value }))}
                className="input"
              >
                {meetingTypes.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">所属项目</label>
              <select
                value={formData.project}
                onChange={(e) => setFormData(prev => ({ ...prev, project: e.target.value }))}
                className="input"
              >
                {projects.map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">会议日期</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                className="input"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">开始时间</label>
                <input
                  type="time"
                  value={formData.startTime}
                  onChange={(e) => setFormData(prev => ({ ...prev, startTime: e.target.value }))}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="label">结束时间</label>
                <input
                  type="time"
                  value={formData.endTime}
                  onChange={(e) => setFormData(prev => ({ ...prev, endTime: e.target.value }))}
                  className="input"
                  required
                />
              </div>
            </div>
            <div className="col-span-2">
              <label className="label">参会人员</label>
              <div className="flex flex-wrap gap-2">
                {users.map(user => (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => handleAttendeeToggle(user.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-all ${
                      formData.attendees.includes(user.id)
                        ? 'bg-primary-50 border-primary-400 text-primary-700'
                        : 'bg-white border-gray-200 hover:border-primary-300'
                    }`}
                  >
                    <span className="text-lg">{user.avatar}</span>
                    <span>{user.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {unfinishedActions.length > 0 && (
          <div className="card p-6 border-amber-200 bg-amber-50/50">
            <h2 className="text-lg font-semibold text-amber-800 mb-4 flex items-center gap-2">
              <span className="text-xl">📋</span>
              上次同类会议未完成行动项回顾
            </h2>
            <ActionList actions={unfinishedActions} showMeeting={false} />
          </div>
        )}

        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">讨论要点</h2>
          <RichEditor
            value={formData.discussionPoints}
            onChange={(v) => setFormData(prev => ({ ...prev, discussionPoints: v }))}
            placeholder="记录会议讨论的主要内容、议题、意见等..."
            rows={8}
          />
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">决策结论</h2>
          <RichEditor
            value={formData.decisions}
            onChange={(v) => setFormData(prev => ({ ...prev, decisions: v }))}
            placeholder="记录会议达成的共识、决定的事项、分配的行动项等..."
            rows={6}
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-4">
          <button
            type="button"
            onClick={() => navigate('/meetings')}
            className="btn btn-secondary"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleSendEmail}
            disabled={sendingEmail || !formData.title}
            className="btn btn-primary"
          >
            {sendingEmail ? (
              <>
                <Send size={16} className="animate-pulse" />
                发送中...
              </>
            ) : (
              <>
                <Mail size={16} />
                保存并发送邮件
              </>
            )}
          </button>
          <button
            type="submit"
            className="btn btn-primary bg-emerald-600 hover:bg-emerald-700"
          >
            <Save size={16} />
            保存
          </button>
        </div>
      </form>
    </div>
  );
}
