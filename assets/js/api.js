// API Configuration
const API = {
    // Replace with your Google Apps Script Web App URL after deployment
    baseUrl: 'https://script.google.com/macros/s/AKfycbzLL4dUu4EPEOlz5HYnwHyi3mWxS3ODuIUekHd_y3irU9btLbVCJQTnFk9PmOpAtnhR/exec',

    // Main request method - FIXED VERSION
    async request(action, params = {}) {
        try {
            // Add action to params
            params.action = action;

            const payload = JSON.stringify(params);

            console.log('Sending request:', { action, params });

            const response = await fetch(this.baseUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'text/plain;charset=utf-8',
                },
                body: payload
            });

            const text = await response.text();
            console.log('Raw response:', text);

            try {
                return JSON.parse(text);
            } catch (e) {
                console.error('Failed to parse response:', text);
                return { success: false, error: 'Invalid server response' };
            }
        } catch (error) {
            console.error('API Error:', error);
            return { success: false, error: 'Network error: ' + error.message };
        }
    },

    // Alternative GET method if POST doesn't work
    async requestGet(action, params = {}) {
        try {
            params.action = action;
            const queryString = Object.keys(params)
                .map(key => encodeURIComponent(key) + '=' + encodeURIComponent(params[key]))
                .join('&');

            const url = this.baseUrl + '?' + queryString;

            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                }
            });

            const text = await response.text();

            try {
                return JSON.parse(text);
            } catch (e) {
                console.error('Failed to parse response:', text);
                return { success: false, error: 'Invalid server response' };
            }
        } catch (error) {
            console.error('API Error:', error);
            return { success: false, error: 'Network error: ' + error.message };
        }
    }
};

// API wrapper functions - FIXED VERSION
const api = {
    // Test connection
    testConnection: async () => {
        return await API.request('getSystemStatus');
    },

    // Authentication
    login: async (username, password, role) => {
        return await API.request('login', {
            username: username,
            password: password,
            role: role
        });
    },

    // Student Management
    addStudent: async (params) => {
        return await API.request('addStudent', params);
    },
    editStudent: async (params) => {
        return await API.request('editStudent', params);
    },
    deleteStudent: async (id) => {
        return await API.request('deleteStudent', { id: id });
    },
    getStudents: async (className = '') => {
        return await API.request('getStudents', { class: className });
    },
    getStudentById: async (id) => {
        return await API.request('getStudentById', { id: id });
    },

    // Teacher Management
    addTeacher: async (params) => {
        return await API.request('addTeacher', params);
    },
    editTeacher: async (params) => {
        return await API.request('editTeacher', params);
    },
    deleteTeacher: async (id) => {
        return await API.request('deleteTeacher', { id: id });
    },
    getTeachers: async () => {
        return await API.request('getTeachers');
    },

    // Attendance
    markAttendance: async (params) => {
        return await API.request('markAttendance', params);
    },
    getAttendanceByClass: async (className, date) => {
        return await API.request('getAttendanceByClass', {
            class: className,
            date: date
        });
    },
    getAttendanceByStudent: async (studentId) => {
        return await API.request('getAttendanceByStudent', {
            studentId: studentId
        });
    },
    getMonthlyReport: async (className, month, year) => {
        return await API.request('getMonthlyReport', {
            class: className,
            month: month,
            year: year
        });
    },

    // Results
    addResult: async (params) => {
        return await API.request('addResult', params);
    },
    addFullResult: async (params) => {
        return await API.request('addFullResult', params);
    },
    getResultsByStudent: async (studentId) => {
        return await API.request('getResultsByStudent', {
            studentId: studentId
        });
    },
    getResultsByClass: async (className, term) => {
        return await API.request('getResultsByClass', {
            class: className,
            term: term
        });
    },

    // Notices
    addNotice: async (params) => {
        return await API.request('addNotice', params);
    },
    getNotices: async (targetRole = '') => {
        return await API.request('getNotices', { targetRole: targetRole });
    },
    deleteNotice: async (id) => {
        return await API.request('deleteNotice', { id: id });
    },

    // Assignments
    addAssignment: async (params) => {
        return await API.request('addAssignment', params);
    },
    getAssignments: async (className = '') => {
        return await API.request('getAssignments', { class: className });
    },
    deleteAssignment: async (id) => {
        return await API.request('deleteAssignment', { id: id });
    },

    // Statistics
    getClassStats: async () => {
        return await API.request('getClassStats');
    },
    getAttendanceStats: async (date) => {
        return await API.request('getAttendanceStats', { date: date });
    },
    getMonthlyAttendanceChart: async (month, year) => {
        return await API.request('getMonthlyAttendanceChart', {
            month: month,
            year: year
        });
    },

    // Activities
    getActivities: async () => {
        return await API.request('getActivities');
    },
    addActivity: async (userRole, action, description) => {
        return await API.request('addActivity', {
            userRole: userRole,
            action: action,
            description: description
        });
    },

    // System
    initialize: async () => {
        return await API.request('initialize');
    },
    getStatus: async () => {
        return await API.request('status');
    }
};

// Auth helper
const auth = {
    getUser: () => {
        const user = localStorage.getItem('user');
        return user ? JSON.parse(user) : null;
    },

    logout: () => {
        localStorage.removeItem('user');
        window.location.href = '../index.html';
    },

    requireAuth: (role) => {
        const user = auth.getUser();
        if (!user) {
            window.location.href = '../index.html';
            return false;
        }
        if (role && user.role !== role) {
            window.location.href = `../${user.role}/dashboard.html`;
            return false;
        }
        return true;
    }
};

// Make sure objects are available globally
window.api = api;
window.auth = auth;