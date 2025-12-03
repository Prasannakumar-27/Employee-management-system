import { User, Role } from '../types';

const API_URL = 'http://localhost:8000/api/v1';

interface TokenResponse {
    access_token: string;
    refresh_token: string;
    token_type: string;
}

interface BackendUser {
    _id: string;
    email: string;
    full_name: string;
    role: string;
    is_active: boolean;
    created_at: string;
}

export const api = {
    async login(email: string, password: string): Promise<TokenResponse> {
        const formData = new URLSearchParams();
        formData.append('username', email);
        formData.append('password', password);

        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: formData,
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Login failed');
        }

        return response.json();
    },

    async getCurrentUser(token: string): Promise<User> {
        const response = await fetch(`${API_URL}/users/me`, {
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        });

        if (!response.ok) {
            throw new Error('Failed to fetch user');
        }

        const backendUser: BackendUser = await response.json();

        // Map backend user to frontend User type
        return {
            id: backendUser._id,
            name: backendUser.full_name,
            email: backendUser.email,
            role: backendUser.role.toUpperCase() as Role,
            // Default values for fields not in User model (would come from Employee model)
            joinDate: backendUser.created_at,
            avatarUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(backendUser.full_name)}&background=random`,
        };
    },

    async getDashboardStats() {
        const token = localStorage.getItem('auth_token');
        const headers = { 'Authorization': `Bearer ${token}` };
        const today = new Date().toISOString().split('T')[0];

        const [employeesRes, attendanceRes, leavesRes, departmentsRes] = await Promise.all([
            fetch(`${API_URL}/employees?limit=1`, { headers }),
            fetch(`${API_URL}/attendance?date=${today}`, { headers }),
            fetch(`${API_URL}/leaves?status=pending`, { headers }),
            fetch(`${API_URL}/departments`, { headers })
        ]);

        const employees = await employeesRes.json();
        const attendance = await attendanceRes.json();
        const leaves = await leavesRes.json();
        const departments = await departmentsRes.json();

        return {
            totalEmployees: employees.total || 0,
            presentToday: attendance.data ? attendance.data.length : 0,
            pendingLeaves: leaves.total || 0,
            departmentCount: Array.isArray(departments) ? departments.length : 0
        };
    },

    async getAttendance(userId?: string) {
        const token = localStorage.getItem('auth_token');
        const headers = { 'Authorization': `Bearer ${token}` };
        let url = `${API_URL}/attendance`;
        if (userId) {
            url += `?employee_id=${userId}`;
        }

        const response = await fetch(url, { headers });
        if (!response.ok) return [];

        const data = await response.json();
        // Map backend attendance to frontend format if needed
        return data.data.map((record: any) => ({
            id: record._id,
            employeeId: record.employee_id,
            date: record.date,
            checkIn: record.check_in_time ? new Date(record.check_in_time).toLocaleTimeString() : undefined,
            checkOut: record.check_out_time ? new Date(record.check_out_time).toLocaleTimeString() : undefined,
            status: record.status.toUpperCase(),
            duration: record.duration_minutes
        }));
    },

    async getEmployees() {
        const token = localStorage.getItem('auth_token');
        const headers = { 'Authorization': `Bearer ${token}` };

        const response = await fetch(`${API_URL}/employees`, { headers });
        if (!response.ok) throw new Error('Failed to fetch employees');

        const data = await response.json();
        // Map backend employees to frontend format
        return data.data.map((emp: any) => ({
            id: emp._id,
            name: emp.name,
            email: emp.email,
            userId: emp.user_id,
            role: emp.role_id ? 'EMPLOYEE' : 'EMPLOYEE', // Simplified for now
            departmentId: emp.department_id,
            position: emp.role_id || 'Employee',
            avatarUrl: emp.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(emp.name)}&background=random`,
            joinDate: emp.join_date || emp.created_at
        }));
    },

    

    async getEmployeeById(id: string) {
        const token = localStorage.getItem('auth_token');
        const headers: any = { 'Authorization': `Bearer ${token}` };

        const response = await fetch(`${API_URL}/employees/${id}`, { headers });
        if (!response.ok) throw new Error('Failed to fetch employee');

        const emp = await response.json();
        // Map backend employee to frontend User
        return {
            id: emp._id || id,
            name: emp.name || emp.full_name || id,
            email: emp.email || '',
            role: 'EMPLOYEE' as Role,
            departmentId: emp.department_id,
            position: emp.role_id || undefined,
            avatarUrl: emp.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(emp.name || emp.full_name || '')}&background=random`,
            joinDate: emp.join_date || emp.created_at || ''
        };
    },

    async createEmployee(employeeData: any) {
        const token = localStorage.getItem('auth_token');
        const headers = {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        };

        // Map frontend format to backend format
        const backendData = {
            employee_id: `EMP${Date.now()}`, // Generate unique ID
            name: employeeData.name,
            email: employeeData.email,
            department_id: employeeData.departmentId,
            role_id: null, // Can be set later
            join_date: employeeData.joinDate,
            status: 'active',
            avatar_url: employeeData.avatarUrl
        };

        const response = await fetch(`${API_URL}/employees`, {
            method: 'POST',
            headers,
            body: JSON.stringify(backendData)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to create employee');
        }

        return response.json();
    },

    async deleteEmployee(id: string) {
        const token = localStorage.getItem('auth_token');
        const headers = { 'Authorization': `Bearer ${token}` };

        const response = await fetch(`${API_URL}/employees/${id}`, {
            method: 'DELETE',
            headers
        });

        if (!response.ok) throw new Error('Failed to delete employee');
        return response.json();
    },

    async getDepartments() {
        const token = localStorage.getItem('auth_token');
        const headers = { 'Authorization': `Bearer ${token}` };

        const response = await fetch(`${API_URL}/departments`, { headers });
        if (!response.ok) return [];

        const data = await response.json();
        // Backend returns array directly
        return Array.isArray(data) ? data.map((dept: any) => ({
            id: dept._id,
            name: dept.name,
            managerId: dept.manager_user_id
        })) : [];
    },

    async createDepartment(data: { name: string; managerId?: string }) {
        const token = localStorage.getItem('auth_token');
        const headers = {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        };

        const backendData = {
            name: data.name,
            code: data.name.toUpperCase().substring(0, 4), // Generate code from name
            manager_user_id: data.managerId || null
        };

        const response = await fetch(`${API_URL}/departments`, {
            method: 'POST',
            headers,
            body: JSON.stringify(backendData)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to create department');
        }

        const result = await response.json();
        return {
            id: result._id,
            name: result.name,
            managerId: result.manager_user_id
        };
    },

    async updateDepartment(id: string, data: { name: string; managerId?: string }) {
        const token = localStorage.getItem('auth_token');
        const headers = {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        };

        const backendData = {
            name: data.name,
            code: data.name.toUpperCase().substring(0, 4), // Generate code from name
            manager_user_id: data.managerId || null
        };

        const response = await fetch(`${API_URL}/departments/${id}`, {
            method: 'PUT',
            headers,
            body: JSON.stringify(backendData)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to update department');
        }

        const result = await response.json();
        return {
            id: result._id,
            name: result.name,
            managerId: result.manager_user_id
        };
    },

    async deleteDepartment(id: string) {
        const token = localStorage.getItem('auth_token');
        const headers = { 'Authorization': `Bearer ${token}` };

        const response = await fetch(`${API_URL}/departments/${id}`, {
            method: 'DELETE',
            headers
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to delete department');
        }

        return response.json();
    },

    async createLeave(data: { from_date: string; to_date: string; type: string; notes?: string }) {
        const token = localStorage.getItem('auth_token');
        const headers = {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        };

        const response = await fetch(`${API_URL}/leaves`, {
            method: 'POST',
            headers,
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to create leave request');
        }

        return response.json();
    },

    async getLeaves(employeeId?: string) {
        const token = localStorage.getItem('auth_token');
        const headers = { 'Authorization': `Bearer ${token}` };

        let url = `${API_URL}/leaves`;
        if (employeeId) url += `?employee_id=${employeeId}`;

        const response = await fetch(url, { headers });
        if (!response.ok) return [];

        const data = await response.json();
        const leaves = data.data || [];

        return leaves.map((l: any) => ({
            id: l._id,
            employeeId: l.employee_id,
            type: (l.type || '').toString().toUpperCase(),
            startDate: l.from_date ? (new Date(l.from_date).toISOString().split('T')[0]) : '',
            endDate: l.to_date ? (new Date(l.to_date).toISOString().split('T')[0]) : '',
            reason: l.notes || '',
            status: (l.status || '').toString().toUpperCase(),
            appliedOn: l.applied_at ? (new Date(l.applied_at).toISOString().split('T')[0]) : ''
        }));
    },

    async checkIn() {
        const token = localStorage.getItem('auth_token');
        const headers = {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        };

        const response = await fetch(`${API_URL}/attendance/checkin`, {
            method: 'POST',
            headers,
            body: JSON.stringify({})
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to check in');
        }

        return response.json();
    },

    async checkOut() {
        const token = localStorage.getItem('auth_token');
        const headers = {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        };

        const response = await fetch(`${API_URL}/attendance/checkout`, {
            method: 'POST',
            headers,
            body: JSON.stringify({})
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to check out');
        }

        return response.json();
    },

    async getAttendanceRecords(employeeId?: string) {
        const token = localStorage.getItem('auth_token');
        const headers = { 'Authorization': `Bearer ${token}` };

        let url = `${API_URL}/attendance`;
        if (employeeId) url += `?employee_id=${employeeId}`;

        const response = await fetch(url, { headers });
        if (!response.ok) return [];

        const data = await response.json();
        const records = data.data || [];

        return records.map((r: any) => ({
            id: r._id,
            employeeId: r.employee_id,
            date: r.date ? (new Date(r.date).toISOString().split('T')[0]) : '',
            checkIn: r.check_in_time ? new Date(r.check_in_time).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }) : undefined,
            checkOut: r.check_out_time ? new Date(r.check_out_time).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }) : undefined,
            status: (r.status || '').toString().toUpperCase(),
            duration: r.duration_minutes
        }));
    }
};
