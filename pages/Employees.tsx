import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { Button, Input, Select, Card, Badge } from '../components/ui';
import { Plus, Search, Trash2, Mail, Briefcase } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { User, Role } from '../types';

// Validation Schema
const employeeSchema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email("Invalid email"),
  role: z.enum(['ADMIN', 'HR', 'EMPLOYEE']),
  departmentId: z.string().min(1, "Department is required"),
  position: z.string().min(2, "Position is required"),
  joinDate: z.string().min(1, "Date is required"),
});

type EmployeeForm = z.infer<typeof employeeSchema>;

const Employees: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const queryClient = useQueryClient();

  const { data: employees, isLoading } = useQuery({
    queryKey: ['employees'],
    queryFn: api.getEmployees
  });

  const { data: departments } = useQuery({
    queryKey: ['departments'],
    queryFn: api.getDepartments
  });

  const createMutation = useMutation({
    mutationFn: (data: EmployeeForm) => api.createEmployee({ ...data, avatarUrl: `https://ui-avatars.com/api/?name=${data.name}` }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      setIsModalOpen(false);
      reset();
    }
  });

  const deleteMutation = useMutation({
    mutationFn: api.deleteEmployee,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
    }
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<EmployeeForm>({
    resolver: zodResolver(employeeSchema)
  });

  const filteredEmployees = employees?.filter(emp =>
    emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getDepartmentName = (id?: string) => departments?.find(d => d.id === id)?.name || '-';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold text-gray-900">Employees</h2>
        <Button onClick={() => setIsModalOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Employee
        </Button>
      </div>

      <div className="flex items-center space-x-2 bg-white p-2 rounded-md border border-gray-200 w-full sm:max-w-sm">
        <Search className="h-5 w-5 text-gray-400 ml-2" />
        <input
          type="text"
          placeholder="Search by name or email..."
          className="flex-1 border-none focus:ring-0 text-sm outline-none w-full"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Employee</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Department</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Joined</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {isLoading ? (
                <tr><td colSpan={5} className="px-6 py-4 text-center">Loading...</td></tr>
              ) : filteredEmployees?.map((employee) => (
                <tr key={employee.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <img className="h-10 w-10 rounded-full" src={employee.avatarUrl} alt="" />
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{employee.name}</div>
                        <div className="text-sm text-gray-500 flex items-center">
                          <Mail className="h-3 w-3 mr-1" />
                          {employee.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Badge variant={employee.role === 'ADMIN' ? 'danger' : employee.role === 'HR' ? 'warning' : 'success'}>
                      {employee.role}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div className="flex items-center">
                      <Briefcase className="h-4 w-4 mr-1.5 text-gray-400" />
                      {getDepartmentName(employee.departmentId)}
                    </div>
                    <div className="text-xs text-gray-400 mt-0.5">{employee.position}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(employee.joinDate).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={() => deleteMutation.mutate(employee.id)}
                      className="text-red-600 hover:text-red-900 transition-colors"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add Employee Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-lg p-6 relative bg-white max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold mb-4">Add New Employee</h3>
            <form onSubmit={handleSubmit((data) => createMutation.mutate(data))} className="space-y-4">
              <Input label="Full Name" {...register('name')} error={errors.name?.message} />
              <Input label="Email" type="email" {...register('email')} error={errors.email?.message} />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select label="Role" {...register('role')} error={errors.role?.message}>
                  <option value="EMPLOYEE">Employee</option>
                  <option value="HR">HR</option>
                  <option value="ADMIN">Admin</option>
                </Select>
                <Select label="Department" {...register('departmentId')} error={errors.departmentId?.message}>
                  <option value="">Select Dept</option>
                  {departments?.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </Select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Position" {...register('position')} error={errors.position?.message} />
                <Input label="Join Date" type="date" {...register('joinDate')} error={errors.joinDate?.message} />
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                <Button type="submit" isLoading={createMutation.isPending}>Create Employee</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};

export default Employees;