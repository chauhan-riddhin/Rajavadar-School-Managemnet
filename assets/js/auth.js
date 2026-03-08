// Authentication Module
const auth = {
    // Get current user from localStorage
    getUser: () => {
        const user = localStorage.getItem('user');
        return user ? JSON.parse(user) : null;
    },

    // Set user in localStorage
    setUser: (userData) => {
        localStorage.setItem('user', JSON.stringify(userData));
    },

    // Logout user
    logout: () => {
        localStorage.removeItem('user');
        window.location.href = '/index.html';
    },

    // Check if user is authenticated
    isAuthenticated: () => {
        return localStorage.getItem('user') !== null;
    },

    // Get user role
    getRole: () => {
        const user = auth.getUser();
        return user ? user.role : null;
    },

    // Get user ID
    getUserId: () => {
        const user = auth.getUser();
        return user ? user.id || user.studentId || user.username : null;
    },

    // Get user name
    getUserName: () => {
        const user = auth.getUser();
        return user ? user.name || user.username : null;
    },

    // Require authentication for protected routes
    requireAuth: (requiredRole = null) => {
        const user = auth.getUser();
        
        if (!user) {
            window.location.href = '/index.html';
            return false;
        }

        if (requiredRole && user.role !== requiredRole) {
            // Redirect to appropriate dashboard based on actual role
            switch(user.role) {
                case 'admin':
                    window.location.href = '/admin/dashboard.html';
                    break;
                case 'teacher':
                    window.location.href = '/teacher/dashboard.html';
                    break;
                case 'student':
                    window.location.href = '/student/dashboard.html';
                    break;
                default:
                    window.location.href = '/index.html';
            }
            return false;
        }

        return true;
    },

    // Check if user has permission for specific action
    hasPermission: (action, resource) => {
        const user = auth.getUser();
        if (!user) return false;

        // Admin has all permissions
        if (user.role === 'admin') return true;

        // Teacher permissions
        if (user.role === 'teacher') {
            switch(action) {
                case 'create':
                case 'read':
                case 'update':
                    // Teachers can only work with their assigned class
                    return resource.class === user.assignedClass;
                case 'delete':
                    return false; // Teachers cannot delete
                default:
                    return false;
            }
        }

        // Student permissions
        if (user.role === 'student') {
            switch(action) {
                case 'read':
                    // Students can only read their own data
                    return resource.studentId === user.studentId;
                default:
                    return false;
            }
        }

        return false;
    },

    // Redirect to login if not authenticated
    redirectToLogin: () => {
        if (!auth.isAuthenticated()) {
            window.location.href = '/index.html';
        }
    },

    // Get dashboard URL based on role
    getDashboardUrl: (role) => {
        switch(role) {
            case 'admin':
                return '/admin/dashboard.html';
            case 'teacher':
                return '/teacher/dashboard.html';
            case 'student':
                return '/student/dashboard.html';
            default:
                return '/index.html';
        }
    },

    // Update user data
    updateUser: (updates) => {
        const user = auth.getUser();
        if (user) {
            const updatedUser = { ...user, ...updates };
            localStorage.setItem('user', JSON.stringify(updatedUser));
            return updatedUser;
        }
        return null;
    },

    // Clear all auth data
    clearAuth: () => {
        localStorage.removeItem('user');
        sessionStorage.clear();
    },

    // Check session expiry (optional - can be implemented with JWT expiry)
    checkSession: () => {
        // Implement if using token-based auth with expiry
        return true;
    },

    // Refresh user data from API
    refreshUserData: async () => {
        const user = auth.getUser();
        if (!user) return null;

        try {
            let response;
            if (user.role === 'student') {
                response = await api.getStudentById(user.studentId);
                if (response.success) {
                    auth.updateUser(response.student);
                }
            } else if (user.role === 'teacher') {
                // Fetch teacher data if needed
                // response = await api.getTeacherById(user.id);
            }
        } catch (error) {
            console.error('Error refreshing user data:', error);
        }
    }
};

// Export for use in other modules
window.auth = auth;