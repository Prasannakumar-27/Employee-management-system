# Employee Management System - Backend API

A production-ready FastAPI backend for an Employee Management System with MongoDB Atlas, JWT authentication, and comprehensive RBAC.

## Features

- **Authentication**: JWT-based auth with access & refresh tokens
- **Role-Based Access Control**: Admin, HR, and Employee roles
- **Employee Management**: Full CRUD with filtering and pagination
- **Attendance Tracking**: Check-in/out with duration calculation
- **Leave Management**: Apply, approve/reject leave requests
- **Reports**: Aggregated attendance and leave summaries
- **MongoDB Atlas**: Cloud database with async Motor driver
- **Security**: Bcrypt password hashing, input validation

## Tech Stack

- Python 3.11+
- FastAPI (async)
- MongoDB Atlas (Motor async driver)
- JWT (python-jose)
- Bcrypt (passlib)
- Pydantic v2

## Setup

### 1. Install Dependencies

```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Configure Environment

Copy `.env.example` to `.env` and update:

```bash
cp .env.example .env
```

Update MongoDB Atlas connection string in `.env`:
```
MONGODB_URL=mongodb+srv://username:password@cluster.mongodb.net/?retryWrites=true&w=majority
SECRET_KEY=your-secret-key-here
```

### 3. Run the Server

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

API will be available at: `http://localhost:8000`
Interactive docs: `http://localhost:8000/docs`

## API Endpoints

### Authentication

#### POST `/api/v1/auth/login`
Login with email and password.

**Request:**
```bash
curl -X POST "http://localhost:8000/api/v1/auth/login" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=admin@example.com&password=admin123"
```

**Response:**
```json
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "refresh_token": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "token_type": "bearer"
}
```

#### POST `/api/v1/auth/signup` (Admin only)
Create a new user.

**Request:**
```bash
curl -X POST "http://localhost:8000/api/v1/auth/signup" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "hr@example.com",
    "password": "password123",
    "full_name": "HR Manager",
    "role": "hr"
  }'
```

#### POST `/api/v1/auth/refresh`
Refresh access token.

**Request:**
```bash
curl -X POST "http://localhost:8000/api/v1/auth/refresh?refresh_token=YOUR_REFRESH_TOKEN"
```

#### GET `/api/v1/users/me`
Get current user info.

**Request:**
```bash
curl -X GET "http://localhost:8000/api/v1/users/me" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### Employees

#### GET `/api/v1/employees`
List employees with filters and pagination.

**Request:**
```bash
curl -X GET "http://localhost:8000/api/v1/employees?page=1&limit=20&q=john&status=active" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Response:**
```json
{
  "data": [
    {
      "_id": "...",
      "employee_id": "EMP001",
      "name": "John Doe",
      "email": "john@example.com",
      "status": "active",
      ...
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 20
}
```

#### POST `/api/v1/employees` (Admin/HR only)
Create a new employee.

**Request:**
```bash
curl -X POST "http://localhost:8000/api/v1/employees" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "employee_id": "EMP001",
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "+1234567890",
    "department_id": "dept_id",
    "role_id": "role_id",
    "status": "active"
  }'
```

#### PUT `/api/v1/employees/{id}` (Admin/HR only)
Update an employee.

#### DELETE `/api/v1/employees/{id}` (Admin only)
Delete an employee.

### Departments & Roles

#### GET `/api/v1/departments` (Admin only)
List all departments.

#### POST `/api/v1/departments` (Admin only)
Create a department.

**Request:**
```bash
curl -X POST "http://localhost:8000/api/v1/departments" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Engineering",
    "code": "ENG",
    "manager_user_id": "user_id"
  }'
```

#### GET `/api/v1/roles` (Admin only)
List all roles.

#### POST `/api/v1/roles` (Admin only)
Create a role.

### Attendance

#### POST `/api/v1/attendance/checkin`
Check in for the day.

**Request:**
```bash
curl -X POST "http://localhost:8000/api/v1/attendance/checkin" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "employee_id": "employee_id"
  }'
```

#### POST `/api/v1/attendance/checkout`
Check out for the day.

