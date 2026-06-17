import { useState, useRef, useEffect } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useAppStore } from '@/store';
import { formatDateTime } from '@/utils/actionParser';

export default function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { getCurrentUserNotifications, getUnreadNotificationCount, markNotificationRead, markAllNotificationsRead } = useAppStore();

  const unreadCount = getUnreadNotificationCount();
  const userNotifications = getCurrentUserNotifications();
  const listUnreadCount = userNotifications.filter(n => !n.read).length;
  const actualUnread = Math.max(unreadCount, listUnreadCount);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors"
      >
        <Bell size={20} className="text-gray-600" />
        {actualUnread > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-medium">
            {actualUnread > 99 ? '99+' : actualUnread}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-96 bg-white rounded-xl shadow-xl border border-gray-100 z-50 animate-fade-in overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-gray-100 bg-gradient-to-r from-primary-50 to-transparent">
            <div>
              <h3 className="font-semibold text-gray-800">消息通知</h3>
              <p className="text-xs text-gray-500 mt-0.5">
                {actualUnread > 0
                  ? `您有 ${actualUnread} 条未读消息`
                  : '暂无未读消息'
                }
              </p>
            </div>
            {actualUnread > 0 && (
              <button
                onClick={markAllNotificationsRead}
                className="flex items-center gap-1 text-xs text-primary-500 hover:text-primary-600 font-medium px-2 py-1 rounded hover:bg-primary-50 transition-colors"
              >
                <CheckCheck size={14} />
                全部已读
              </button>
            )}
          </div>
          <div className="max-h-[60vh] overflow-y-auto">
            {userNotifications.length === 0 ? (
              <div className="p-12 text-center">
                <Bell size={36} className="mx-auto mb-3 text-gray-300" />
                <p className="text-gray-400 text-sm">暂无通知消息</p>
              </div>
            ) : (
              userNotifications.map(notification => (
                <div
                  key={notification.id}
                  onClick={() => !notification.read && markNotificationRead(notification.id)}
                  className={`p-4 border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-colors ${
                    !notification.read
                      ? 'bg-blue-50/60 hover:bg-blue-50'
                      : 'bg-white'
                  }`}
                >
                  <div className="flex gap-3">
                    <div className="flex-shrink-0 pt-0.5">
                      {notification.type === 'action-assigned' && (
                        <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
                          <span className="text-sm">📋</span>
                        </div>
                      )}
                      {notification.type === 'action-completed' && (
                        <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center">
                          <span className="text-sm">✅</span>
                        </div>
                      )}
                      {notification.type === 'meeting-created' && (
                        <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center">
                          <span className="text-sm">📅</span>
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-sm leading-relaxed ${
                          !notification.read ? 'text-gray-800 font-medium' : 'text-gray-600'
                        }`}>
                          {notification.content}
                        </p>
                        {!notification.read && (
                          <span className="flex-shrink-0 mt-1.5 w-2 h-2 rounded-full bg-primary-500"></span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 mt-2 flex items-center gap-2">
                        <span>{formatDateTime(notification.createdAt)}</span>
                        <span className="text-gray-300">·</span>
                        <span className={`px-1.5 py-0.5 rounded ${
                          notification.type === 'action-assigned'
                            ? 'bg-primary-50 text-primary-600'
                            : notification.type === 'action-completed'
                            ? 'bg-emerald-50 text-emerald-600'
                            : 'bg-purple-50 text-purple-600'
                        }`}>
                          {notification.type === 'action-assigned' && '待办分配'}
                          {notification.type === 'action-completed' && '完成通知'}
                          {notification.type === 'meeting-created' && '会议纪要'}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
          {userNotifications.length > 0 && (
            <div className="p-3 border-t border-gray-100 bg-gray-50 text-center">
              <p className="text-xs text-gray-400">
                共 {userNotifications.length} 条消息，{actualUnread} 条未读
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
