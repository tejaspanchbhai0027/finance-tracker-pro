/**
 * Settings Module
 * Handles application settings and preferences management
 */

(function() {
    'use strict';

    /**
     * Initialize settings page
     */
    function initSettingsPage() {
        // Check authentication
        if (!Auth.isAuthenticated()) {
            window.location.href = 'login.html';
            return;
        }

        // Initialize storage
        Storage.initializeStorage();

        // Load user information
        loadUserInfo();

        // Load current settings
        loadSettings();

        // Setup event listeners
        setupEventListeners();
    }

    /**
     * Load user information
     */
    function loadUserInfo() {
        const currentUser = Auth.getCurrentUser();
        if (currentUser) {
            const userName = `${currentUser.firstName} ${currentUser.lastName}`;
            document.getElementById('userName').textContent = userName;
        }
    }

    /**
     * Load current settings
     */
    function loadSettings() {
        const settings = Storage.getSettings();

        // General settings
        document.getElementById('currency').value = settings.currency || 'INR';
        document.getElementById('language').value = settings.language || 'en';
        document.getElementById('dateFormat').value = settings.dateFormat || 'DD/MM/YYYY';

        // Appearance settings
        document.getElementById('theme').value = settings.theme || 'light';

        // Notification settings
        document.getElementById('emailNotifications').checked = settings.emailNotifications || false;
        document.getElementById('budgetAlerts').checked = settings.budgetAlerts || false;
        document.getElementById('weeklyReports').checked = settings.weeklyReports || false;

        // Apply theme
        applyTheme(settings.theme || 'light');
    }

    /**
     * Setup event listeners
     */
    function setupEventListeners() {
        // General settings form
        document.getElementById('generalSettingsForm').addEventListener('submit', handleGeneralSettings);

        // Appearance settings form
        document.getElementById('appearanceSettingsForm').addEventListener('submit', handleAppearanceSettings);

        // Notification settings form
        document.getElementById('notificationSettingsForm').addEventListener('submit', handleNotificationSettings);

        // Security settings form
        document.getElementById('securitySettingsForm').addEventListener('submit', handleSecuritySettings);

        // Export data button
        document.getElementById('exportDataBtn').addEventListener('click', exportData);

        // Import data button
        document.getElementById('importDataBtn').addEventListener('click', () => {
            document.getElementById('importDataInput').click();
        });

        // Import data input
        document.getElementById('importDataInput').addEventListener('change', importData);

        // Clear data button
        document.getElementById('clearDataBtn').addEventListener('click', confirmClearData);

        // Delete account button
        document.getElementById('deleteAccountBtn').addEventListener('click', confirmDeleteAccount);

        // Theme change preview
        document.getElementById('theme').addEventListener('change', function() {
            applyTheme(this.value);
        });

        // User menu
        const userMenuBtn = document.getElementById('userMenuBtn');
        const userDropdown = document.getElementById('userDropdown');
        
        if (userMenuBtn && userDropdown) {
            userMenuBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                userDropdown.classList.toggle('active');
            });

            document.addEventListener('click', () => {
                userDropdown.classList.remove('active');
            });
        }

        // Logout button
        document.getElementById('logoutBtn').addEventListener('click', (e) => {
            e.preventDefault();
            Auth.logoutUser();
        });

        // Mobile menu
        const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
        const navbarNav = document.querySelector('.navbar-nav');
        
        if (mobileMenuBtn && navbarNav) {
            mobileMenuBtn.addEventListener('click', () => {
                navbarNav.classList.toggle('active');
            });
        }
    }

    /**
     * Handle general settings submission
     * @param {Event} e - Form submit event
     */
    async function handleGeneralSettings(e) {
        e.preventDefault();

        const settings = Storage.getSettings();
        const formData = new FormData(e.target);

        settings.currency = formData.get('currency');
        settings.language = formData.get('language');
        settings.dateFormat = formData.get('dateFormat');

        Storage.setSettings(settings);
        showToast('General settings saved successfully', 'success');
    }

    /**
     * Handle appearance settings submission
     * @param {Event} e - Form submit event
     */
    async function handleAppearanceSettings(e) {
        e.preventDefault();

        const settings = Storage.getSettings();
        const formData = new FormData(e.target);

        settings.theme = formData.get('theme');

        Storage.setSettings(settings);
        applyTheme(settings.theme);
        showToast('Appearance settings saved successfully', 'success');
    }

    /**
     * Handle notification settings submission
     * @param {Event} e - Form submit event
     */
    async function handleNotificationSettings(e) {
        e.preventDefault();

        const settings = Storage.getSettings();
        const formData = new FormData(e.target);

        settings.emailNotifications = formData.get('emailNotifications') === 'on';
        settings.budgetAlerts = formData.get('budgetAlerts') === 'on';
        settings.weeklyReports = formData.get('weeklyReports') === 'on';

        Storage.setSettings(settings);
        showToast('Notification settings saved successfully', 'success');
    }

    /**
     * Handle security settings submission
     * @param {Event} e - Form submit event
     */
    async function handleSecuritySettings(e) {
        e.preventDefault();

        const form = e.target;
        const formData = new FormData(form);

        const currentPassword = formData.get('currentPassword');
        const newPassword = formData.get('newPassword');
        const confirmPassword = formData.get('confirmPassword');

        // Validate passwords
        if (!currentPassword || !newPassword || !confirmPassword) {
            showToast('Please fill in all password fields', 'error');
            return;
        }

        if (newPassword !== confirmPassword) {
            showToast('New passwords do not match', 'error');
            return;
        }

        // Validate password strength
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
        if (!passwordRegex.test(newPassword)) {
            showToast('Password must be at least 8 characters with uppercase, lowercase, and number', 'error');
            return;
        }

        // In a real application, you would verify the current password with the backend
        // For this demo, we'll just update the user's password in localStorage
        const currentUser = Auth.getCurrentUser();
        if (currentUser) {
            const users = JSON.parse(localStorage.getItem('finance_tracker_users') || '[]');
            const userIndex = users.findIndex(u => u.id === currentUser.id);
            
            if (userIndex !== -1) {
                // Simple hash for demo (in production, use proper hashing)
                let hash = 0;
                for (let i = 0; i < newPassword.length; i++) {
                    hash = ((hash << 5) - hash) + newPassword.charCodeAt(i);
                    hash = hash & hash;
                }
                
                users[userIndex].password = hash.toString(16);
                localStorage.setItem('finance_tracker_users', JSON.stringify(users));
                
                form.reset();
                showToast('Password changed successfully', 'success');
            }
        }
    }

    /**
     * Apply theme to the application
     * @param {string} theme - Theme name
     */
    function applyTheme(theme) {
        let effectiveTheme = theme;
        
        if (theme === 'auto') {
            effectiveTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        }

        if (effectiveTheme === 'dark') {
            document.body.classList.add('dark-theme');
        } else {
            document.body.classList.remove('dark-theme');
        }
    }

    /**
     * Export data
     */
    function exportData() {
        const data = Storage.exportData();
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `finance_tracker_data_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        showToast('Data exported successfully', 'success');
    }

    /**
     * Import data
     * @param {Event} e - File input change event
     */
    function importData(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function(event) {
            try {
                const data = JSON.parse(event.target.result);
                
                if (Storage.importData(data)) {
                    showToast('Data imported successfully', 'success');
                    loadSettings();
                } else {
                    showToast('Failed to import data', 'error');
                }
            } catch (error) {
                console.error('Import error:', error);
                showToast('Invalid file format', 'error');
            }
        };
        reader.readAsText(file);
        
        // Reset input
        e.target.value = '';
    }

    /**
     * Confirm clear data
     */
    function confirmClearData() {
        if (confirm('Are you sure you want to clear all data? This action cannot be undone.')) {
            Storage.clearAll();
            showToast('All data cleared successfully', 'success');
            
            // Reload page to reflect changes
            setTimeout(() => {
                window.location.reload();
            }, 1000);
        }
    }

    /**
     * Confirm delete account
     */
    function confirmDeleteAccount() {
        if (confirm('Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently deleted.')) {
            const currentUser = Auth.getCurrentUser();
            if (currentUser) {
                // Remove user from users list
                const users = JSON.parse(localStorage.getItem('finance_tracker_users') || '[]');
                const filteredUsers = users.filter(u => u.id !== currentUser.id);
                localStorage.setItem('finance_tracker_users', JSON.stringify(filteredUsers));
                
                // Clear all data
                Storage.clearAll();
                
                // Logout
                Auth.logoutUser();
                
                showToast('Account deleted successfully', 'success');
            }
        }
    }

    /**
     * Show toast notification
     * @param {string} message - Toast message
     * @param {string} type - Toast type (success, error, warning, info)
     */
    function showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <i class="fas fa-${getToastIcon(type)} toast-icon"></i>
            <div class="toast-content">
                <div class="toast-title">${type.charAt(0).toUpperCase() + type.slice(1)}</div>
                <div class="toast-message">${message}</div>
            </div>
            <button class="toast-close">
                <i class="fas fa-times"></i>
            </button>
        `;

        container.appendChild(toast);

        // Remove toast after 3 seconds
        setTimeout(() => {
            toast.style.animation = 'slideOutRight 0.3s ease-out';
            setTimeout(() => toast.remove(), 300);
        }, 3000);

        // Close button
        const closeBtn = toast.querySelector('.toast-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => toast.remove());
        }
    }

    /**
     * Get toast icon based on type
     * @param {string} type - Toast type
     * @returns {string} - Icon name
     */
    function getToastIcon(type) {
        const icons = {
            success: 'check-circle',
            error: 'exclamation-circle',
            warning: 'exclamation-triangle',
            info: 'info-circle'
        };
        return icons[type] || 'info-circle';
    }

    /**
     * Export settings functions
     */
    window.Settings = {
        initSettingsPage,
        loadSettings,
        applyTheme,
        exportData,
        importData,
        clearData: confirmClearData,
        deleteAccount: confirmDeleteAccount
    };

})();
