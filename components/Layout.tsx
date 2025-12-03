import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, Users, Building, CalendarCheck, ClipboardList, LogOut, Briefcase, Menu, X } from 'lucide-react';

const SidebarItem = ({ to, icon: Icon, label, onClick }: { to: string, icon: any, label: string, onClick?: () => void }) => (
  <NavLink
    to={to}
    onClick={onClick}
    className={({ isActive }) =>
      `flex items-center px-4 py-3 text-sm font-medium rounded-md transition-colors ${isActive
        ? 'bg-primary/10 text-primary'
        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
      }`
    }
  >
    <Icon className="mr-3 h-5 w-5" />
    {label}
  </NavLink>
);

export const Layout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const closeSidebar = () => setIsSidebarOpen(false);

  if (!user) return null;

  const isAdmin = user.role === 'ADMIN';
  const isHR = user.role === 'HR' || isAdmin;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden bg-white border-b border-gray-200 p-4 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center">
          <Briefcase className="h-6 w-6 text-primary mr-2" />
          <span className="text-xl font-bold text-gray-900">PK tech solutions</span>
        </div>
        <button
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="p-2 text-gray-600 hover:bg-gray-100 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
        >
          {isSidebarOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={closeSidebar}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-gray-200 
        transform transition-transform duration-300 ease-in-out
        md:translate-x-0 md:static md:h-screen md:flex md:flex-col md:fixed
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="h-16 flex items-center justify-between px-6 border-b border-gray-200">
          <div className="flex items-center">
            <Briefcase className="h-6 w-6 text-primary mr-2" />
            <span className="text-xl font-bold text-gray-900">PK tech solutions</span>
          </div>
          <button onClick={closeSidebar} className="md:hidden text-gray-500">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {/* Dashboard */}
          {(isAdmin || isHR) && (
            <SidebarItem to="/dashboard" icon={LayoutDashboard} label="Dashboard" onClick={closeSidebar} />
          )}

          {/* Management (Admin/HR) */}
          {isHR && (
            <>
              <div className="pt-4 pb-2 px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                Organization
              </div>
              <SidebarItem to="/employees" icon={Users} label="Employees" onClick={closeSidebar} />
              <SidebarItem to="/departments" icon={Building} label="Departments" onClick={closeSidebar} />
            </>
          )}

          {/* Common */}
          <div className="pt-4 pb-2 px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">
            Time & Leave
          </div>
          <SidebarItem to={isHR ? "/leaves/manage" : "/leaves"} icon={ClipboardList} label="Leaves" onClick={closeSidebar} />
          <SidebarItem to="/attendance" icon={CalendarCheck} label="Attendance" onClick={closeSidebar} />
        </div>

        <div className="p-4 border-t border-gray-200">
          <div className="flex items-center mb-4 px-2">
            <img src={user.avatarUrl} alt="Avatar" className="h-8 w-8 rounded-full bg-gray-200" />
            <div className="ml-3 overflow-hidden">
              <p className="text-sm font-medium text-gray-700 truncate">{user.name}</p>
              <p className="text-xs text-gray-500 capitalize">{user.role.toLowerCase()}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center px-4 py-2 text-sm font-medium text-red-600 rounded-md hover:bg-red-50 transition-colors"
          >
            <LogOut className="mr-3 h-5 w-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 min-h-screen">
        <div className="p-4 md:p-8 max-w-7xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
};