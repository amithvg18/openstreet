# Authentication System

## 🔐 Login Page

A secure login page has been added to the Emergency Traffic Control System at `/login`.

### Features
- **Professional UI**: Dark themed login page matching the emergency system aesthetic
- **Role-Based Access**: Support for Admin and Operator roles
- **Session Management**: LocalStorage-based authentication
- **Protected Routes**: Automatic redirect to login for unauthenticated users
- **User Menu**: Dropdown menu showing username, role, and logout option

## 👤 Demo Credentials

### Admin Account
- **Username**: `admin`
- **Password**: `admin123`
- **Permissions**: Full system access

### Operator Account
- **Username**: `operator`
- **Password**: `operator123`
- **Permissions**: Standard system access

## 🚀 How It Works

### 1. Login Flow
1. Navigate to `http://localhost:3000/login`
2. Enter credentials
3. On success, redirected to dashboard
4. Authentication token stored in localStorage

### 2. Protected Routes
- All routes except `/login` require authentication
- Unauthenticated users automatically redirected to login page
- Authentication checked on every page load

### 3. User Menu
- Located in top-right corner of dashboard
- Shows current username and role
- Dropdown options:
  - Profile (placeholder)
  - Sign Out

### 4. Logout
- Click user avatar → Sign Out
- Clears authentication
- Redirects to login page

## 📁 File Structure

```
app/
  login/
    page.tsx          # Login page UI
  layout.tsx          # Wrapped with AuthProvider

components/
  auth/
    AuthProvider.tsx  # Authentication wrapper
  dashboard/
    UserMenu.tsx      # User dropdown menu

lib/
  auth.ts            # Authentication utilities
```

## 🔧 Implementation Details

### AuthProvider (`components/auth/AuthProvider.tsx`)
- Client-side authentication wrapper
- Checks auth status on route change
- Shows loading state during verification
- Redirects to `/login` if not authenticated

### Auth Utilities (`lib/auth.ts`)
```typescript
getAuthUser()      // Get current authenticated user
isAuthenticated()  // Check if user is logged in
logout()          // Clear auth and redirect to login
requireAuth()     // Protect specific functions
```

### Login Page (`app/login/page.tsx`)
- Form validation
- Error handling
- Loading states
- Responsive design
- Demo credentials display

### User Menu (`components/dashboard/UserMenu.tsx`)
- Avatar with user initials
- Role badge (Admin/Operator)
- Dropdown menu
- Logout functionality

## 🔒 Security Notes

**Current Implementation (Demo)**:
- ⚠️ LocalStorage-based (client-side only)
- ⚠️ No server-side validation
- ⚠️ Hardcoded credentials

**For Production Use**:
- Replace with proper backend authentication (JWT, OAuth, etc.)
- Implement server-side session management
- Use secure HTTP-only cookies
- Add password hashing
- Implement rate limiting
- Add 2FA for sensitive operations

## 🎨 Customization

### Change Login Theme
Edit `app/login/page.tsx`:
```tsx
// Update gradient colors
className="bg-gradient-to-br from-slate-900 via-slate-800 to-red-900"
```

### Add More Roles
Edit `lib/auth.ts`:
```typescript
export interface AuthUser {
  role: 'admin' | 'operator' | 'supervisor'; // Add new role
}
```

### Custom Authentication Logic
Replace simple check in `app/login/page.tsx`:
```typescript
// Current: Hardcoded credentials
if (username === 'admin' && password === 'admin123')

// Replace with API call:
const response = await fetch('/api/auth/login', {
  method: 'POST',
  body: JSON.stringify({ username, password })
});
```

## 🧪 Testing

1. **Access without login**: Navigate to `http://localhost:3000`
   - Should redirect to `/login`

2. **Login with valid credentials**: Use `admin/admin123`
   - Should redirect to dashboard
   - User menu should appear

3. **Logout**: Click user avatar → Sign Out
   - Should redirect to `/login`
   - Should clear authentication

4. **Invalid credentials**: Use wrong password
   - Should show error message
   - Should not redirect

## 🔄 Integration with FastAPI Backend

When integrating with the FastAPI backend:

1. Create login endpoint in `backend/main.py`:
```python
@app.post('/api/auth/login')
async def login(credentials: dict):
    # Validate credentials
    # Return JWT token
    pass
```

2. Update `app/login/page.tsx` to call API:
```typescript
const response = await fetch('http://localhost:3001/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username, password })
});
```

3. Store JWT token and use for API requests
