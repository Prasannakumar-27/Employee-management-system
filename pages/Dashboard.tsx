import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Card } from '../components/ui';
import { Users, UserCheck, Clock, Building2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const StatCard = ({ title, value, icon: Icon, color }: { title: string, value: string | number, icon: any, color: string }) => (
  <Card className="p-6">
    <div className="flex items-center">
      <div className={`p-3 rounded-full ${color} bg-opacity-10 text-white`}>
        <Icon className={`h-6 w-6 ${color.replace('bg-', 'text-')}`} />
      </div>
      <div className="ml-4">
        <p className="text-sm font-medium text-gray-500">{title}</p>
        <h3 className="text-2xl font-bold text-gray-900">{value}</h3>
      </div>
    </div>
  </Card>
);

const AdminDashboard = () => {
  const { data: stats } = useQuery({ queryKey: ['admin-stats'], queryFn: api.getDashboardStats });

  const chartData = [
    { name: 'Mon', present: 40, absent: 2 },
    { name: 'Tue', present: 38, absent: 4 },
    { name: 'Wed', present: 42, absent: 0 },
    { name: 'Thu', present: 35, absent: 7 },
    { name: 'Fri', present: 39, absent: 3 },
  ];

  if (!stats) return <div>Loading dashboard...</div>;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">Admin Dashboard</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Employees" value={stats.totalEmployees} icon={Users} color="bg-blue-500 text-blue-500" />
        <StatCard title="Present Today" value={stats.presentToday} icon={UserCheck} color="bg-green-500 text-green-500" />
        <StatCard title="Pending Leaves" value={stats.pendingLeaves} icon={Clock} color="bg-yellow-500 text-yellow-500" />
        <StatCard title="Departments" value={stats.departmentCount} icon={Building2} color="bg-purple-500 text-purple-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Weekly Attendance Overview</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="present" fill="#4F46E5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h3>
          <div className="space-y-3">
            <button className="w-full text-left px-4 py-3 bg-gray-50 hover:bg-gray-100 rounded-md text-sm font-medium text-gray-700 transition">
              Review Pending Leave Requests ({stats.pendingLeaves})
            </button>
            <button className="w-full text-left px-4 py-3 bg-gray-50 hover:bg-gray-100 rounded-md text-sm font-medium text-gray-700 transition">
              Generate Monthly Attendance Report
            </button>
            <button className="w-full text-left px-4 py-3 bg-gray-50 hover:bg-gray-100 rounded-md text-sm font-medium text-gray-700 transition">
              Add New Employee
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
};

const EmployeeDashboard = () => {
  const { user } = useAuth();
  const { data: attendance } = useQuery({ queryKey: ['my-attendance'], queryFn: () => api.getAttendance(user?.id) });

  // Calculate fake stats
  const presentDays = attendance?.filter(a => a.status === 'PRESENT').length || 0;
  const lateDays = attendance?.filter(a => a.status === 'LATE').length || 0;

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Welcome back, {user?.name}</h2>
          <p className="text-gray-500 mt-1">Here's what's happening today.</p>
        </div>
        <div className="md:text-right">
          <p className="text-sm text-gray-500">Current Date</p>
          <p className="text-lg font-medium text-gray-900">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <Card className="p-6 border-l-4 border-l-green-500">
          <p className="text-sm font-medium text-gray-500">Days Present</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{presentDays}</p>
        </Card>
        <Card className="p-6 border-l-4 border-l-yellow-500">
          <p className="text-sm font-medium text-gray-500">Late Arrivals</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{lateDays}</p>
        </Card>
        <Card className="p-6 border-l-4 border-l-blue-500">
          <p className="text-sm font-medium text-gray-500">Leave Balance</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">12 <span className="text-sm font-normal text-gray-400">days</span></p>
        </Card>
      </div>

      <Card className="p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Activity</h3>
        <div className="space-y-4">
          {attendance?.slice(0, 5).map(record => (
            <div key={record.id} className="flex flex-col sm:flex-row sm:items-center justify-between py-3 border-b border-gray-100 last:border-0 gap-2">
              <div className="flex items-center">
                <div className="h-2 w-2 rounded-full bg-green-500 mr-3 shrink-0"></div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Marked as {record.status}</p>
                  <p className="text-xs text-gray-500">{record.date}</p>
                </div>
              </div>
              <span className="text-sm text-gray-600 pl-5 sm:pl-0">{record.checkIn} - {record.checkOut || 'Active'}</span>
            </div>
          ))}
          {(!attendance || attendance.length === 0) && <p className="text-gray-500 text-sm">No recent activity.</p>}
        </div>
      </Card>
    </div>
  );
};

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  return user?.role === 'ADMIN' || user?.role === 'HR' ? <AdminDashboard /> : <EmployeeDashboard />;
};

export default Dashboard;