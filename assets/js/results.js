// Results Management Module
const resultManager = {
    // Cache for results data
    cache: {
        results: {},
        lastFetch: {}
    },

    // Add new result
    addResult: async (resultData) => {
        try {
            // Validate data
            const errors = resultManager.validateResult(resultData);
            if (errors.length > 0) {
                return { success: false, errors };
            }

            const response = await api.addResult(resultData);
            if (response.success) {
                // Clear cache for this student
                delete resultManager.cache.results[resultData.studentId];
                
                resultManager.showNotification('Result added successfully!', 'success');
                return { success: true, id: response.id };
            }
            return { success: false, error: response.error };
        } catch (error) {
            console.error('Error adding result:', error);
            return { success: false, error: 'Network error' };
        }
    },

    // Get results by student
    getResultsByStudent: async (studentId) => {
        // Check cache
        if (resultManager.cache.results[studentId]) {
            const cached = resultManager.cache.results[studentId];
            const cacheAge = new Date() - resultManager.cache.lastFetch[studentId];
            if (cacheAge < 10 * 60 * 1000) { // 10 minutes cache
                return cached;
            }
        }

        try {
            const response = await api.getResultsByStudent(studentId);
            if (response.success) {
                resultManager.cache.results[studentId] = response.results;
                resultManager.cache.lastFetch[studentId] = new Date();
                return response.results;
            }
            return [];
        } catch (error) {
            console.error('Error fetching results:', error);
            return [];
        }
    },

    // Get results by class
    getResultsByClass: async (className, term = null) => {
        try {
            const response = await api.getResultsByClass(className, term);
            return response.success ? response.results : [];
        } catch (error) {
            console.error('Error fetching class results:', error);
            return [];
        }
    },

    // Validate result data
    validateResult: (data) => {
        const errors = [];

        if (!data.studentId) {
            errors.push('Student ID is required');
        }

        if (!data.subject) {
            errors.push('Subject is required');
        }

        if (!data.marks || data.marks < 0) {
            errors.push('Valid marks are required');
        }

        if (!data.maxMarks || data.maxMarks <= 0) {
            errors.push('Valid maximum marks are required');
        }

        if (data.marks > data.maxMarks) {
            errors.push('Marks cannot exceed maximum marks');
        }

        if (!data.term) {
            errors.push('Term is required');
        }

        return errors;
    },

    // Calculate grade
    calculateGrade: (percentage) => {
        if (percentage >= 90) return 'A+';
        if (percentage >= 80) return 'A';
        if (percentage >= 70) return 'B+';
        if (percentage >= 60) return 'B';
        if (percentage >= 50) return 'C';
        if (percentage >= 40) return 'D';
        return 'F';
    },

    // Calculate GPA (4.0 scale)
    calculateGPA: (percentage) => {
        if (percentage >= 90) return 4.0;
        if (percentage >= 80) return 3.5;
        if (percentage >= 70) return 3.0;
        if (percentage >= 60) return 2.5;
        if (percentage >= 50) return 2.0;
        if (percentage >= 40) return 1.5;
        return 0.0;
    },

    // Calculate student average
    calculateAverage: (results) => {
        if (results.length === 0) return 0;
        
        const total = results.reduce((sum, r) => sum + (r.marks / r.maxMarks * 100), 0);
        return (total / results.length).toFixed(1);
    },

    // Get subject-wise performance
    getSubjectPerformance: (results) => {
        const performance = {};

        results.forEach(result => {
            if (!performance[result.subject]) {
                performance[result.subject] = {
                    total: 0,
                    count: 0,
                    maxMarks: 0
                };
            }
            performance[result.subject].total += result.marks;
            performance[result.subject].count++;
            performance[result.subject].maxMarks += result.maxMarks;
        });

        // Calculate averages
        Object.keys(performance).forEach(subject => {
            const p = performance[subject];
            p.average = (p.total / p.maxMarks * 100).toFixed(1);
            p.grade = resultManager.calculateGrade(p.average);
        });

        return performance;
    },

    // Get term-wise performance
    getTermPerformance: (results) => {
        const performance = {};

        results.forEach(result => {
            if (!performance[result.term]) {
                performance[result.term] = {
                    total: 0,
                    count: 0,
                    maxMarks: 0,
                    subjects: {}
                };
            }

            performance[result.term].total += result.marks;
            performance[result.term].maxMarks += result.maxMarks;
            performance[result.term].count++;

            // Track per subject in term
            if (!performance[result.term].subjects[result.subject]) {
                performance[result.term].subjects[result.subject] = {
                    marks: result.marks,
                    maxMarks: result.maxMarks,
                    percentage: (result.marks / result.maxMarks * 100).toFixed(1)
                };
            }
        });

        // Calculate term averages
        Object.keys(performance).forEach(term => {
            const p = performance[term];
            p.percentage = (p.total / p.maxMarks * 100).toFixed(1);
            p.grade = resultManager.calculateGrade(p.percentage);
        });

        return performance;
    },

    // Render results table
    renderResultsTable: (results, students, containerId, options = {}) => {
        const container = document.getElementById(containerId);
        if (!container) return;

        const {
            showStudentName = true,
            showActions = false,
            onDelete = null
        } = options;

        // Create student lookup
        const studentMap = {};
        students.forEach(s => studentMap[s.studentId] = s);

        let html = `
            <table class="table">
                <thead>
                    <tr>
                        ${showStudentName ? '<th>Student</th>' : ''}
                        <th>Subject</th>
                        <th>Marks</th>
                        <th>Max Marks</th>
                        <th>Percentage</th>
                        <th>Grade</th>
                        <th>Term</th>
                        ${showActions ? '<th>Actions</th>' : ''}
                    </tr>
                </thead>
                <tbody>
        `;

        if (results.length === 0) {
            html += `<tr><td colspan="${7 + (showStudentName ? 1 : 0) + (showActions ? 1 : 0)}" style="text-align: center;">No results found</td></tr>`;
        } else {
            results.forEach(result => {
                const student = studentMap[result.studentId] || {};
                const percentage = (result.marks / result.maxMarks * 100).toFixed(1);
                const grade = resultManager.calculateGrade(percentage);

                html += '<tr>';
                if (showStudentName) {
                    html += `<td>${student.name || result.studentId}</td>`;
                }
                html += `
                    <td>${result.subject}</td>
                    <td>${result.marks}</td>
                    <td>${result.maxMarks}</td>
                    <td>${percentage}%</td>
                    <td>${grade}</td>
                    <td>${result.term}</td>
                `;

                if (showActions && onDelete) {
                    html += `<td><button class="btn btn-sm btn-danger" onclick="${onDelete('${result.id}')}">Delete</button></td>`;
                }

                html += '</tr>';
            });
        }

        html += '</tbody></table>';
        container.innerHTML = html;
    },

    // Generate chart data for student performance
    generatePerformanceChart: (results) => {
        const subjects = [];
        const percentages = [];

        results.forEach(result => {
            subjects.push(result.subject);
            percentages.push((result.marks / result.maxMarks * 100).toFixed(1));
        });

        return { subjects, percentages };
    },

    // Export results to CSV
    exportToCSV: (results, students) => {
        const headers = ['Student ID', 'Student Name', 'Subject', 'Marks', 'Max Marks', 'Percentage', 'Grade', 'Term'];
        const csvRows = [];

        csvRows.push(headers.join(','));

        const studentMap = {};
        students.forEach(s => studentMap[s.studentId] = s);

        results.forEach(result => {
            const student = studentMap[result.studentId] || {};
            const percentage = (result.marks / result.maxMarks * 100).toFixed(1);
            const grade = resultManager.calculateGrade(percentage);
            
            const row = [
                result.studentId,
                `"${student.name || 'Unknown'}"`,
                result.subject,
                result.marks,
                result.maxMarks,
                percentage + '%',
                grade,
                result.term
            ];
            csvRows.push(row.join(','));
        });

        return csvRows.join('\n');
    },

    // Get class rank
    getClassRank: (results, studentId) => {
        // Group by student
        const studentAverages = {};
        
        results.forEach(result => {
            if (!studentAverages[result.studentId]) {
                studentAverages[result.studentId] = {
                    total: 0,
                    count: 0
                };
            }
            studentAverages[result.studentId].total += result.marks / result.maxMarks * 100;
            studentAverages[result.studentId].count++;
        });

        // Calculate averages and sort
        const rankings = Object.entries(studentAverages)
            .map(([id, data]) => ({
                studentId: id,
                average: data.total / data.count
            }))
            .sort((a, b) => b.average - a.average);

        // Find rank
        const rank = rankings.findIndex(r => r.studentId === studentId) + 1;
        return {
            rank,
            total: rankings.length,
            average: rankings.find(r => r.studentId === studentId)?.average || 0
        };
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
    }
};

// Export for use in other modules
window.resultManager = resultManager;