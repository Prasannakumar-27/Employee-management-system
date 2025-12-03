import { User, AttendanceRecord, LeaveRequest, Department, DashboardStats } from '../types';

// Initial Mock Data
const INITIAL_USERS: User[] = [
  { id: '1', name: 'Admin User', email: 'admin@company.com', role: 'ADMIN', position: 'System Admin', joinDate: '2022-01-01', avatarUrl: 'https://picsum.photos/200' },
  { id: '2', name: 'Jane Doe', email: 'jane@company.com', role: 'EMPLOYEE', departmentId: 'd1', position: 'Software Engineer', joinDate: '2023-03-15', avatarUrl: 'https://picsum.photos/201' },
  { id: '3', name: 'HR Manager', email: 'hr@company.com', role: 'HR', departmentId: 'd2', position: 'HR Lead', joinDate: '2022-05-10', avatarUrl: 'https://picsum.photos/202' },
  { id: '4', name: 'John Smith', email: 'john@company.com', role: 'EMPLOYEE', departmentId: 'd1', position: 'Frontend Dev', joinDate: '2023-06-01', avatarUrl: 'https://picsum.photos/203' },
];

const INITIAL_DEPARTMENTS: Department[] = [
  { id: 'd1', name: 'Engineering', managerId: '1' },
  { id: 'd2', name: 'Human Resources', managerId: '3' },
  { id: 'd3', name: 'Sales', managerId: '' },
];

const INITIAL_LEAVES: LeaveRequest[] = [
  { id: 'l1', employeeId: '2', type: 'SICK', startDate: '2023-10-25', endDate: '2023-10-25', reason: 'Flu', status: 'APPROVED', appliedOn: '2023-10-24' },
  { id: 'l2', employeeId: '4', type: 'CASUAL', startDate: '2023-11-01', endDate: '2023-11-03', reason: 'Trip', status: 'PENDING', appliedOn: '2023-10-28' },
];

const INITIAL_ATTENDANCE: AttendanceRecord[] = [
  { id: 'a1', employeeId: '2', date: new Date().toISOString().split('T')[0], checkIn: '09:00', status: 'PRESENT' },
  { id: 'a2', employeeId: '3', date: new Date().toISOString().split('T')[0], checkIn: '09:15', status: 'LATE' },
];

// LocalStorage Helper
const getStorage = <T>(key: string, initial: T): T => {
  const stored = localStorage.getItem(key);
  if (!stored) {
    localStorage.setItem(key, JSON.stringify(initial));
    return initial;
  }
  return JSON.parse(stored);
};

const setStorage = <T>(key: string, data: T) => {
  localStorage.setItem(key, JSON.stringify(data));
};

// Simulate Network Delay
const delay = (ms = 500) => new Promise(resolve => setTimeout(resolve, ms));

