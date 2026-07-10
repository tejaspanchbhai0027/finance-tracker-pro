/**
 * Storage Module
 * Handles LocalStorage operations for data persistence
 */

(function() {
    'use strict';

    /**
     * Storage Keys
     */
    const STORAGE_KEYS = {
        TRANSACTIONS: 'finance_tracker_transactions',
        BUDGETS: 'finance_tracker_budgets',
        CATEGORIES: 'finance_tracker_categories',
        SETTINGS: 'finance_tracker_settings'
    };

    /**
     * Default Categories
     */
    const DEFAULT_CATEGORIES = [
        { id: 'cat_food', name: 'Food', icon: 'fa-utensils', type: 'expense' },
        { id: 'cat_shopping', name: 'Shopping', icon: 'fa-shopping-bag', type: 'expense' },
        { id: 'cat_transport', name: 'Transport', icon: 'fa-car', type: 'expense' },
        { id: 'cat_bills', name: 'Bills', icon: 'fa-file-invoice-dollar', type: 'expense' },
        { id: 'cat_salary', name: 'Salary', icon: 'fa-briefcase', type: 'income' },
        { id: 'cat_investment', name: 'Investment', icon: 'fa-chart-line', type: 'income' },
        { id: 'cat_education', name: 'Education', icon: 'fa-graduation-cap', type: 'expense' },
        { id: 'cat_health', name: 'Health', icon: 'fa-heartbeat', type: 'expense' },
        { id: 'cat_entertainment', name: 'Entertainment', icon: 'fa-film', type: 'expense' },
        { id: 'cat_travel', name: 'Travel', icon: 'fa-plane', type: 'expense' },
        { id: 'cat_others', name: 'Others', icon: 'fa-ellipsis-h', type: 'expense' }
    ];

    /**
     * Initialize storage with default data
     */
    function initializeStorage() {
        if (!localStorage.getItem(STORAGE_KEYS.CATEGORIES)) {
            localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(DEFAULT_CATEGORIES));
        }
        if (!localStorage.getItem(STORAGE_KEYS.TRANSACTIONS)) {
            localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify([]));
        }
        if (!localStorage.getItem(STORAGE_KEYS.BUDGETS)) {
            localStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify([]));
        }
        if (!localStorage.getItem(STORAGE_KEYS.SETTINGS)) {
            localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify({
                currency: 'INR',
                theme: 'light',
                language: 'en'
            }));
        }
    }

    /**
     * Get data from LocalStorage
     * @param {string} key - Storage key
     * @returns {*} - Stored data or null
     */
    function get(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (error) {
            console.error('Error reading from storage:', error);
            return null;
        }
    }

    /**
     * Set data in LocalStorage
     * @param {string} key - Storage key
     * @param {*} value - Value to store
     * @returns {boolean} - Success status
     */
    function set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error('Error writing to storage:', error);
            return false;
        }
    }

    /**
     * Remove data from LocalStorage
     * @param {string} key - Storage key
     * @returns {boolean} - Success status
     */
    function remove(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (error) {
            console.error('Error removing from storage:', error);
            return false;
        }
    }

    /**
     * Clear all application data
     * @returns {boolean} - Success status
     */
    function clearAll() {
        try {
            Object.values(STORAGE_KEYS).forEach(key => {
                localStorage.removeItem(key);
            });
            return true;
        } catch (error) {
            console.error('Error clearing storage:', error);
            return false;
        }
    }

    /**
     * Get all transactions
     * @returns {Array} - Array of transactions
     */
    function getTransactions() {
        return get(STORAGE_KEYS.TRANSACTIONS) || [];
    }

    /**
     * Save transactions
     * @param {Array} transactions - Array of transactions
     * @returns {boolean} - Success status
     */
    function setTransactions(transactions) {
        return set(STORAGE_KEYS.TRANSACTIONS, transactions);
    }

    /**
     * Add a transaction
     * @param {Object} transaction - Transaction object
     * @returns {boolean} - Success status
     */
    function addTransaction(transaction) {
        const transactions = getTransactions();
        transaction.id = generateId();
        transaction.createdAt = new Date().toISOString();
        transactions.push(transaction);
        return setTransactions(transactions);
    }

    /**
     * Update a transaction
     * @param {string} id - Transaction ID
     * @param {Object} updates - Updated fields
     * @returns {boolean} - Success status
     */
    function updateTransaction(id, updates) {
        const transactions = getTransactions();
        const index = transactions.findIndex(t => t.id === id);
        if (index !== -1) {
            transactions[index] = { ...transactions[index], ...updates, updatedAt: new Date().toISOString() };
            return setTransactions(transactions);
        }
        return false;
    }

    /**
     * Delete a transaction
     * @param {string} id - Transaction ID
     * @returns {boolean} - Success status
     */
    function deleteTransaction(id) {
        const transactions = getTransactions();
        const filtered = transactions.filter(t => t.id !== id);
        return setTransactions(filtered);
    }

    /**
     * Get budgets
     * @returns {Array} - Array of budgets
     */
    function getBudgets() {
        return get(STORAGE_KEYS.BUDGETS) || [];
    }

    /**
     * Save budgets
     * @param {Array} budgets - Array of budgets
     * @returns {boolean} - Success status
     */
    function setBudgets(budgets) {
        return set(STORAGE_KEYS.BUDGETS, budgets);
    }

    /**
     * Get categories
     * @returns {Array} - Array of categories
     */
    function getCategories() {
        return get(STORAGE_KEYS.CATEGORIES) || DEFAULT_CATEGORIES;
    }

    /**
     * Save categories
     * @param {Array} categories - Array of categories
     * @returns {boolean} - Success status
     */
    function setCategories(categories) {
        return set(STORAGE_KEYS.CATEGORIES, categories);
    }

    /**
     * Get settings
     * @returns {Object} - Settings object
     */
    function getSettings() {
        return get(STORAGE_KEYS.SETTINGS) || {
            currency: 'INR',
            theme: 'light',
            language: 'en'
        };
    }

    /**
     * Save settings
     * @param {Object} settings - Settings object
     * @returns {boolean} - Success status
     */
    function setSettings(settings) {
        return set(STORAGE_KEYS.SETTINGS, settings);
    }

    /**
     * Generate unique ID
     * @returns {string} - Unique ID
     */
    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    /**
     * Export all data
     * @returns {Object} - All application data
     */
    function exportData() {
        return {
            transactions: getTransactions(),
            budgets: getBudgets(),
            categories: getCategories(),
            settings: getSettings(),
            exportedAt: new Date().toISOString()
        };
    }

    /**
     * Import data
     * @param {Object} data - Data to import
     * @returns {boolean} - Success status
     */
    function importData(data) {
        try {
            if (data.transactions) setTransactions(data.transactions);
            if (data.budgets) setBudgets(data.budgets);
            if (data.categories) setCategories(data.categories);
            if (data.settings) setSettings(data.settings);
            return true;
        } catch (error) {
            console.error('Error importing data:', error);
            return false;
        }
    }

    /**
     * Export storage functions
     */
    window.Storage = {
        initializeStorage,
        get,
        set,
        remove,
        clearAll,
        getTransactions,
        setTransactions,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        getBudgets,
        setBudgets,
        getCategories,
        setCategories,
        getSettings,
        setSettings,
        exportData,
        importData,
        STORAGE_KEYS,
        DEFAULT_CATEGORIES
    };

})();