**Request:**
```bash
curl -X POST "http://localhost:8000/api/v1/attendance/checkout" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "employee_id": "employee_id"
  }'
```

#### GET `/api/v1/attendance`
Get attendance records.

**Request:**
```bash
curl -X GET "http://localhost:8000/api/v1/attendance?employee_id=emp_id&from_date=2024-01-01&to_date=2024-01-31" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### Leaves

#### POST `/api/v1/leaves`
Apply for leave.

**Request:**
```bash
curl -X POST "http://localhost:8000/api/v1/leaves" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "from_date": "2024-01-15",
    "to_date": "2024-01-17",
    "type": "paid",
    "notes": "Family vacation"
  }'
```

#### GET `/api/v1/leaves`
List leave requests.

**Request:**
```bash
curl -X GET "http://localhost:8000/api/v1/leaves?status=pending&page=1&limit=20" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

#### PATCH `/api/v1/leaves/{id}/approve` (HR/Admin only)
Approve a leave request.

**Request:**
```bash
curl -X PATCH "http://localhost:8000/api/v1/leaves/leave_id/approve" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

#### PATCH `/api/v1/leaves/{id}/reject` (HR/Admin only)
Reject a leave request.

### Reports

#### GET `/api/v1/reports/attendance-summary` (HR/Admin only)
Get attendance summary report.

**Request:**
```bash
curl -X GET "http://localhost:8000/api/v1/reports/attendance-summary?from_date=2024-01-01&to_date=2024-01-31&department_id=dept_id" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

#### GET `/api/v1/reports/leave-summary` (HR/Admin only)
Get leave summary report.

## Data Models

### User
```json
{
  "_id": "string",
  "email": "string",
  "password_hash": "string",
  "full_name": "string",
  "role": "admin|hr|employee",
  "is_active": true,
  "created_at": "datetime"
}
```

### Employee
```json
{
  "_id": "string",
  "user_id": "string",
  "employee_id": "string (unique)",
  "name": "string",
  "email": "string",
  "phone": "string",
  "dob": "date",
  "gender": "string",
  "address": "string",
  "department_id": "string",
  "role_id": "string",
  "join_date": "date",
  "status": "active|inactive|probation|terminated",
  "salary": "number",
  "avatar_url": "string",
  "meta": {},
  "created_at": "datetime",
  "updated_at": "datetime"
}
```

### Attendance
```json
{
  "_id": "string",
  "employee_id": "string",
  "date": "YYYY-MM-DD",
  "check_in_time": "datetime",
  "check_out_time": "datetime",
  "duration_minutes": "number",
  "status": "present|absent|half_day|late"
}
```

### Leave
```json
{
  "_id": "string",
  "employee_id": "string",
  "from_date": "date",
  "to_date": "date",
  "type": "paid|unpaid|sick",
  "status": "pending|approved|rejected",
  "applied_at": "datetime",
  "decided_by": "string",
  "decided_at": "datetime",
  "notes": "string"
}
```

## Frontend Integration

### Authentication Flow
1. Call `/api/v1/auth/login` with credentials
2. Store `access_token` and `refresh_token`
3. Include `Authorization: Bearer {access_token}` in all requests
4. When access token expires, call `/api/v1/auth/refresh`

### Example Frontend Code (TypeScript)
```typescript
// Login
const login = async (email: string, password: string) => {
  const formData = new URLSearchParams();
  formData.append('username', email);
  formData.append('password', password);
  
  const response = await fetch('http://localhost:8000/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formData
  });
  
  const data = await response.json();
  localStorage.setItem('access_token', data.access_token);
  localStorage.setItem('refresh_token', data.refresh_token);
};

// Fetch with auth
const fetchEmployees = async () => {
  const token = localStorage.getItem('access_token');
  const response = await fetch('http://localhost:8000/api/v1/employees', {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  return response.json();
};
```

## Security Notes

- Change `SECRET_KEY` in production
- Use HTTPS in production
- Update CORS origins to specific domains
- Implement rate limiting for production
- Use strong passwords
- Rotate refresh tokens periodically

## License

MIT