export const mockApi = {
  // Auth
  login: async (email: string): Promise<User> => {
    await delay();
    const users = getStorage('users', INITIAL_USERS);
    const user = users.find(u => u.email === email);
    if (!user) throw new Error('Invalid credentials');
    return user;
  },

  // Users / Employees
  getEmployees: async (): Promise<User[]> => {
    await delay();
    return getStorage('users', INITIAL_USERS);
  },

  getEmployeeById: async (id: string): Promise<User | undefined> => {
    await delay();
    const users = getStorage('users', INITIAL_USERS);
    return users.find(u => u.id === id);
  },

  createEmployee: async (data: Omit<User, 'id'>): Promise<User> => {
    await delay();
    const users = getStorage('users', INITIAL_USERS);
    const newUser = { ...data, id: Math.random().toString(36).substr(2, 9) };
    users.push(newUser);
    setStorage('users', users);
    return newUser;
  },

  deleteEmployee: async (id: string): Promise<void> => {
    await delay();
    const users = getStorage('users', INITIAL_USERS);
    const filtered = users.filter(u => u.id !== id);
    setStorage('users', filtered);
  },

  // Departments
  getDepartments: async (): Promise<Department[]> => {
    await delay();
    return getStorage('departments', INITIAL_DEPARTMENTS);
  },

  createDepartment: async (data: Omit<Department, 'id'>): Promise<Department> => {
    await delay();
    const depts = getStorage('departments', INITIAL_DEPARTMENTS);
    const newDept = { ...data, id: Math.random().toString(36).substr(2, 9) };
    depts.push(newDept);
    setStorage('departments', depts);
    return newDept;
  },

  updateDepartment: async (id: string, data: Partial<Omit<Department, 'id'>>): Promise<Department> => {
    await delay();
    const depts = getStorage('departments', INITIAL_DEPARTMENTS);
    const index = depts.findIndex(d => d.id === id);
    if (index === -1) throw new Error("Department not found");
    
    depts[index] = { ...depts[index], ...data };
    setStorage('departments', depts);
    return depts[index];
  },

  deleteDepartment: async (id: string): Promise<void> => {
    await delay();
    const depts = getStorage('departments', INITIAL_DEPARTMENTS);
    const filtered = depts.filter(d => d.id !== id);
    setStorage('departments', filtered);
  },

  // Leaves
  getLeaves: async (role: string, userId: string): Promise<LeaveRequest[]> => {
    await delay();
    const leaves = getStorage('leaves', INITIAL_LEAVES);
    if (role === 'EMPLOYEE') {
      return leaves.filter(l => l.employeeId === userId);
    }
    return leaves; // Admin/HR see all
  },

  createLeave: async (data: Omit<LeaveRequest, 'id' | 'status' | 'appliedOn'>): Promise<LeaveRequest> => {
    await delay();
    const leaves = getStorage('leaves', INITIAL_LEAVES);
    const newLeave: LeaveRequest = {
      ...data,
      id: Math.random().toString(36).substr(2, 9),
      status: 'PENDING',
      appliedOn: new Date().toISOString().split('T')[0]
    };
    leaves.push(newLeave);
    setStorage('leaves', leaves);
    return newLeave;
  },

  updateLeaveStatus: async (id: string, status: 'APPROVED' | 'REJECTED'): Promise<void> => {
    await delay();
    const leaves = getStorage('leaves', INITIAL_LEAVES);
    const index = leaves.findIndex(l => l.id === id);
    if (index !== -1) {
      leaves[index].status = status;
      setStorage('leaves', leaves);
    }
  },

  // Attendance
  getAttendance: async (employeeId?: string): Promise<AttendanceRecord[]> => {
    await delay();
    const records = getStorage('attendance', INITIAL_ATTENDANCE);
    if (employeeId) {
      return records.filter(a => a.employeeId === employeeId);
    }
    return records;
  },

  checkIn: async (employeeId: string): Promise<AttendanceRecord> => {
    await delay();
    const records = getStorage('attendance', INITIAL_ATTENDANCE);
    const today = new Date().toISOString().split('T')[0];
    
    // Check if already checked in
    const existing = records.find(r => r.employeeId === employeeId && r.date === today);
    if (existing) throw new Error("Already checked in today");

    const newRecord: AttendanceRecord = {
      id: Math.random().toString(36).substr(2, 9),
      employeeId,
      date: today,
      checkIn: new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
      status: 'PRESENT'
    };
    records.push(newRecord);
    setStorage('attendance', records);
    return newRecord;
  },

  checkOut: async (employeeId: string): Promise<void> => {
    await delay();
    const records = getStorage('attendance', INITIAL_ATTENDANCE);
    const today = new Date().toISOString().split('T')[0];
    const index = records.findIndex(r => r.employeeId === employeeId && r.date === today);
    
    if (index === -1) throw new Error("No check-in record found for today");
    
    records[index].checkOut = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
    setStorage('attendance', records);
  },

  // Stats
  getDashboardStats: async (): Promise<DashboardStats> => {
    await delay();
    const users = getStorage('users', INITIAL_USERS);
    const records = getStorage('attendance', INITIAL_ATTENDANCE);
    const leaves = getStorage('leaves', INITIAL_LEAVES);
    const departments = getStorage('departments', INITIAL_DEPARTMENTS);
    const today = new Date().toISOString().split('T')[0];

    return {
      totalEmployees: users.length,
      presentToday: records.filter(r => r.date === today).length,
      onLeaveToday: 0, // Simplified for mock
      pendingLeaves: leaves.filter(l => l.status === 'PENDING').length,
      departmentCount: departments.length
    };
  }
};