// Student Management Module
const studentManager = {
    // Cache for student data
    cache: {
        students: null,
        lastFetch: null
    },

    // Get all students with optional class filter
    getStudents: async (className = '') => {
        try {
            const response = await api.getStudents(className);
            if (response.success) {
                studentManager.cache.students = response.students;
                studentManager.cache.lastFetch = new Date();
                return response.students;
            }
            return [];
        } catch (error) {
            console.error('Error fetching students:', error);
            return [];
        }
    },

    // Get student by ID
    getStudentById: async (id) => {
        try {
            // Check cache first
            if (studentManager.cache.students) {
                const cached = studentManager.cache.students.find(s => s.id === id || s.studentId === id);
                if (cached) return cached;
            }

            const response = await api.getStudentById(id);
            return response.success ? response.student : null;
        } catch (error) {
            console.error('Error fetching student:', error);
            return null;
        }
    },

    // Add new student
    addStudent: async (studentData) => {
        try {
            // Validate data
            const errors = studentManager.validateStudent(studentData);
            if (errors.length > 0) {
                return { success: false, errors };
            }

            const response = await api.addStudent(studentData);
            if (response.success) {
                // Clear cache
                studentManager.cache.students = null;

                // Show success message
                studentManager.showNotification('Student added successfully!', 'success');

                return {
                    success: true,
                    studentId: response.studentId,
                    rollNumber: response.rollNumber
                };
            }
            return { success: false, error: response.error };
        } catch (error) {
            console.error('Error adding student:', error);
            return { success: false, error: 'Network error' };
        }
    },

    // Update student
    updateStudent: async (id, updates) => {
        try {
            const response = await api.editStudent({ id, ...updates });
            if (response.success) {
                // Clear cache
                studentManager.cache.students = null;

                studentManager.showNotification('Student updated successfully!', 'success');
                return { success: true };
            }
            return { success: false, error: response.error };
        } catch (error) {
            console.error('Error updating student:', error);
            return { success: false, error: 'Network error' };
        }
    },

    // Delete student
    deleteStudent: async (id) => {
        if (!confirm('Are you sure you want to delete this student? This action cannot be undone.')) {
            return { success: false, cancelled: true };
        }

        try {
            const response = await api.deleteStudent(id);
            if (response.success) {
                // Clear cache
                studentManager.cache.students = null;

                studentManager.showNotification('Student deleted successfully!', 'success');
                return { success: true };
            }
            return { success: false, error: response.error };
        } catch (error) {
            console.error('Error deleting student:', error);
            return { success: false, error: 'Network error' };
        }
    },

    // Validate student data
    validateStudent: (data) => {
        const errors = [];

        if (!data.name || data.name.trim().length < 2) {
            errors.push('Name must be at least 2 characters');
        }

        if (!data.fatherName || data.fatherName.trim().length < 2) {
            errors.push('Father\'s name must be at least 2 characters');
        }

        if (!data.motherName || data.motherName.trim().length < 2) {
            errors.push('Mother\'s name must be at least 2 characters');
        }

        if (!data.dob) {
            errors.push('Date of birth is required');
        } else {
            const age = new Date().getFullYear() - new Date(data.dob).getFullYear();
            if (age < 3 || age > 20) {
                errors.push('Invalid age range');
            }
        }

        if (!data.class) {
            errors.push('Class is required');
        }

        if (!data.phone || !/^[0-9]{10}$/.test(data.phone)) {
            errors.push('Valid 10-digit phone number is required');
        }

        return errors;
    },

    // Search students
    searchStudents: (students, searchTerm) => {
        if (!searchTerm) return students;

        searchTerm = searchTerm.toLowerCase();
        return students.filter(s =>
            s.name.toLowerCase().includes(searchTerm) ||
            s.studentId.toLowerCase().includes(searchTerm) ||
            s.fatherName.toLowerCase().includes(searchTerm) ||
            s.phone.includes(searchTerm)
        );
    },

    // Filter by class
    filterByClass: (students, className) => {
        if (!className) return students;
        return students.filter(s => s.class === className);
    },

    // Sort students
    sortStudents: (students, field = 'rollNumber', direction = 'asc') => {
        return [...students].sort((a, b) => {
            let aVal = a[field];
            let bVal = b[field];

            if (field === 'rollNumber') {
                aVal = parseInt(aVal) || 0;
                bVal = parseInt(bVal) || 0;
            }

            if (direction === 'asc') {
                return aVal > bVal ? 1 : -1;
            } else {
                return aVal < bVal ? 1 : -1;
            }
        });
    },

    // Render students table
    renderStudentsTable: (students, containerId, options = {}) => {
        const container = document.getElementById(containerId);
        if (!container) return;

        const {
            showActions = true,
            onEdit = null,
            onDelete = null,
            onView = null
        } = options;

        let html = `
            <table class="table">
                <thead>
                    <tr>
                        <th>Roll No</th>
                        <th>Student ID</th>
                        <th>Name</th>
                        <th>Gender</th>
                        <th>Class</th>
                        <th>Father's Name</th>
                        <th>Phone</th>
        `;

        if (showActions) {
            html += '<th>Actions</th>';
        }

        html += '</tr></thead><tbody>';

        if (students.length === 0) {
            html += '<tr><td colspan="7" style="text-align: center;">No students found</td></tr>';
        } else {
            students.forEach(student => {
                html += `
                    <tr>
                        <td>${student.rollNumber}</td>
                        <td>${student.studentId}</td>
                        <td>${student.name}</td>
                        <td>${student.gender || 'N/A'}</td>
                        <td>Class ${student.class}</td>
                        <td>${student.fatherName}</td>
                        <td>${student.phone}</td>
                `;

                if (showActions) {
                    html += `
                        <td class="action-buttons">
                            ${onView ? `<button class="btn btn-sm btn-info" onclick="${onView('${student.id}')}">View</button>` : ''}
                            ${onEdit ? `<button class="btn btn-sm btn-primary" onclick="${onEdit('${student.id}')}">Edit</button>` : ''}
                            ${onDelete ? `<button class="btn btn-sm btn-danger" onclick="${onDelete('${student.id}')}">Delete</button>` : ''}
                        </td>
                    `;
                }

                html += '</tr>';
            });
        }

        html += '</tbody></table>';
        container.innerHTML = html;
    },

    // Export students to CSV
    exportToCSV: (students) => {
        const headers = ['Student ID', 'Name', 'Gender', 'Class', 'Roll Number', 'Father\'s Name', 'Mother\'s Name', 'DOB', 'Phone', 'Address'];
        const csvRows = [];

        // Add headers
        csvRows.push(headers.join(','));

        // Add data
        students.forEach(student => {
            const row = [
                student.studentId,
                `"${student.name}"`,
                `"${student.gender || ''}"`,
                student.class,
                student.rollNumber,
                `"${student.fatherName}"`,
                `"${student.motherName}"`,
                student.dob,
                student.phone,
                `"${student.address}"`
            ];
            csvRows.push(row.join(','));
        });

        return csvRows.join('\n');
    },

    // Get class statistics
    getClassStats: (students) => {
        const stats = {};

        students.forEach(student => {
            const className = student.class;
            if (!stats[className]) {
                stats[className] = {
                    total: 0,
                    boys: 0,
                    girls: 0
                };
            }
            stats[className].total++;

            if (student.gender && student.gender.toLowerCase() === 'male') {
                stats[className].boys++;
            } else if (student.gender && student.gender.toLowerCase() === 'female') {
                stats[className].girls++;
            }
        });

        return stats;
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

    // Generate student ID card HTML
    generateIDCard: (student) => {
        return `
            <div class="id-card">
                <div class="id-card-header">
                    <h3>Rajavadar Primary School</h3>
                    <p>Student ID Card</p>
                </div>
                <div class="id-card-photo">
                    <div class="photo-placeholder">${student.name.charAt(0)}</div>
                </div>
                <div class="id-card-body">
                    <p><strong>Name:</strong> ${student.name}</p>
                    <p><strong>Class:</strong> ${student.class}</p>
                    <p><strong>Roll No:</strong> ${student.rollNumber}</p>
                    <p><strong>ID:</strong> ${student.studentId}</p>
                    <p><strong>Father:</strong> ${student.fatherName}</p>
                </div>
                <div class="id-card-qr" id="qrcode-${student.studentId}"></div>
            </div>
        `;
    }
};

// Export for use in other modules
window.studentManager = studentManager;