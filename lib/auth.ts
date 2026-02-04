export interface AuthUser {
  username: string;
  role: 'admin' | 'operator';
  loginTime: string;
}

export function getAuthUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  
  try {
    const authData = localStorage.getItem('auth');
    if (!authData) return null;
    return JSON.parse(authData) as AuthUser;
  } catch {
    return null;
  }
}

export function isAuthenticated(): boolean {
  return getAuthUser() !== null;
}

export function logout() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('auth');
    window.location.href = '/login';
  }
}

export function requireAuth(callback: () => void) {
  if (typeof window !== 'undefined' && !isAuthenticated()) {
    window.location.href = '/login';
  } else {
    callback();
  }
}
