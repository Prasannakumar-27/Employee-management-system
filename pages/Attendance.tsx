import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { mockApi } from '../services/mockApi';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Button, Card, Badge } from '../components/ui';
import { Clock, CheckCircle2, XCircle } from 'lucide-react';

const Attendance: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const today = new Date().toISOString().split('T')[0];

  const { data: records, isLoading } = useQuery({ 
    queryKey: ['attendance', user?.role === 'ADMIN' ? undefined : user?.id], 
    queryFn: () => mockApi.getAttendance(user?.role === 'ADMIN' ? undefined : user?.id) 
  });

  const { data: employees } = useQuery({ 
    queryKey: ['employees'], 
    queryFn: async () => {
      // Merge backend employees with mock employees so Admin view can resolve
      // both backend ObjectIds and local mock numeric ids saved in localStorage.
      const mockEmps = await mockApi.getEmployees();
      try {
        const backendEmps = await api.getEmployees();
        const ids = new Set(backendEmps.map(e => String(e.id)));
        const userIds = new Set(backendEmps.map(e => String((e as any).userId || e.user_id || '')));
        const merged = [...backendEmps];
        for (const m of mockEmps) {
          if (!ids.has(String(m.id)) && !userIds.has(String((m as any).userId || m.user_id || ''))) {
            merged.push(m as any);
          }
        }
        return merged;
      } catch (e) {
        return mockEmps;
      }
    },
    enabled: user?.role === 'ADMIN'
  });

  const checkInMutation = useMutation({
    mutationFn: () => mockApi.checkIn(user!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
    }
  });

  const checkOutMutation = useMutation({
    mutationFn: () => mockApi.checkOut(user!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
    }
  });

  const todayRecord = records?.find(r => r.date === today && r.employeeId === user?.id);
  const isCheckedIn = !!todayRecord;
  const isCheckedOut = !!todayRecord?.checkOut;

  const getEmployeeName = (id: string) => {
    const key = String(id);
    return employees?.find(e => String(e.id) === key || String((e as any).userId) === key || String((e as any).user_id) === key)?.name || key;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
           <h2 className="text-2xl font-bold text-gray-900">Attendance</h2>
           <p className="text-gray-500 text-sm mt-1">{new Date().toDateString()}</p>
        </div>
        
        {/* Only show actions if not admin or viewing self */}
        {user?.role !== 'ADMIN' && (
          <div className="w-full md:w-auto flex items-center justify-between md:justify-end space-x-4 bg-white p-2 rounded-lg border shadow-sm">
             <div className="px-3">
                <p className="text-xs text-gray-500 uppercase font-bold">Status</p>
                <div className="flex items-center text-sm font-medium">
                   {isCheckedOut ? (
                     <span className="text-gray-500 flex items-center"><CheckCircle2 className="w-4 h-4 mr-1" /> Completed</span>
                   ) : isCheckedIn ? (
                     <span className="text-green-600 flex items-center"><Clock className="w-4 h-4 mr-1" /> Working</span>
                   ) : (
                     <span className="text-gray-400">Not Started</span>
                   )}
                </div>
             </div>
             
             {!isCheckedIn && (
               <Button onClick={() => checkInMutation.mutate()} isLoading={checkInMutation.isPending}>
                 Check In
               </Button>
             )}
             
             {isCheckedIn && !isCheckedOut && (
               <Button variant="outline" onClick={() => checkOutMutation.mutate()} isLoading={checkOutMutation.isPending}>
                 Check Out
               </Button>
             )}
          </div>
        )}
      </div>

      <Card className="overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
          <h3 className="font-medium text-gray-900">Attendance Log</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-white">
              <tr>
                {user?.role === 'ADMIN' && <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Employee</th>}
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Check In</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Check Out</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {isLoading ? (
                 <tr><td colSpan={5} className="p-6 text-center">Loading...</td></tr>
              ) : records?.map((record) => (
                <tr key={record.id}>
                  {user?.role === 'ADMIN' && (
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {getEmployeeName(record.employeeId)}
                    </td>
                  )}
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {record.date}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {record.checkIn}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {record.checkOut || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Badge variant={record.status === 'LATE' ? 'warning' : 'success'}>
                      {record.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default Attendance;