/**
 * Reports Module
 * Handles report generation and financial analysis
 */

(function() {
    'use strict';

    /**
     * Initialize reports page
     */
    function initReportsPage() {
        // Check authentication
        if (!Auth.isAuthenticated()) {
            window.location.href = 'login.html';
            return;
        }

        // Initialize storage
        Storage.initializeStorage();

        // Load user information
        loadUserInfo();

        // Setup event listeners
        setupEventListeners();

        // Load categories
        loadCategories();

        // Set default date range (current month)
        setDefaultDateRange();

        // Generate initial report
        generateReport();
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
     * Load categories in filter
     */
    function loadCategories() {
        const categories = Storage.getCategories();
        const categoryFilter = document.getElementById('categoryFilter');

        // Clear existing options
        categoryFilter.innerHTML = '<option value="">All Categories</option>';

        // Add categories
        categories.forEach(category => {
            categoryFilter.innerHTML += `<option value="${category.id}">${category.name}</option>`;
        });
    }

    /**
     * Set default date range to current month
     */
    function setDefaultDateRange() {
        const now = new Date();
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);

        document.getElementById('startDate').value = firstDay.toISOString().split('T')[0];
        document.getElementById('endDate').value = lastDay.toISOString().split('T')[0];
    }

    /**
     * Setup event listeners
     */
    function setupEventListeners() {
        // Generate report button
        document.getElementById('generateReportBtn').addEventListener('click', generateReport);

        // Export report button
        document.getElementById('exportReportBtn').addEventListener('click', exportReport);

        // Reset filters button
        document.getElementById('resetFiltersBtn').addEventListener('click', resetFilters);

        // Report type change
        document.getElementById('reportType').addEventListener('change', handleReportTypeChange);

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
     * Handle report type change
     */
    function handleReportTypeChange() {
        const reportType = document.getElementById('reportType').value;
        const now = new Date();
        let startDate, endDate;

        switch (reportType) {
            case 'daily':
                startDate = new Date(now);
                endDate = new Date(now);
                break;
            case 'weekly':
                startDate = new Date(now);
                startDate.setDate(now.getDate() - now.getDay());
                endDate = new Date(startDate);
                endDate.setDate(startDate.getDate() + 6);
                break;
            case 'monthly':
                startDate = new Date(now.getFullYear(), now.getMonth(), 1);
                endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
                break;
            case 'yearly':
                startDate = new Date(now.getFullYear(), 0, 1);
                endDate = new Date(now.getFullYear(), 11, 31);
                break;
            default:
                setDefaultDateRange();
                return;
        }

        document.getElementById('startDate').value = startDate.toISOString().split('T')[0];
        document.getElementById('endDate').value = endDate.toISOString().split('T')[0];
    }

    /**
     * Generate report
     */
    function generateReport() {
        const transactions = Storage.getTransactions();
        const categories = Storage.getCategories();
        const settings = Storage.getSettings();
        const currency = getCurrencySymbol(settings.currency);

        // Get filter values
        const startDate = document.getElementById('startDate').value;
        const endDate = document.getElementById('endDate').value;
        const categoryFilter = document.getElementById('categoryFilter').value;

        // Filter transactions
        const filteredTransactions = transactions.filter(t => {
            const transactionDate = new Date(t.date);
            const start = new Date(startDate);
            const end = new Date(endDate);

            // Date range filter
            if (transactionDate < start || transactionDate > end) {
                return false;
            }

            // Category filter
            if (categoryFilter && t.categoryId !== categoryFilter) {
                return false;
            }

            return true;
        });

        // Calculate statistics
        const stats = calculateStatistics(filteredTransactions);
        updateStatistics(stats, currency);

        // Update report period display
        updateReportPeriod(startDate, endDate);

        // Render category breakdown
        renderCategoryBreakdown(filteredTransactions, categories, currency);

        // Render transactions table
        renderTransactionsTable(filteredTransactions, categories, currency);

        // Show/hide empty state
        const emptyState = document.getElementById('reportEmptyState');
        const tableBody = document.getElementById('reportTableBody');
        
        if (filteredTransactions.length === 0) {
            emptyState.style.display = 'block';
            tableBody.parentElement.parentElement.style.display = 'none';
        } else {
            emptyState.style.display = 'none';
            tableBody.parentElement.parentElement.style.display = 'table';
        }
    }

    /**
     * Calculate statistics
     * @param {Array} transactions - Array of transactions
     * @returns {Object} - Statistics object
     */
    function calculateStatistics(transactions) {
        let totalIncome = 0;
        let totalExpense = 0;

        transactions.forEach(t => {
            if (t.type === 'income') {
                totalIncome += parseFloat(t.amount);
            } else {
                totalExpense += parseFloat(t.amount);
            }
        });

        const netBalance = totalIncome - totalExpense;

        return {
            totalIncome,
            totalExpense,
            netBalance,
            transactionCount: transactions.length
        };
    }

    /**
     * Update statistics display
     * @param {Object} stats - Statistics object
     * @param {string} currency - Currency symbol
     */
    function updateStatistics(stats, currency) {
        document.getElementById('reportIncome').textContent = formatCurrency(stats.totalIncome, currency);
        document.getElementById('reportExpense').textContent = formatCurrency(stats.totalExpense, currency);
        document.getElementById('reportBalance').textContent = formatCurrency(stats.netBalance, currency);
        document.getElementById('reportTransactions').textContent = stats.transactionCount;
    }

    /**
     * Update report period display
     * @param {string} startDate - Start date
     * @param {string} endDate - End date
     */
    function updateReportPeriod(startDate, endDate) {
        const start = new Date(startDate);
        const end = new Date(endDate);
        const options = { month: 'long', day: 'numeric', year: 'numeric' };
        
        const periodText = `${start.toLocaleDateString('en-US', options)} - ${end.toLocaleDateString('en-US', options)}`;
        document.getElementById('reportPeriod').textContent = periodText;
    }

    /**
     * Render category breakdown
     * @param {Array} transactions - Array of transactions
     * @param {Array} categories - Array of categories
     * @param {string} currency - Currency symbol
     */
    function renderCategoryBreakdown(transactions, categories, currency) {
        const container = document.getElementById('categoryBreakdownContent');
        
        // Calculate category totals
        const categoryTotals = {};
        transactions.forEach(t => {
            const category = categories.find(c => c.id === t.categoryId);
            const categoryName = category ? category.name : 'Unknown';
            const categoryIcon = category ? category.icon : 'fa-question-circle';
            
            if (!categoryTotals[categoryName]) {
                categoryTotals[categoryName] = {
                    icon: categoryIcon,
                    amount: 0,
                    count: 0
                };
            }
            
            categoryTotals[categoryName].amount += parseFloat(t.amount);
            categoryTotals[categoryName].count++;
        });

        // Sort by amount
        const sortedCategories = Object.entries(categoryTotals)
            .sort((a, b) => b[1].amount - a[1].amount);

        if (sortedCategories.length === 0) {
            container.innerHTML = '<p style="color: var(--color-text-secondary);">No category data available</p>';
            return;
        }

        container.innerHTML = `
            <div class="grid-2" style="gap: var(--spacing-md);">
                ${sortedCategories.map(([name, data]) => `
                    <div style="background: var(--color-hover); padding: var(--spacing-md); border-radius: var(--border-radius-md);">
                        <div class="flex-between" style="margin-bottom: var(--spacing-xs);">
                            <div class="flex-row" style="gap: var(--spacing-sm);">
                                <i class="fas ${data.icon}" style="color: var(--color-primary);"></i>
                                <span style="font-weight: var(--font-weight-medium);">${name}</span>
                            </div>
                            <span style="font-weight: var(--font-weight-semibold);">${currency}${data.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </div>
                        <div class="flex-between">
                            <span style="font-size: var(--font-size-sm); color: var(--color-text-secondary);">${data.count} transaction${data.count !== 1 ? 's' : ''}</span>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    /**
     * Render transactions table
     * @param {Array} transactions - Array of transactions
     * @param {Array} categories - Array of categories
     * @param {string} currency - Currency symbol
     */
    function renderTransactionsTable(transactions, categories, currency) {
        const tbody = document.getElementById('reportTableBody');

        if (transactions.length === 0) {
            tbody.innerHTML = '';
            return;
        }

        // Sort by date (newest first)
        const sortedTransactions = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date));

        tbody.innerHTML = sortedTransactions.map(t => {
            const category = categories.find(c => c.id === t.categoryId) || { name: 'Unknown', icon: 'fa-question-circle' };
            const isIncome = t.type === 'income';

            return `
                <tr>
                    <td>${formatDate(t.date)}</td>
                    <td>
                        <div class="flex-row" style="gap: var(--spacing-sm);">
                            <i class="fas ${category.icon}" style="color: var(--color-primary);"></i>
                            ${category.name}
                        </div>
                    </td>
                    <td>${t.note || '-'}</td>
                    <td>
                        <span class="badge badge-${isIncome ? 'success' : 'danger'}">
                            ${isIncome ? 'Income' : 'Expense'}
                        </span>
                    </td>
                    <td>
                        <span class="${isIncome ? 'text-success' : 'text-danger'}" style="font-weight: 600;">
                            ${isIncome ? '+' : '-'}${currency}${parseFloat(t.amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                    </td>
                </tr>
            `;
        }).join('');
    }

    /**
     * Export report to CSV
     */
    function exportReport() {
        const transactions = Storage.getTransactions();
        const categories = Storage.getCategories();
        const settings = Storage.getSettings();
        const currency = getCurrencySymbol(settings.currency);

        // Get filter values
        const startDate = document.getElementById('startDate').value;
        const endDate = document.getElementById('endDate').value;
        const categoryFilter = document.getElementById('categoryFilter').value;

        // Filter transactions
        const filteredTransactions = transactions.filter(t => {
            const transactionDate = new Date(t.date);
            const start = new Date(startDate);
            const end = new Date(endDate);

            if (transactionDate < start || transactionDate > end) {
                return false;
            }

            if (categoryFilter && t.categoryId !== categoryFilter) {
                return false;
            }

            return true;
        });

        if (filteredTransactions.length === 0) {
            showToast('No data to export', 'warning');
            return;
        }

        // Create CSV content
        const headers = ['Date', 'Category', 'Description', 'Type', 'Amount'];
        const rows = filteredTransactions.map(t => {
            const category = categories.find(c => c.id === t.categoryId);
            return [
                t.date,
                category ? category.name : 'Unknown',
                t.note || '',
                t.type,
                t.amount
            ].join(',');
        });

        const csvContent = [headers.join(','), ...rows].join('\n');

        // Create download link
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `finance_report_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        showToast('Report exported successfully', 'success');
    }

    /**
     * Reset filters
     */
    function resetFilters() {
        document.getElementById('reportType').value = 'monthly';
        document.getElementById('categoryFilter').value = '';
        setDefaultDateRange();
        generateReport();
        showToast('Filters reset successfully', 'info');
    }

    /**
     * Format currency
     * @param {number} amount - Amount to format
     * @param {string} symbol - Currency symbol
     * @returns {string} - Formatted currency string
     */
    function formatCurrency(amount, symbol = '₹') {
        return symbol + parseFloat(amount).toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    /**
     * Get currency symbol
     * @param {string} currency - Currency code
     * @returns {string} - Currency symbol
     */
    function getCurrencySymbol(currency) {
        const symbols = {
            'INR': '₹',
            'USD': '$',
            'EUR': '€',
            'GBP': '£'
        };
        return symbols[currency] || '₹';
    }

    /**
     * Format date
     * @param {string} dateString - Date string
     * @returns {string} - Formatted date string
     */
    function formatDate(dateString) {
        const date = new Date(dateString);
        const options = { month: 'short', day: 'numeric', year: 'numeric' };
        return date.toLocaleDateString('en-US', options);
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
     * Export reports functions
     */
    window.Reports = {
        initReportsPage,
        generateReport,
        exportReport,
        resetFilters
    };

})();
