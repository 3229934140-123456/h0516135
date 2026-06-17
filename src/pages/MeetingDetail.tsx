import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit2, Mail, Trash2, Calendar, Clock, Users, Folder, Send, History, CheckCircle2, Clock3, PlusCircle, Trash } from 'lucide-react';
import { useAppStore } from '@/store';
import { formatDate, formatDateTime, highlightContent } from '@/utils/actionParser';
import ActionList from '@/components/action/ActionList';
import UserAvatar from '@/components/common/UserAvatar';
import RichEditor from '@/components/meeting/RichEditor';
import type { ActionStatus, ActionHistoryLog } from '@/types';

export default function MeetingDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getMeetingById, updateMeeting, deleteMeeting, sendMeetingEmail, users, currentUser, getActionHistoryByMeeting } = useAppStore();
  
  const [isEditing, setIsEditing] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [activeTab, setActiveTab] = useState<'actions' | 'history'>('actions');
  const [editData, setEditData] = useState({
    title: '',
    discussionPoints: '',
    decisions: '',
  });

  const meeting = getMeetingById(id || '');
  const history = meeting ? getActionHistoryByMeeting(meeting.id) : [];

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

  const statusLabel = (s?: ActionStatus) => ({
    'todo': '未开始',
    'in-progress': '进行中',
    'done': '已完成',
  }[s || 'todo']);

  const getActionContent = (actionId: string) => {
    return meeting.actionItems.find(a => a.id === actionId)?.content
      || history.find(h => h.actionId === actionId)?.oldStatus === undefined
      ? ''
      : (() => {
          const matched = history.find(h => h.actionId === actionId);
          return matched ? `[已删除] 行动项 #${actionId.slice(-4)}` : '';
        })();
  };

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
        <div className="flex items-center justify-between mb-4">
          <div className="flex gap-4">
            <button
              onClick={() => setActiveTab('actions')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-medium transition-colors ${
                activeTab === 'actions'
                  ? 'bg-primary-50 text-primary-600'
                  : 'text-gray-500 hover:bg-gray-100'
              }`}
            >
              <CheckCircle2 size={16} />
              行动项
              <span className="text-sm opacity-75">({meeting.actionItems.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-medium transition-colors ${
                activeTab === 'history'
                  ? 'bg-primary-50 text-primary-600'
                  : 'text-gray-500 hover:bg-gray-100'
              }`}
            >
              <History size={16} />
              变更记录
              <span className="text-sm opacity-75">({history.length})</span>
            </button>
          </div>
        </div>

        {activeTab === 'actions' ? (
          <ActionList
            actions={meeting.actionItems}
            showMeeting={false}
            emptyText="暂无行动项"
          />
        ) : (
          history.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <History size={36} className="mx-auto mb-3 opacity-50" />
              <p>暂无变更记录</p>
            </div>
          ) : (
            <div className="relative">
              <div className="absolute left-4 top-2 bottom-2 w-px bg-gray-200"></div>
              <div className="space-y-4">
                {history.map(log => {
                  const actionContent = (() => {
                    const existing = meeting.actionItems.find(a => a.id === log.actionId);
                    if (existing) return existing.content;
                    const createLog = history.find(h => h.actionId === log.actionId && h.type === 'created');
                    const deleteLog = history.find(h => h.actionId === log.actionId && h.type === 'deleted');
                    if (createLog || deleteLog) return `[已删除] 行动项 #${log.actionId.slice(-4)}`;
                    return `行动项 #${log.actionId.slice(-4)}`;
                  })();

                  const Icon = log.type === 'created' ? PlusCircle
                    : log.type === 'deleted' ? Trash
                    : log.newStatus === 'done' ? CheckCircle2
                    : Clock3;
                  const iconColor = log.type === 'created' ? 'text-emerald-500 bg-emerald-50'
                    : log.type === 'deleted' ? 'text-red-500 bg-red-50'
                    : log.newStatus === 'done' ? 'text-emerald-500 bg-emerald-50'
                    : log.newStatus === 'in-progress' ? 'text-amber-500 bg-amber-50'
                    : 'text-gray-500 bg-gray-100';
                  const operator = users.find(u => u.id === log.operatorId);

                  return (
                    <div key={log.id} className="relative pl-10">
                      <div className={`absolute left-0 top-0 w-8 h-8 rounded-full flex items-center justify-center ${iconColor} border-2 border-white shadow`}>
                        <Icon size={15} />
                      </div>
                      <div className="bg-gray-50 rounded-lg p-3 hover:bg-gray-100 transition-colors">
                        <div className="flex items-start justify-between gap-3 mb-1">
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-800">
                              {log.type === 'created' && (
                                <>{operator?.avatar} <span className="text-primary-600">{operator?.name || log.operatorName}</span> 创建了待办</>
                              )}
                              {log.type === 'deleted' && (
                                <>{operator?.avatar} <span className="text-red-600">{operator?.name || log.operatorName}</span> 移除了待办（原状态：<span className="badge badge-todo">{statusLabel(log.oldStatus)}</span>）</>
                              )}
                              {log.type === 'status-changed' && log.newStatus !== undefined && (
                                <>
                                  {operator?.avatar} <span className="text-primary-600">{operator?.name || log.operatorName}</span> 更新了状态
                                  <span className="mx-2">
                                    <span className={`badge badge-${log.oldStatus}`}>{statusLabel(log.oldStatus)}</span>
                                    <span className="mx-1 text-gray-400">→</span>
                                    <span className={`badge badge-${log.newStatus}`}>{statusLabel(log.newStatus)}</span>
                                  </span>
                                </>
                              )}
                            </p>
                          </div>
                          <span className="text-xs text-gray-400 whitespace-nowrap">
                            {formatDateTime(log.timestamp)}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 line-clamp-2">
                          📌 {actionContent}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )
        )}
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
