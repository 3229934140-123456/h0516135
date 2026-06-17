import { Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store';
import UserAvatar from '@/components/common/UserAvatar';
import NotificationBell from '@/components/common/NotificationBell';

export default function Header() {
  const navigate = useNavigate();
  const { currentUser } = useAppStore();

  return (
    <header className="bg-white border-b border-gray-100 px-6 py-3 flex items-center justify-between">
      <div className="flex-1">
        <button
          onClick={() => navigate('/meetings/new')}
          className="btn btn-primary"
        >
          <Plus size={18} />
          创建纪要
        </button>
      </div>

      <div className="flex items-center gap-4">
        <NotificationBell />
        <UserAvatar user={currentUser} size="md" showName />
      </div>
    </header>
  );
}
