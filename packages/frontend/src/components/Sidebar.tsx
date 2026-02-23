import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, ClipboardCheck, Shield, UserCog, Settings, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface SidebarProps {
  onClose: () => void;
}

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  adminOnly?: boolean;
}

const navItems: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
  { to: '/clients', label: 'Clients', icon: <Users className="w-5 h-5" /> },
  { to: '/checkin', label: 'Check-In', icon: <ClipboardCheck className="w-5 h-5" /> },
  { to: '/audit', label: 'Audit Log', icon: <Shield className="w-5 h-5" />, adminOnly: true },
  { to: '/users', label: 'User Management', icon: <UserCog className="w-5 h-5" />, adminOnly: true },
  { to: '/settings', label: 'Settings', icon: <Settings className="w-5 h-5" />, adminOnly: true },
];

export default function Sidebar({ onClose }: SidebarProps) {
  const { isAdmin } = useAuth();

  const filteredItems = navItems.filter((item) => !item.adminOnly || isAdmin);

  return (
    <div className="flex flex-col h-full bg-krc-black text-white">
      <div className="flex items-center justify-between h-16 px-4 border-b border-gray-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-krc-red rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">K</span>
          </div>
          <span className="font-bold text-lg">KRC Portal</span>
        </div>
        <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-800 lg:hidden">
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {filteredItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive ? 'bg-krc-red text-white' : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              }`
            }
          >
            {item.icon}
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="px-4 py-3 border-t border-gray-800">
        <p className="text-xs text-gray-500">KRC Check-In Platform</p>
      </div>
    </div>
  );
}
