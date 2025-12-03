import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { mockApi } from '../services/mockApi';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Button, Input, Select, Card, Badge } from '../components/ui';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, X } from 'lucide-react';

const leaveSchema = z.object({
  type: z.enum(['SICK', 'CASUAL', 'ANNUAL', 'UNPAID']),
  startDate: z.string(),
  endDate: z.string(),
  reason: z.string().min(5),
});

type LeaveForm = z.infer<typeof leaveSchema>;

const Leaves: React.FC = () => {
  const { user } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const queryClient = useQueryClient();

  // Determine if managing or viewing
  const isManager = user?.role === 'ADMIN' || user?.role === 'HR';

  const { data: leaves, isLoading } = useQuery({ 
    queryKey: ['leaves', user?.role, user?.id], 
    queryFn: () => mockApi.getLeaves(user!.role, user!.id) 
  });

  const { data: employees } = useQuery({ 
    queryKey: ['employees'], 
    queryFn: async () => {
      // Always fetch mock employees so we can merge them with backend results.
      const mockEmps = await mockApi.getEmployees();
      try {
        const backendEmps = await api.getEmployees();
        const ids = new Set(backendEmps.map(e => String(e.id)));
        const userIds = new Set(backendEmps.map(e => String((e as any).userId || (e as any).user_id || '')));
        // Add mock employees that are not present in backend (by id or userId)
        const merged = [...backendEmps];
        for (const m of mockEmps) {
          if (!ids.has(String(m.id)) && !userIds.has(String((m as any).userId || (m as any).user_id || ''))) {
            merged.push(m as any);
          }
        }
        return merged;
      } catch (e) {
        return mockEmps;
      }
    }
  });

  const createMutation = useMutation({
    mutationFn: (data: LeaveForm) => mockApi.createLeave({ ...data, employeeId: user!.id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leaves'] });
      setIsModalOpen(false);
      reset();
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string, status: 'APPROVED' | 'REJECTED' }) => mockApi.updateLeaveStatus(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['leaves'] })
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<LeaveForm>({
    resolver: zodResolver(leaveSchema)
  });

  const getEmployeeName = (id: string | number) => {
    const key = String(id);
    return (
      employees?.find(e => String(e.id) === key || String((e as any).userId) === key || String((e as any).user_id) === key)?.name
      || key
    );
  };

  // Render employee name using merged list (backend + mock employees)
  const EmployeeName: React.FC<{ id: string | number }> = ({ id }) => {
    return <>{getEmployeeName(id)}</>;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold text-gray-900">{isManager ? 'Leave Management' : 'My Leaves'}</h2>
        {!isManager && (
          <Button onClick={() => setIsModalOpen(true)}>Apply for Leave</Button>
        )}
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                {isManager && <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Employee</th>}
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Dates</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Reason</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                {isManager && <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Action</th>}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {isLoading ? <tr><td colSpan={6} className="p-4 text-center">Loading...</td></tr> : leaves?.map((leave) => (
                <tr key={leave.id}>
                  {isManager && (
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      <EmployeeName id={leave.employeeId} />
                    </td>
                  )}
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{leave.type}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {leave.startDate} to {leave.endDate}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">{leave.reason}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Badge variant={leave.status === 'APPROVED' ? 'success' : leave.status === 'REJECTED' ? 'danger' : 'warning'}>
                      {leave.status}
                    </Badge>
                  </td>
                  {isManager && (
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      {leave.status === 'PENDING' && (
                        <div className="flex justify-end space-x-2">
                          <button 
                            onClick={() => updateMutation.mutate({ id: leave.id, status: 'APPROVED' })}
                            className="p-1 rounded-full bg-green-100 text-green-600 hover:bg-green-200"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => updateMutation.mutate({ id: leave.id, status: 'REJECTED' })}
                            className="p-1 rounded-full bg-red-100 text-red-600 hover:bg-red-200"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Apply Leave Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-md p-6 bg-white relative">
            <h3 className="text-lg font-bold mb-4">Apply for Leave</h3>
            <form onSubmit={handleSubmit((data) => createMutation.mutate(data))} className="space-y-4">
              <Select label="Leave Type" {...register('type')} error={errors.type?.message}>
                <option value="SICK">Sick Leave</option>
                <option value="CASUAL">Casual Leave</option>
                <option value="ANNUAL">Annual Leave</option>
                <option value="UNPAID">Unpaid Leave</option>
              </Select>
              
              <div className="grid grid-cols-2 gap-4">
                <Input label="From" type="date" {...register('startDate')} error={errors.startDate?.message} />
                <Input label="To" type="date" {...register('endDate')} error={errors.endDate?.message} />
              </div>

              <Input label="Reason" {...register('reason')} error={errors.reason?.message} />

              <div className="flex justify-end space-x-3 mt-4">
                <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                <Button type="submit" isLoading={createMutation.isPending}>Submit Request</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};

export default Leaves;