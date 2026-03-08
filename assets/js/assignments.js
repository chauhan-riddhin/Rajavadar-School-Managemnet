// Assignments Management Module
const assignmentManager = {
    // Cache for assignments
    cache: {
        assignments: {},
        lastFetch: {}
    },

    // Add new assignment
    addAssignment: async (assignmentData) => {
        try {
            // Validate data
            const errors = assignmentManager.validateAssignment(assignmentData);
            if (errors.length > 0) {
                return { success: false, errors };
            }

            const response = await api.addAssignment(assignmentData);
            if (response.success) {
                // Clear cache for this class
                delete assignmentManager.cache.assignments[assignmentData.class];

                assignmentManager.showNotification('Assignment posted successfully!', 'success');
                return { success: true, id: response.id };
            }
            return { success: false, error: response.error };
        } catch (error) {
            console.error('Error adding assignment:', error);
            return { success: false, error: 'Network error' };
        }
    },

    // Get assignments
    getAssignments: async (className = null) => {
        const cacheKey = className || 'all';

        // Check cache
        if (assignmentManager.cache.assignments[cacheKey]) {
            const cached = assignmentManager.cache.assignments[cacheKey];
            const cacheAge = new Date() - assignmentManager.cache.lastFetch[cacheKey];
            if (cacheAge < 5 * 60 * 1000) { // 5 minutes cache
                return cached;
            }
        }

        try {
            const response = await api.getAssignments(className);
            if (response.success) {
                assignmentManager.cache.assignments[cacheKey] = response.assignments;
                assignmentManager.cache.lastFetch[cacheKey] = new Date();
                return response.assignments;
            }
            return [];
        } catch (error) {
            console.error('Error fetching assignments:', error);
            return [];
        }
    },

    // Delete assignment
    deleteAssignment: async (id) => {
        if (!confirm('Are you sure you want to delete this assignment?')) {
            return { success: false, cancelled: true };
        }

        try {
            const response = await api.deleteAssignment(id);
            if (response.success) {
                // Clear all caches
                assignmentManager.cache.assignments = {};

                assignmentManager.showNotification('Assignment deleted successfully!', 'success');
                return { success: true };
            }
            return { success: false, error: response.error };
        } catch (error) {
            console.error('Error deleting assignment:', error);
            return { success: false, error: 'Network error' };
        }
    },

    // Validate assignment data
    validateAssignment: (data) => {
        const errors = [];

        if (!data.title || data.title.trim().length < 3) {
            errors.push('Title must be at least 3 characters');
        }

        if (!data.description || data.description.trim().length < 10) {
            errors.push('Description must be at least 10 characters');
        }

        if (!data.class) {
            errors.push('Class is required');
        }

        if (!data.subject) {
            errors.push('Subject is required');
        }

        // Validate file URL if provided
        if (data.fileUrl && !assignmentManager.isValidUrl(data.fileUrl)) {
            errors.push('Invalid file URL');
        }

        return errors;
    },

    // Check if URL is valid
    isValidUrl: (string) => {
        try {
            new URL(string);
            return true;
        } catch (_) {
            return false;
        }
    },

    // Filter assignments by subject
    filterBySubject: (assignments, subject) => {
        if (!subject) return assignments;
        return assignments.filter(a => a.subject === subject);
    },

    // Sort assignments by date
    sortByDate: (assignments, ascending = false) => {
        return [...assignments].sort((a, b) => {
            const dateA = new Date(a.date);
            const dateB = new Date(b.date);
            return ascending ? dateA - dateB : dateB - dateA;
        });
    },

    // Get recent assignments
    getRecentAssignments: (assignments, limit = 5) => {
        return assignmentManager.sortByDate(assignments).slice(0, limit);
    },

    // Search assignments
    searchAssignments: (assignments, searchTerm) => {
        if (!searchTerm) return assignments;

        searchTerm = searchTerm.toLowerCase();
        return assignments.filter(a =>
            a.title.toLowerCase().includes(searchTerm) ||
            a.description.toLowerCase().includes(searchTerm) ||
            a.subject.toLowerCase().includes(searchTerm)
        );
    },

    // Render assignments
    renderAssignments: (assignments, containerId, options = {}) => {
        const container = document.getElementById(containerId);
        if (!container) return;

        const {
            showActions = false,
            showClass = true,
            onDelete = null,
            compact = false
        } = options;

        container.innerHTML = '';

        if (assignments.length === 0) {
            container.innerHTML = '<p style="text-align: center; padding: 2rem;">No assignments found</p>';
            return;
        }

        assignments.forEach(assignment => {
            const date = new Date(assignment.date).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
            });

            const card = document.createElement('div');
            card.className = 'assignment-card stat-card';

            let actionsHtml = '';
            if (showActions && onDelete) {
                actionsHtml = `<button class="btn btn-sm btn-danger" onclick="${onDelete('${assignment.id}')}">Delete</button>`;
            }

            if (compact) {
                // Compact view for mobile
                card.innerHTML = `
                    <div style="display: flex; justify-content: space-between; align-items: start;">
                        <div>
                            <h3>${assignment.title}</h3>
                            <p style="color: #666; font-size: 0.9rem;">${assignment.subject} • Class ${assignment.class}</p>
                        </div>
                        ${actionsHtml}
                    </div>
                    <p style="margin: 0.5rem 0; color: #444;">${assignment.description.substring(0, 100)}${assignment.description.length > 100 ? '...' : ''}</p>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 0.5rem;">
                        <span style="color: #666; font-size: 0.8rem;">Posted: ${date}</span>
                        ${assignment.fileUrl ? `<a href="${assignment.fileUrl}" target="_blank" class="btn btn-sm btn-primary">Download</a>` : ''}
                    </div>
                `;
            } else {
                // Full view
                let classInfo = showClass ? `<span><strong>Class:</strong> ${assignment.class}</span>` : '';

                card.innerHTML = `
                    <div style="display: flex; justify-content: space-between; align-items: start;">
                        <h3>${assignment.title}</h3>
                        ${actionsHtml}
                    </div>
                    <p style="margin: 1rem 0; color: #666;">${assignment.description}</p>
                    <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin-bottom: 1rem;">
                        <span><strong>Subject:</strong> ${assignment.subject}</span>
                        ${classInfo}
                        <span><strong>Posted:</strong> ${date}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <span style="color: #666;">Posted by: ${assignment.postedBy}</span>
                        ${assignment.fileUrl ?
                        `<a href="${assignment.fileUrl}" target="_blank" class="btn btn-primary">Download File</a>` :
                        '<span style="color: #999;">No file attached</span>'
                    }
                    </div>
                `;
            }

            container.appendChild(card);
        });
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

    // Get classes
    getClasses: () => {
        return ['1', '2', '3', '4', '5', '6', '7', '8'];
    },

    // Group assignments by subject
    groupBySubject: (assignments) => {
        const grouped = {};

        assignments.forEach(assignment => {
            if (!grouped[assignment.subject]) {
                grouped[assignment.subject] = [];
            }
            grouped[assignment.subject].push(assignment);
        });

        return grouped;
    },

    // Get assignment statistics
    getStats: (assignments) => {
        const stats = {
            total: assignments.length,
            bySubject: {},
            byClass: {},
            recent: 0
        };

        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

        assignments.forEach(assignment => {
            // Count by subject
            if (!stats.bySubject[assignment.subject]) {
                stats.bySubject[assignment.subject] = 0;
            }
            stats.bySubject[assignment.subject]++;

            // Count by class
            if (!stats.byClass[assignment.class]) {
                stats.byClass[assignment.class] = 0;
            }
            stats.byClass[assignment.class]++;

            // Count recent
            if (new Date(assignment.date) > oneWeekAgo) {
                stats.recent++;
            }
        });

        return stats;
    },

    // Export assignments to CSV
    exportToCSV: (assignments) => {
        const headers = ['Title', 'Description', 'Class', 'Subject', 'Posted By', 'Date', 'File URL'];
        const csvRows = [];

        csvRows.push(headers.join(','));

        assignments.forEach(assignment => {
            const row = [
                `"${assignment.title}"`,
                `"${assignment.description.replace(/"/g, '""')}"`,
                assignment.class,
                assignment.subject,
                assignment.postedBy,
                new Date(assignment.date).toLocaleString(),
                assignment.fileUrl || ''
            ];
            csvRows.push(row.join(','));
        });

        return csvRows.join('\n');
    },

    // Check if assignment has file
    hasFile: (assignment) => {
        return assignment.fileUrl && assignment.fileUrl.trim() !== '';
    },

    // Get file type from URL
    getFileType: (url) => {
        if (!url) return null;

        const extension = url.split('.').pop().toLowerCase();
        const types = {
            'pdf': 'PDF',
            'doc': 'Word',
            'docx': 'Word',
            'xls': 'Excel',
            'xlsx': 'Excel',
            'ppt': 'PowerPoint',
            'pptx': 'PowerPoint',
            'jpg': 'Image',
            'jpeg': 'Image',
            'png': 'Image',
            'gif': 'Image',
            'txt': 'Text'
        };

        return types[extension] || 'File';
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

    // Download assignment file
    downloadFile: (url, filename) => {
        const a = document.createElement('a');
        a.href = url;
        a.download = filename || 'download';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }
};

// Export for use in other modules
window.assignmentManager = assignmentManager;