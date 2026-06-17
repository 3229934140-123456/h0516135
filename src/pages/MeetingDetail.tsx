import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit2, Mail, Trash2, Calendar, Clock, Users, Folder, Send } from 'lucide-react';
import { useAppStore } from '@/store';
import { formatDate, highlightContent } from '@/utils/actionParser';
import ActionList from '@/components/action/ActionList';
import UserAvatar from '@/components/common/UserAvatar';
import RichEditor from '@/components/meeting/RichEditor';

export default function MeetingDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getMeetingById, updateMeeting, deleteMeeting, sendMeetingEmail, users, currentUser } = useAppStore();
  
  const [isEditing, setIsEditing] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [editData, setEditData] = useState({
    title: '',
    discussionPoints: '',
    decisions: '',
  });

  const meeting = getMeetingById(id || '');

  if (!meeting) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="text-4xl mb-4">📭</div>
          <p className="text-gray-500 mb-4">会议不存在或已被删除</p>
          <button onClick={() => navigate('/meetings')} className="btn btn-primary">
            返回列表
          </button>
        </div>
      </div>
    );
  }

  const attendees = meeting.attendees
    .map(uid => users.find(u => u.id === uid))
    .filter(Boolean);

  const handleEdit = () => {
    setEditData({
      title: meeting.title,
      discussionPoints: meeting.discussionPoints,
      decisions: meeting.decisions,
    });
    setIsEditing(true);
  };

  const handleSave = () => {
    updateMeeting(meeting.id, editData);
    setIsEditing(false);
  };

  const handleDelete = () => {
    deleteMeeting(meeting.id);
    navigate('/meetings');
  };

  const handleSendEmail = async () => {
    setSendingEmail(true);
    await sendMeetingEmail(meeting.id);
    setSendingEmail(false);
    alert('邮件发送成功！（模拟）');
  };

  const creator = users.find(u => u.id === meeting.createdBy);
  const isCreator = meeting.createdBy === currentUser.id;

  return (
    <div className="animate-fade-in max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/meetings')}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft size={20} className="text-gray-600" />
          </button>
          {isEditing ? (
            <input
              type="text"
              value={editData.title}
              onChange={(e) => setEditData(prev => ({ ...prev, title: e.target.value }))}
              className="text-2xl font-bold text-gray-800 bg-transparent border-b-2 border-primary-400 focus:outline-none"
            />
          ) : (
            <h1 className="text-2xl font-bold text-gray-800">{meeting.title}</h1>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isCreator && !isEditing && (
            <>
              <button
                onClick={handleSendEmail}
                disabled={sendingEmail}
                className="btn btn-secondary"
              >
                {sendingEmail ? (
                  <><Send size={16} className="animate-pulse" /> 发送中...</>
                ) : (
                  <><Mail size={16} /> 发送邮件</>
                )}
              </button>
              <button onClick={handleEdit} className="btn btn-secondary">
                <Edit2 size={16} /> 编辑
              </button>
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="btn bg-red-50 text-red-600 hover:bg-red-100"
              >
                <Trash2 size={16} /> 删除
              </button>
            </>
          )}
          {isEditing && (
            <>
              <button onClick={() => setIsEditing(false)} className="btn btn-secondary">
                取消
              </button>
              <button onClick={handleSave} className="btn btn-primary">
                保存
              </button>
            </>
          )}
        </div>
      </div>

      <div className="card p-6 mb-6">
        <div className="grid grid-cols-4 gap-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary-50 rounded-lg">
              <Folder size={20} className="text-primary-500" />
            </div>
            <div>
              <p className="text-xs text-gray-500">项目</p>
              <p className="font-medium text-gray-800">{meeting.project}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-50 rounded-lg">
              <Calendar size={20} className="text-amber-500" />
            </div>
            <div>
              <p className="text-xs text-gray-500">日期</p>
              <p className="font-medium text-gray-800">{formatDate(meeting.date)}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-50 rounded-lg">
              <Clock size={20} className="text-emerald-500" />
            </div>
            <div>
              <p className="text-xs text-gray-500">时间</p>
              <p className="font-medium text-gray-800">{meeting.startTime} - {meeting.endTime}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-50 rounded-lg">
              <Users size={20} className="text-purple-500" />
            </div>
            <div>
              <p className="text-xs text-gray-500">参会人</p>
              <p className="font-medium text-gray-800">{meeting.attendees.length} 人</p>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-gray-100">
          <p className="text-xs text-gray-500 mb-3">参会人员</p>
          <div className="flex flex-wrap gap-3">
            {attendees.map(user => user && (
              <UserAvatar key={user.id} user={user} size="md" showName />
            ))}
          </div>
          {creator && (
            <p className="text-xs text-gray-400 mt-4">
              创建人：{creator.avatar} {creator.name} · {formatDate(meeting.createdAt)}
            </p>
          )}
        </div>
      </div>

      <div className="card p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">讨论要点</h2>
        {isEditing ? (
          <RichEditor
            value={editData.discussionPoints}
            onChange={(v) => setEditData(prev => ({ ...prev, discussionPoints: v }))}
            rows={8}
          />
        ) : (
          <div
            className="text-gray-700 whitespace-pre-wrap leading-relaxed"
            dangerouslySetInnerHTML={{ __html: highlightContent(meeting.discussionPoints, users) }}
          />
        )}
      </div>

      <div className="card p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">决策结论</h2>
        {isEditing ? (
          <RichEditor
            value={editData.decisions}
            onChange={(v) => setEditData(prev => ({ ...prev, decisions: v }))}
            rows={6}
          />
        ) : (
          <div
            className="text-gray-700 whitespace-pre-wrap leading-relaxed bg-blue-50/50 p-4 rounded-lg"
            dangerouslySetInnerHTML={{ __html: highlightContent(meeting.decisions, users) }}
          />
        )}
      </div>

      <div className="card p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">
          行动项
          <span className="ml-2 text-sm font-normal text-gray-500">
            ({meeting.actionItems.length} 个)
          </span>
        </h2>
        <ActionList
          actions={meeting.actionItems}
          showMeeting={false}
          emptyText="暂无行动项"
        />
      </div>

      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4 animate-scale-in">
            <h3 className="text-lg font-semibold text-gray-800 mb-2">确认删除</h3>
            <p className="text-gray-500 mb-6">确定要删除这个会议纪要吗？此操作不可恢复。</p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="btn btn-secondary"
              >
                取消
              </button>
              <button onClick={handleDelete} className="btn bg-red-500 text-white hover:bg-red-600">
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
