import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { mockApi } from '../services/mockApi';
import { Button, Input, Select, Card } from '../components/ui';
import { Plus, Search, Trash2, Edit2, Building, Users } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Department } from '../types';

const deptSchema = z.object({
  name: z.string().min(2, "Department name is required"),
  managerId: z.string().optional(),
});

type DeptForm = z.infer<typeof deptSchema>;

const Departments: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const queryClient = useQueryClient();

  // Queries
  const { data: departments, isLoading: isDeptsLoading } = useQuery({ 
    queryKey: ['departments'], 
    queryFn: api.getDepartments 
  });

  const { data: employees } = useQuery({ 
    queryKey: ['employees'], 
    queryFn: mockApi.getEmployees 
  });

  // Mutations
  const createMutation = useMutation({
    mutationFn: (data: DeptForm) => api.createDepartment(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      handleCloseModal();
    }
  });

  const updateMutation = useMutation({
    mutationFn: (data: { id: string, data: DeptForm }) => api.updateDepartment(data.id, data.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      handleCloseModal();
    }
  });

  const deleteMutation = useMutation({
    mutationFn: api.deleteDepartment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['departments'] });
    }
  });

  // Form
  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<DeptForm>({
    resolver: zodResolver(deptSchema)
  });

  // Handlers
  const handleEdit = (dept: Department) => {
    setEditingDept(dept);
    setValue('name', dept.name);
    setValue('managerId', dept.managerId || '');
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingDept(null);
    reset();
  };

  const onSubmit = (data: DeptForm) => {
    if (editingDept) {
      updateMutation.mutate({ id: editingDept.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  // derived data
  const filteredDepartments = departments?.filter(d => 
    d.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getManagerName = (id?: string) => {
    if (!id) return 'Not Assigned';
    return employees?.find(e => e.id === id)?.name || 'Unknown';
  };

  const getEmployeeCount = (deptId: string) => {
    if (!employees) return 0;
    return employees.filter(e => e.departmentId === deptId).length;
  };

  const isLoading = isDeptsLoading || createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold text-gray-900">Departments</h2>
        <Button onClick={() => setIsModalOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Department
        </Button>
      </div>

      <div className="flex items-center space-x-2 bg-white p-2 rounded-md border border-gray-200 w-full sm:max-w-sm">
        <Search className="h-5 w-5 text-gray-400 ml-2" />
        <input 
          type="text"
          placeholder="Search departments..."
          className="flex-1 border-none focus:ring-0 text-sm outline-none w-full"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading && !departments ? (
          <p className="text-gray-500">Loading departments...</p>
        ) : filteredDepartments?.map((dept) => (
          <Card key={dept.id} className="p-6 hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-4">
              <div className="p-3 bg-indigo-50 rounded-lg">
                <Building className="h-6 w-6 text-indigo-600" />
              </div>
              <div className="flex space-x-2">
                <button 
                  onClick={() => handleEdit(dept)}
                  className="p-1.5 text-gray-400 hover:text-indigo-600 transition-colors"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
                <button 
                  onClick={() => deleteMutation.mutate(dept.id)}
                  className="p-1.5 text-gray-400 hover:text-red-600 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
            
            <h3 className="text-lg font-bold text-gray-900 mb-1">{dept.name}</h3>
            
            <div className="space-y-3 mt-4">
              <div className="flex items-center text-sm text-gray-600">
                <span className="font-medium mr-2">Manager:</span>
                {getManagerName(dept.managerId)}
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <Users className="h-4 w-4 mr-2 text-gray-400" />
                <span>{getEmployeeCount(dept.id)} Employees</span>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {filteredDepartments?.length === 0 && (
         <div className="text-center py-10 text-gray-500">
            No departments found.
         </div>
      )}

      {/* Create/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-md p-6 relative bg-white">
            <h3 className="text-lg font-bold mb-4">{editingDept ? 'Edit Department' : 'New Department'}</h3>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <Input label="Department Name" {...register('name')} error={errors.name?.message} />
              
              <Select label="Manager (Optional)" {...register('managerId')} error={errors.managerId?.message}>
                <option value="">Select Manager</option>
                {employees?.map(emp => (
                  <option key={emp.id} value={emp.id}>{emp.name}</option>
                ))}
              </Select>

              <div className="flex justify-end space-x-3 mt-6">
                <Button type="button" variant="outline" onClick={handleCloseModal}>Cancel</Button>
                <Button type="submit" isLoading={isLoading}>
                  {editingDept ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};

export default Departments;