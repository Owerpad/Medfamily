import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authService } from '../services';

// Role permissions mapping
const ROLE_PERMISSIONS = {
  user: new Set([
    'profiles:read',
    'profiles:create',
    'profiles:update',
    'profiles:delete',
    'medications:read',
    'reminders:read',
    'reminders:create',
    'reminders:update',
    'reminders:delete',
    'history:read',
    'history:create',
  ]),
  admin: new Set([
    'profiles:read',
    'profiles:create',
    'profiles:update',
    'profiles:delete',
    'medications:read',
    'medications:create',
    'medications:delete',
    'reminders:read',
    'reminders:create',
    'reminders:update',
    'reminders:delete',
    'history:read',
    'history:create',
    'users:manage',
    'users:read_all',
  ]),
};

const useAuthStore = create(
  persist(
    (set, get) => ({
      access_token: null,
      refresh_token: null,
      user: null,
      role: null,
      isAuthenticated: false,
      isRefreshing: false,

      /**
       * Login with username/password
       * Saves both access and refresh tokens
       */
      login: async (login, password) => {
        try {
          const response = await authService.login(login, password);
          const { access_token, refresh_token, role } = response.data;
          
          // Save tokens to localStorage (api.js interceptor will use them)
          localStorage.setItem('access_token', access_token);
          localStorage.setItem('refresh_token', refresh_token);
          localStorage.setItem('role', role);
          
          set({
            access_token,
            refresh_token,
            user: { login },
            role,
            isAuthenticated: true,
            isRefreshing: false,
          });
          
          return response.data;
        } catch (error) {
          set({ isRefreshing: false });
          throw error;
        }
      },

      /**
       * Logout - revoke refresh token and clear state
       */
      logout: async () => {
        const { refresh_token } = get();
        
        // Revoke refresh token on server
        if (refresh_token) {
          await authService.logout(refresh_token);
        }
        
        // Clear local storage
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('role');
        
        // Clear state
        set({
          access_token: null,
          refresh_token: null,
          user: null,
          role: null,
          isAuthenticated: false,
          isRefreshing: false,
        });
      },

      /**
       * Logout from all devices
       */
      logoutAll: async () => {
        const { refresh_token } = get();
        
        if (refresh_token) {
          await authService.logoutAll(refresh_token);
        }
        
        // Clear local storage and state
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('role');
        
        set({
          access_token: null,
          refresh_token: null,
          user: null,
          role: null,
          isAuthenticated: false,
          isRefreshing: false,
        });
      },

      /**
       * Refresh access token using refresh token
       * Called automatically by api.js interceptor
       */
      refreshAccessToken: async () => {
        const { refresh_token, isRefreshing } = get();
        
        // Prevent multiple simultaneous refresh requests
        if (isRefreshing) {
          return Promise.resolve();
        }
        
        set({ isRefreshing: true });
        
        try {
          const response = await authService.refreshToken(refresh_token);
          const { access_token: newAccess, refresh_token: newRefresh } = response.data;
          
          // Save new tokens
          localStorage.setItem('access_token', newAccess);
          localStorage.setItem('refresh_token', newRefresh);
          
          set({
            access_token: newAccess,
            refresh_token: newRefresh,
            isRefreshing: false,
          });
          
          return newAccess;
        } catch (error) {
          // Refresh failed - clear auth state
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          localStorage.removeItem('role');
          
          set({
            access_token: null,
            refresh_token: null,
            user: null,
            role: null,
            isAuthenticated: false,
            isRefreshing: false,
          });
          
          throw error;
        }
      },

      /**
       * Initialize auth state from localStorage
       * Called on app startup
       */
      initializeAuth: async () => {
        const access_token = localStorage.getItem('access_token');
        const refresh_token = localStorage.getItem('refresh_token');
        const role = localStorage.getItem('role');
        
        if (access_token && refresh_token && role) {
          // Try to get current user to validate session
          try {
            const response = await authService.getCurrentUser();
            set({
              access_token,
              refresh_token,
              user: response.data,
              role,
              isAuthenticated: true,
            });
          } catch (error) {
            // Session invalid - clear state
            localStorage.removeItem('access_token');
            localStorage.removeItem('refresh_token');
            localStorage.removeItem('role');
            
            set({
              access_token: null,
              refresh_token: null,
              user: null,
              role: null,
              isAuthenticated: false,
            });
          }
        }
      },

      /**
       * Check if user has one of the allowed roles
       */
      hasRole: (allowedRoles) => {
        const { role } = get();
        if (!role) return false;
        if (Array.isArray(allowedRoles)) {
          return allowedRoles.includes(role);
        }
        return role === allowedRoles;
      },

      /**
       * Check if user has a specific permission
       */
      hasPermission: (permission) => {
        const { role } = get();
        if (!role) return false;
        const permissions = ROLE_PERMISSIONS[role] || new Set();
        return permissions.has(permission);
      },

      /**
       * Set role (for admin panel)
       */
      setRole: (role) => {
        localStorage.setItem('role', role);
        set({ role });
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        access_token: state.access_token,
        refresh_token: state.refresh_token,
        isAuthenticated: state.isAuthenticated,
        role: state.role,
        user: state.user,
      }),
    }
  )
);

export default useAuthStore;
