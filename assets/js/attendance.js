// Attendance Management Module
const attendanceManager = {
    // Cache for attendance data
    cache: {
        attendance: {},
        lastFetch: {}
    },

    // Mark attendance for a student
    markAttendance: async (attendanceData) => {
        try {
            // Check if attendance already marked for today
            const today = new Date().toISOString().split('T')[0];
            const existing = await attendanceManager.getAttendanceByStudent(
                attendanceData.studentId,
                today
            );

            if (existing.length > 0) {
                return {
                    success: false,
                    error: 'Attendance already marked for today'
                };
            }

            const response = await api.markAttendance(attendanceData);
            if (response.success) {
                // Clear cache for this student
                delete attendanceManager.cache.attendance[attendanceData.studentId];

                attendanceManager.showNotification('Attendance marked successfully!', 'success');
                return { success: true, id: response.id };
            }
            return { success: false, error: response.error };
        } catch (error) {
            console.error('Error marking attendance:', error);
            return { success: false, error: 'Network error' };
        }
    },

    // Mark bulk attendance
    markBulkAttendance: async (attendanceRecords) => {
        try {
            const results = [];
            for (const record of attendanceRecords) {
                const result = await attendanceManager.markAttendance(record);
                results.push(result);
            }

            const success = results.every(r => r.success);
            if (success) {
                return { success: true, count: results.length };
            } else {
                const errors = results.filter(r => !r.success).map(r => r.error);
                return { success: false, errors };
            }
        } catch (error) {
            console.error('Error marking bulk attendance:', error);
            return { success: false, error: 'Network error' };
        }
    },

    // Get attendance by class and date
    getAttendanceByClass: async (className, date = null) => {
        const cacheKey = `${className}_${date || 'today'}`;

        // Check cache
        if (attendanceManager.cache.attendance[cacheKey]) {
            const cached = attendanceManager.cache.attendance[cacheKey];
            const cacheAge = new Date() - attendanceManager.cache.lastFetch[cacheKey];
            if (cacheAge < 5 * 60 * 1000) { // 5 minutes cache
                return cached;
            }
        }

        try {
            const targetDate = date || new Date().toISOString().split('T')[0];
            const response = await api.getAttendanceByClass(className, targetDate);

            if (response.success) {
                attendanceManager.cache.attendance[cacheKey] = response.attendance;
                attendanceManager.cache.lastFetch[cacheKey] = new Date();
                return response.attendance;
            }
            return [];
        } catch (error) {
            console.error('Error fetching attendance:', error);
            return [];
        }
    },

    // Get attendance by student
    getAttendanceByStudent: async (studentId, date = null) => {
        try {
            const response = await api.getAttendanceByStudent(studentId);

            if (response.success) {
                let attendance = response.attendance;

                if (date) {
                    attendance = attendance.filter(a =>
                        a.date.split('T')[0] === date
                    );
                }

                return attendance;
            }
            return [];
        } catch (error) {
            console.error('Error fetching student attendance:', error);
            return [];
        }
    },

    // Get monthly report
    getMonthlyReport: async (className, month, year) => {
        try {
            const response = await api.getMonthlyReport(className, month, year);
            return response.success ? response.report : {};
        } catch (error) {
            console.error('Error fetching monthly report:', error);
            return {};
        }
    },

    // Calculate attendance statistics
    calculateStats: (attendance) => {
        const stats = {
            present: 0,
            absent: 0,
            total: attendance.length,
            percentage: 0
        };

        attendance.forEach(record => {
            if (record.status === 'Present') {
                stats.present++;
            } else {
                stats.absent++;
            }
        });

        if (stats.total > 0) {
            stats.percentage = (stats.present / stats.total * 100).toFixed(1);
        }

        return stats;
    },

    // Check if attendance already marked for today
    isAttendanceMarked: async (className) => {
        const today = new Date().toISOString().split('T')[0];
        const attendance = await attendanceManager.getAttendanceByClass(className, today);
        return attendance.length > 0;
    },

    // Get attendance status for a student on a specific date
    getAttendanceStatus: async (studentId, date) => {
        const attendance = await attendanceManager.getAttendanceByStudent(studentId, date);
        return attendance.length > 0 ? attendance[0].status : null;
    },

    // Render attendance table
    renderAttendanceTable: (attendance, students, containerId, options = {}) => {
        const container = document.getElementById(containerId);
        if (!container) return;

        const {
            editable = false,
            onStatusChange = null
        } = options;

        // Create student lookup
        const studentMap = {};
        students.forEach(s => studentMap[s.studentId] = s);

        let html = `
            <table class="table">
                <thead>
                    <tr>
                        <th>Roll No</th>
                        <th>Student ID</th>
                        <th>Student Name</th>
                        <th>Status</th>
                        <th>Teacher Name</th>
                    </tr>
                </thead>
                <tbody>
        `;

        if (attendance.length === 0) {
            html += '<tr><td colspan="4" style="text-align: center;">No attendance records found</td></tr>';
        } else {
            attendance.sort((a, b) => {
                const studentA = studentMap[a.studentId];
                const studentB = studentMap[b.studentId];
                return (studentA?.rollNumber || 0) - (studentB?.rollNumber || 0);
            });

            attendance.forEach(record => {
                const student = studentMap[record.studentId] || {};

                html += `
                    <tr>
                        <td>${student.rollNumber || 'N/A'}</td>
                        <td>${record.studentId}</td>
                        <td>${student.name || 'Unknown'}</td>
                        <td>
                `;

                if (editable) {
                    html += `
                        <select class="form-control status-select" 
                                data-student-id="${record.studentId}"
                                onchange="attendanceManager.updateAttendanceStatus('${record.id}', this.value, ${onStatusChange})">
                            <option value="Present" ${record.status === 'Present' ? 'selected' : ''}>Present</option>
                            <option value="Absent" ${record.status === 'Absent' ? 'selected' : ''}>Absent</option>
                        </select>
                    `;
                } else {
                    const color = record.status === 'Present' ? 'green' : 'red';
                    html += `<span style="color: ${color}">${record.status}</span>`;
                }

                html += `</td>
                        <td>${record.teacherName || 'Unknown'}</td>
                    </tr>`;
            });
        }

        html += '</tbody></table>';
        container.innerHTML = html;
    },

    // Update attendance status
    updateAttendanceStatus: async (attendanceId, newStatus, callback) => {
        // Note: This would need an API endpoint to update attendance
        // For now, just call the callback if provided
        if (callback) {
            callback(attendanceId, newStatus);
        }
    },

    // Generate attendance chart data
    generateChartData: (attendance) => {
        const dailyData = {};

        attendance.forEach(record => {
            const date = record.date.split('T')[0];
            if (!dailyData[date]) {
                dailyData[date] = { present: 0, absent: 0 };
            }
            dailyData[date][record.status === 'Present' ? 'present' : 'absent']++;
        });

        const dates = Object.keys(dailyData).sort();
        const presentData = dates.map(d => dailyData[d].present);
        const absentData = dates.map(d => dailyData[d].absent);

        return { dates, presentData, absentData };
    },

    // Export attendance to CSV
    exportToCSV: (attendance, students) => {
        const headers = ['Date', 'Student ID', 'Student Name', 'Class', 'Status', 'Teacher Name'];
        const csvRows = [];

        csvRows.push(headers.join(','));

        const studentMap = {};
        students.forEach(s => studentMap[s.studentId] = s);

        attendance.forEach(record => {
            const student = studentMap[record.studentId] || {};
            const row = [
                record.date.split('T')[0],
                record.studentId,
                `"${student.name || 'Unknown'}"`,
                record.class,
                record.status,
                `"${record.teacherName || 'Unknown'}"`
            ];
            csvRows.push(row.join(','));
        });

        return csvRows.join('\n');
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

    // Get attendance summary for a class
    getClassSummary: async (className, date) => {
        const attendance = await attendanceManager.getAttendanceByClass(className, date);
        return attendanceManager.calculateStats(attendance);
    },

    // Get student attendance summary
    getStudentSummary: async (studentId) => {
        const attendance = await attendanceManager.getAttendanceByStudent(studentId);
        return attendanceManager.calculateStats(attendance);
    }
};

// Export for use in other modules
window.attendanceManager = attendanceManager;