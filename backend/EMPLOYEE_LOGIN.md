# Employee Login Credentials

## Default Password for New Employees

When you add a new employee through the "Add Employee" button, the system automatically creates a user account for them with the following credentials:

- **Email**: The email address you entered for the employee
- **Default Password**: `Welcome@123`

## Important Notes

1. **First Login**: New employees should use their email and the default password `Welcome@123` to log in for the first time.

2. **Security Recommendation**: Employees should change their password immediately after first login (password change feature to be implemented).

3. **User Role**: By default, all employees created through the "Add Employee" button are assigned the "employee" role.

4. **Admin/HR Users**: To create admin or HR users, use the `/api/v1/auth/signup` endpoint (admin only).

## Example

If you add an employee with:
- Name: John Doe
- Email: john.doe@company.com

They can login with:
- Email: `john.doe@company.com`
- Password: `Welcome@123`
