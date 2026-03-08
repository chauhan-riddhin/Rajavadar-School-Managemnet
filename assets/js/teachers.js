// Teacher Management Module
const teacherManager = {
    // Cache for teacher data
    cache: {
        teachers: null,
        lastFetch: null
    },

    // Get all teachers
    getTeachers: async () => {
        try {
            const response = await api.getTeachers();
            if (response.success) {
                teacherManager.cache.teachers = response.teachers;
                teacherManager.cache.lastFetch = new Date();
                return response.teachers;
            }
            return [];
        } catch (error) {
            console.error('Error fetching teachers:', error);
            return [];
        }
    },

    // Add new teacher
    addTeacher: async (teacherData) => {
        try {
            // Validate data
            const errors = teacherManager.validateTeacher(teacherData);
            if (errors.length > 0) {
                return { success: false, errors };
            }

            const response = await api.addTeacher(teacherData);
            if (response.success) {
                // Clear cache
                teacherManager.cache.teachers = null;

                teacherManager.showNotification('Teacher added successfully!', 'success');
                return { success: true, id: response.id };
            }
            return { success: false, error: response.error };
        } catch (error) {
            console.error('Error adding teacher:', error);
            return { success: false, error: 'Network error' };
        }
    },

    // Update teacher
    updateTeacher: async (id, updates) => {
        try {
            const response = await api.editTeacher({ id, ...updates });
            if (response.success) {
                // Clear cache
                teacherManager.cache.teachers = null;

                teacherManager.showNotification('Teacher updated successfully!', 'success');
                return { success: true };
            }
            return { success: false, error: response.error };
        } catch (error) {
            console.error('Error updating teacher:', error);
            return { success: false, error: 'Network error' };
        }
    },

    // Delete teacher
    deleteTeacher: async (id) => {
        if (!confirm('Are you sure you want to delete this teacher?')) {
            return { success: false, cancelled: true };
        }

        try {
            const response = await api.deleteTeacher(id);
            if (response.success) {
                // Clear cache
                teacherManager.cache.teachers = null;

                teacherManager.showNotification('Teacher deleted successfully!', 'success');
                return { success: true };
            }
            return { success: false, error: response.error };
        } catch (error) {
            console.error('Error deleting teacher:', error);
            return { success: false, error: 'Network error' };
        }
    },

    // Validate teacher data
    validateTeacher: (data) => {
        const errors = [];

        if (!data.name || data.name.trim().length < 2) {
            errors.push('Name must be at least 2 characters');
        }

        if (!data.subject) {
            errors.push('Subject is required');
        }

        if (!data.username || data.username.trim().length < 3) {
            errors.push('Username must be at least 3 characters');
        }

        if (data.password && data.password.length < 6) {
            errors.push('Password must be at least 6 characters');
        }

        return errors;
    },

    // Get teachers by subject
    getTeachersBySubject: (teachers, subject) => {
        return teachers.filter(t => t.subject === subject);
    },

    // Get class teacher
    getClassTeacher: (teachers, className) => {
        return teachers.find(t => t.assignedClass === className);
    },

    // Assign class to teacher
    assignClass: async (teacherId, className) => {
        return await teacherManager.updateTeacher(teacherId, { assignedClass: className });
    },

    // Remove class assignment
    removeClassAssignment: async (teacherId) => {
        return await teacherManager.updateTeacher(teacherId, { assignedClass: '' });
    },

    // Render teachers table
    renderTeachersTable: (teachers, containerId, options = {}) => {
        const container = document.getElementById(containerId);
        if (!container) return;

        const {
            showActions = true,
            onEdit = null,
            onDelete = null,
            onAssign = null
        } = options;

        let html = `
            <table class="table">
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Subject</th>
                        <th>Assigned Class</th>
                        <th>Username</th>
        `;

        if (showActions) {
            html += '<th>Actions</th>';
        }

        html += '</tr></thead><tbody>';

        if (teachers.length === 0) {
            html += '<tr><td colspan="5" style="text-align: center;">No teachers found</td></tr>';
        } else {
            teachers.forEach(teacher => {
                html += `
                    <tr>
                        <td>${teacher.name}</td>
                        <td>${teacher.subject}</td>
                        <td>${teacher.assignedClass ? 'Class ' + teacher.assignedClass : 'Not Assigned'}</td>
                        <td>${teacher.username}</td>
                `;

                if (showActions) {
                    html += `
                        <td class="action-buttons">
                            ${onEdit ? `<button class="btn btn-sm btn-primary" onclick="${onEdit('${teacher.id}')}">Edit</button>` : ''}
                            ${onAssign ? `<button class="btn btn-sm btn-success" onclick="${onAssign('${teacher.id}')}">Assign Class</button>` : ''}
                            ${onDelete ? `<button class="btn btn-sm btn-danger" onclick="${onDelete('${teacher.id}')}">Delete</button>` : ''}
                        </td>
                    `;
                }

                html += '</tr>';
            });
        }

        html += '</tbody></table>';
        container.innerHTML = html;
    },

    // Get available subjects
    getSubjects: () => {
        return [
            'Maths',
            'Science',
            'English',
            'Gujarati',
            'Hindi',
            'Social Science',
            'Sanskrit',
            'PT- Picture'
        ];
    },

    // Get unassigned teachers
    getUnassignedTeachers: (teachers) => {
        return teachers.filter(t => !t.assignedClass);
    },

    // Get teacher workload stats
    getWorkloadStats: (teachers) => {
        const stats = {
            total: teachers.length,
            bySubject: {},
            assigned: 0,
            unassigned: 0
        };

        teachers.forEach(teacher => {
            // Count by subject
            if (!stats.bySubject[teacher.subject]) {
                stats.bySubject[teacher.subject] = 0;
            }
            stats.bySubject[teacher.subject]++;

            // Count assigned/unassigned
            if (teacher.assignedClass) {
                stats.assigned++;
            } else {
                stats.unassigned++;
            }
        });

        return stats;
    },

    // Search teachers
    searchTeachers: (teachers, searchTerm) => {
        if (!searchTerm) return teachers;

        searchTerm = searchTerm.toLowerCase();
        return teachers.filter(t =>
            t.name.toLowerCase().includes(searchTerm) ||
            t.subject.toLowerCase().includes(searchTerm) ||
            t.username.toLowerCase().includes(searchTerm)
        );
    },

    // Show notification
    showNotification: (message, type = 'info') => {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        document.body.appendChild(notification);

        setTimeout(() => {
            notification.remove();
        }, 3000);
    },

    // Generate teacher credentials
    generateCredentials: (teacher) => {
        return {
            username: teacher.username,
            password: teacher.password || 'teacher123',
            loginUrl: window.location.origin + '/index.html'
        };
    },

    // Export teachers to CSV
    exportToCSV: (teachers) => {
        const headers = ['Name', 'Subject', 'Assigned Class', 'Username', 'Created At'];
        const csvRows = [];

        csvRows.push(headers.join(','));

        teachers.forEach(teacher => {
            const row = [
                `"${teacher.name}"`,
                teacher.subject,
                teacher.assignedClass || 'Not Assigned',
                teacher.username,
                new Date(teacher.createdAt).toLocaleDateString()
            ];
            csvRows.push(row.join(','));
        });

        return csvRows.join('\n');
    }
};

// Export for use in other modules
window.teacherManager = teacherManager;