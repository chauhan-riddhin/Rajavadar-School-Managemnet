// Notices Management Module
const noticeManager = {
    // Cache for notices
    cache: {
        notices: null,
        lastFetch: null
    },

    // Add new notice
    addNotice: async (noticeData) => {
        try {
            // Validate data
            const errors = noticeManager.validateNotice(noticeData);
            if (errors.length > 0) {
                return { success: false, errors };
            }

            const response = await api.addNotice(noticeData);
            if (response.success) {
                // Clear cache
                noticeManager.cache.notices = null;
                
                noticeManager.showNotification('Notice posted successfully!', 'success');
                return { success: true, id: response.id };
            }
            return { success: false, error: response.error };
        } catch (error) {
            console.error('Error adding notice:', error);
            return { success: false, error: 'Network error' };
        }
    },

    // Get notices
    getNotices: async (targetRole = null) => {
        // Check cache
        if (noticeManager.cache.notices) {
            const cacheAge = new Date() - noticeManager.cache.lastFetch;
            if (cacheAge < 5 * 60 * 1000) { // 5 minutes cache
                if (targetRole) {
                    return noticeManager.filterByRole(noticeManager.cache.notices, targetRole);
                }
                return noticeManager.cache.notices;
            }
        }

        try {
            const response = await api.getNotices(targetRole);
            if (response.success) {
                noticeManager.cache.notices = response.notices;
                noticeManager.cache.lastFetch = new Date();
                return response.notices;
            }
            return [];
        } catch (error) {
            console.error('Error fetching notices:', error);
            return [];
        }
    },

    // Delete notice
    deleteNotice: async (id) => {
        if (!confirm('Are you sure you want to delete this notice?')) {
            return { success: false, cancelled: true };
        }

        try {
            const response = await api.deleteNotice(id);
            if (response.success) {
                // Clear cache
                noticeManager.cache.notices = null;
                
                noticeManager.showNotification('Notice deleted successfully!', 'success');
                return { success: true };
            }
            return { success: false, error: response.error };
        } catch (error) {
            console.error('Error deleting notice:', error);
            return { success: false, error: 'Network error' };
        }
    },

    // Validate notice data
    validateNotice: (data) => {
        const errors = [];

        if (!data.title || data.title.trim().length < 3) {
            errors.push('Title must be at least 3 characters');
        }

        if (!data.content || data.content.trim().length < 10) {
            errors.push('Content must be at least 10 characters');
        }

        if (!data.targetRole) {
            errors.push('Target audience is required');
        }

        return errors;
    },

    // Filter notices by role
    filterByRole: (notices, role) => {
        if (!role) return notices;
        return notices.filter(n => n.targetRole === 'All' || n.targetRole === role);
    },

    // Sort notices by date
    sortByDate: (notices, ascending = false) => {
        return [...notices].sort((a, b) => {
            const dateA = new Date(a.date);
            const dateB = new Date(b.date);
            return ascending ? dateA - dateB : dateB - dateA;
        });
    },

    // Get recent notices
    getRecentNotices: (notices, limit = 5) => {
        return noticeManager.sortByDate(notices).slice(0, limit);
    },

    // Search notices
    searchNotices: (notices, searchTerm) => {
        if (!searchTerm) return notices;
        
        searchTerm = searchTerm.toLowerCase();
        return notices.filter(n => 
            n.title.toLowerCase().includes(searchTerm) ||
            n.content.toLowerCase().includes(searchTerm)
        );
    },

    // Render notices
    renderNotices: (notices, containerId, options = {}) => {
        const container = document.getElementById(containerId);
        if (!container) return;

        const {
            showActions = false,
            onDelete = null,
            maxHeight = null
        } = options;

        container.innerHTML = '';

        if (notices.length === 0) {
            container.innerHTML = '<p style="text-align: center; padding: 2rem;">No notices found</p>';
            return;
        }

        notices.forEach(notice => {
            const date = new Date(notice.date).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });

            const card = document.createElement('div');
            card.className = 'notice-card stat-card';
            
            let actionsHtml = '';
            if (showActions && onDelete) {
                actionsHtml = `<button class="btn btn-sm btn-danger" onclick="${onDelete('${notice.id}')}">Delete</button>`;
            }

            card.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: start;">
                    <h3>${notice.title}</h3>
                    ${actionsHtml}
                </div>
                <div class="notice-content" style="margin: 1rem 0; ${maxHeight ? `max-height: ${maxHeight}; overflow-y: auto;` : ''}">
                    ${notice.content.replace(/\n/g, '<br>')}
                </div>
                <div style="display: flex; justify-content: space-between; color: #666; font-size: 0.9rem;">
                    <span>Posted by: ${notice.postedBy}</span>
                    <span>Target: ${notice.targetRole}</span>
                </div>
                <div style="text-align: right; color: #999; font-size: 0.8rem; margin-top: 0.5rem;">
                    ${date}
                </div>
            `;

            container.appendChild(card);
        });
    },

    // Get available target roles
    getTargetRoles: () => {
        return [
            { value: 'All', label: 'Everyone' },
            { value: 'Admin', label: 'Admins Only' },
            { value: 'Teacher', label: 'Teachers Only' },
            { value: 'Student', label: 'Students Only' }
        ];
    },

    // Format notice for display
    formatNotice: (notice) => {
        return {
            ...notice,
            formattedDate: new Date(notice.date).toLocaleString(),
            shortContent: notice.content.length > 200 
                ? notice.content.substring(0, 200) + '...' 
                : notice.content
        };
    },

    // Group notices by target role
    groupByRole: (notices) => {
        const grouped = {};
        
        notices.forEach(notice => {
            if (!grouped[notice.targetRole]) {
                grouped[notice.targetRole] = [];
            }
            grouped[notice.targetRole].push(notice);
        });

        return grouped;
    },

    // Export notices to CSV
    exportToCSV: (notices) => {
        const headers = ['Title', 'Content', 'Posted By', 'Target Role', 'Date'];
        const csvRows = [];

        csvRows.push(headers.join(','));

        notices.forEach(notice => {
            const row = [
                `"${notice.title}"`,
                `"${notice.content.replace(/"/g, '""')}"`,
                notice.postedBy,
                notice.targetRole,
                new Date(notice.date).toLocaleString()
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

    // Get notice statistics
    getStats: (notices) => {
        const stats = {
            total: notices.length,
            byRole: {},
            recent: 0
        };

        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

        notices.forEach(notice => {
            // Count by role
            if (!stats.byRole[notice.targetRole]) {
                stats.byRole[notice.targetRole] = 0;
            }
            stats.byRole[notice.targetRole]++;

            // Count recent notices
            if (new Date(notice.date) > oneWeekAgo) {
                stats.recent++;
            }
        });

        return stats;
    }
};

// Export for use in other modules
window.noticeManager = noticeManager;