import { NavLink } from 'react-router-dom';
import { LayoutDashboard, FileText, ListTodo, ClipboardList, Users } from 'lucide-react';

const navItems = [
  { path: '/', label: '仪表盘', icon: LayoutDashboard },
  { path: '/meetings', label: '会议纪要', icon: FileText },
  { path: '/actions', label: '行动项看板', icon: ListTodo },
  { path: '/my-tasks', label: '我的待办', icon: ClipboardList },
];

export default function Sidebar() {
  return (
    <aside className="w-64 bg-gradient-to-b from-primary-500 to-primary-700 min-h-screen p-4 flex flex-col">
      <div className="mb-8">
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <span className="text-2xl">📋</span>
          会议追踪
        </h1>
        <p className="text-primary-200 text-sm mt-1">让每一次会议都有结果</p>
      </div>

      <nav className="flex-1 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                  isActive
                    ? 'bg-white/20 text-white font-medium'
                    : 'text-primary-100 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="pt-4 border-t border-primary-400/30">
        <div className="flex items-center gap-3 px-4 py-3 text-primary-200">
          <Users size={20} />
          <span className="text-sm">团队协作工具</span>
        </div>
      </div>
    </aside>
  );
}
