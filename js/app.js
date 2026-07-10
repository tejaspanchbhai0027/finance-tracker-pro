/**
 * Finance Tracker Pro - Main Application File
 * 
 * This is the entry point for the Finance Tracker Pro application.
 * It initializes the application and sets up global configurations.
 */

(function() {
    'use strict';

    /**
     * Application Configuration
     */
    const APP_CONFIG = {
        name: 'Finance Tracker Pro',
        version: '1.0.0',
        storageKeys: {
            user: 'finance_tracker_user',
            transactions: 'finance_tracker_transactions',
            budget: 'finance_tracker_budget',
            theme: 'finance_tracker_theme',
            settings: 'finance_tracker_settings',
            categories: 'finance_tracker_categories'
        }
    };

    /**
     * Initialize Application
     */
    function initApp() {
        console.log(`${APP_CONFIG.name} v${APP_CONFIG.version} initialized`);
        
        // Load saved theme
        loadTheme();
        
        // Initialize other modules will be added in subsequent modules
    }

    /**
     * Load Theme from LocalStorage
     */
    function loadTheme() {
        const savedTheme = localStorage.getItem(APP_CONFIG.storageKeys.theme);
        if (savedTheme) {
            document.documentElement.setAttribute('data-theme', savedTheme);
        }
    }

    /**
     * DOM Content Loaded Event
     */
    document.addEventListener('DOMContentLoaded', initApp);

})();
