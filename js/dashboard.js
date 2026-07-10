/**
 * Dashboard Module
 * Handles dashboard functionality, data loading, and chart rendering
 */

(function() {
    'use strict';

    /**
     * Chart instances
     */
    let incomeExpenseChart = null;
    let categoryChart = null;

    /**
     * Initialize dashboard
     */
    function initDashboard() {
        // Check authentication
        if (!Auth.isAuthenticated()) {
            window.location.href = 'login.html';
            return;
        }

        // Initialize storage
        Storage.initializeStorage();

        // Load user information
        loadUserInfo();

        // Load dashboard data
        loadDashboardData();

        // Setup event listeners
        setupEventListeners();

        // Initialize charts
        initializeCharts();
    }

    /**
     * Load user information
     */
    function loadUserInfo() {
        const currentUser = Auth.getCurrentUser();
        if (currentUser) {
            const userName = `${currentUser.firstName} ${currentUser.lastName}`;
            document.getElementById('userName').textContent = userName;
            document.getElementById('welcomeUserName').textContent = currentUser.firstName;
        }
    }

    /**
     * Load dashboard data
     */
    function loadDashboardData() {
        const transactions = Storage.getTransactions();
        const currentMonth = new Date().getMonth();
        const currentYear = new Date().getFullYear();

        // Filter transactions for current month
        const monthlyTransactions = transactions.filter(t => {
            const transactionDate = new Date(t.date);
            return transactionDate.getMonth() === currentMonth && 
                   transactionDate.getFullYear() === currentYear;
        });

        // Calculate stats
        const stats = calculateStats(monthlyTransactions);
        updateStatsCards(stats);

        // Load recent transactions
        loadRecentTransactions(transactions);

        // Update charts
        updateCharts(monthlyTransactions);
    }

    /**
     * Calculate statistics
     * @param {Array} transactions - Array of transactions
     * @returns {Object} - Statistics object
     */
    function calculateStats(transactions) {
        let totalIncome = 0;
        let totalExpense = 0;

        transactions.forEach(t => {
            if (t.type === 'income') {
                totalIncome += parseFloat(t.amount);
            } else {
                totalExpense += parseFloat(t.amount);
            }
        });

        const totalBalance = totalIncome - totalExpense;
        const totalSavings = totalBalance > 0 ? totalBalance : 0;

        return {
            totalBalance,
            totalIncome,
            totalExpense,
            totalSavings
        };
    }

    /**
     * Update stats cards
     * @param {Object} stats - Statistics object
     */
    function updateStatsCards(stats) {
        const settings = Storage.getSettings();
        const currency = getCurrencySymbol(settings.currency);

        document.getElementById('totalBalance').textContent = formatCurrency(stats.totalBalance, currency);
        document.getElementById('totalIncome').textContent = formatCurrency(stats.totalIncome, currency);
        document.getElementById('totalExpense').textContent = formatCurrency(stats.totalExpense, currency);
        document.getElementById('totalSavings').textContent = formatCurrency(stats.totalSavings, currency);
    }

    /**
     * Load recent transactions
     * @param {Array} transactions - Array of transactions
     */
    function loadRecentTransactions(transactions) {
        const container = document.getElementById('recentTransactions');
        
        if (transactions.length === 0) {
            container.innerHTML = `
                <div class="table-empty">
                    <div class="table-empty-icon">
                        <i class="fas fa-receipt"></i>
                    </div>
                    <div class="table-empty-text">No transactions yet</div>
                    <div class="table-empty-subtext">Start by adding your first transaction</div>
                </div>
            `;
            return;
        }

        // Get last 5 transactions
        const recentTransactions = transactions
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, 5);

        const categories = Storage.getCategories();
        const settings = Storage.getSettings();
        const currency = getCurrencySymbol(settings.currency);

        container.innerHTML = recentTransactions.map(t => {
            const category = categories.find(c => c.id === t.categoryId) || { name: 'Unknown', icon: 'fa-question-circle' };
            const isIncome = t.type === 'income';
            
            return `
                <div class="transaction-item">
                    <div class="transaction-icon ${isIncome ? 'income' : 'expense'}">
                        <i class="fas ${category.icon}"></i>
                    </div>
                    <div class="transaction-details">
                        <div class="transaction-title">${t.note || category.name}</div>
                        <div class="transaction-meta">${category.name} • ${formatDate(t.date)}</div>
                    </div>
                    <div class="transaction-amount ${isIncome ? 'income' : 'expense'}">
                        ${isIncome ? '+' : '-'}${formatCurrency(t.amount, currency)}
                    </div>
                </div>
            `;
        }).join('');
    }

    /**
     * Initialize charts
     */
    function initializeCharts() {
        // Income vs Expense Chart
        const incomeExpenseCtx = document.getElementById('incomeExpenseChart');
        if (incomeExpenseCtx) {
            incomeExpenseChart = new Chart(incomeExpenseCtx, {
                type: 'line',
                data: {
                    labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
                    datasets: [
                        {
                            label: 'Income',
                            data: [0, 0, 0, 0],
                            borderColor: '#22C55E',
                            backgroundColor: 'rgba(34, 197, 94, 0.1)',
                            fill: true,
                            tension: 0.4
                        },
                        {
                            label: 'Expenses',
                            data: [0, 0, 0, 0],
                            borderColor: '#EF4444',
                            backgroundColor: 'rgba(239, 68, 68, 0.1)',
                            fill: true,
                            tension: 0.4
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom'
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                callback: function(value) {
                                    return '₹' + value.toLocaleString();
                                }
                            }
                        }
                    }
                }
            });
        }

        // Category Chart
        const categoryCtx = document.getElementById('categoryChart');
        if (categoryCtx) {
            categoryChart = new Chart(categoryCtx, {
                type: 'doughnut',
                data: {
                    labels: [],
                    datasets: [{
                        data: [],
                        backgroundColor: [
                            '#2563EB',
                            '#22C55E',
                            '#EF4444',
                            '#F59E0B',
                            '#8B5CF6',
                            '#EC4899',
                            '#06B6D4',
                            '#84CC16'
                        ]
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom'
                        }
                    }
                }
            });
        }
    }

    /**
     * Update charts with data
     * @param {Array} transactions - Array of transactions
     */
    function updateCharts(transactions) {
        if (!incomeExpenseChart || !categoryChart) return;

        // Update income vs expense chart
        const weeklyData = calculateWeeklyData(transactions);
        incomeExpenseChart.data.datasets[0].data = weeklyData.income;
        incomeExpenseChart.data.datasets[1].data = weeklyData.expenses;
        incomeExpenseChart.update();

        // Update category chart
        const categoryData = calculateCategoryData(transactions);
        categoryChart.data.labels = categoryData.labels;
        categoryChart.data.datasets[0].data = categoryData.values;
        categoryChart.update();
    }

    /**
     * Calculate weekly data for chart
     * @param {Array} transactions - Array of transactions
     * @returns {Object} - Weekly data object
     */
    function calculateWeeklyData(transactions) {
        const weeks = [[], [], [], []];
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        transactions.forEach(t => {
            const date = new Date(t.date);
            if (date.getMonth() === currentMonth && date.getFullYear() === currentYear) {
                const weekNumber = Math.floor(date.getDate() / 7);
                if (weekNumber < 4) {
                    weeks[weekNumber].push(t);
                }
            }
        });

        const income = weeks.map(week => {
            return week
                .filter(t => t.type === 'income')
                .reduce((sum, t) => sum + parseFloat(t.amount), 0);
        });

        const expenses = weeks.map(week => {
            return week
                .filter(t => t.type === 'expense')
                .reduce((sum, t) => sum + parseFloat(t.amount), 0);
        });

        return { income, expenses };
    }

    /**
     * Calculate category data for chart
     * @param {Array} transactions - Array of transactions
     * @returns {Object} - Category data object
     */
    function calculateCategoryData(transactions) {
        const categoryTotals = {};
        const categories = Storage.getCategories();

        transactions.filter(t => t.type === 'expense').forEach(t => {
            const category = categories.find(c => c.id === t.categoryId);
            const categoryName = category ? category.name : 'Unknown';
            categoryTotals[categoryName] = (categoryTotals[categoryName] || 0) + parseFloat(t.amount);
        });

        const labels = Object.keys(categoryTotals);
        const values = Object.values(categoryTotals);

        return { labels, values };
    }

    /**
     * Setup event listeners
     */
    function setupEventListeners() {
        // User menu toggle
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
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', (e) => {
                e.preventDefault();
                Auth.logoutUser();
            });
        }

        // Chart period buttons
        const periodButtons = document.querySelectorAll('[data-period]');
        periodButtons.forEach(btn => {
            btn.addEventListener('click', function() {
                periodButtons.forEach(b => {
                    b.classList.remove('btn-primary');
                    b.classList.add('btn-secondary');
                });
                this.classList.remove('btn-secondary');
                this.classList.add('btn-primary');
                
                // Reload data for selected period
                loadDashboardData();
            });
        });

        // Mobile menu toggle
        const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
        const navbarNav = document.querySelector('.navbar-nav');
        
        if (mobileMenuBtn && navbarNav) {
            mobileMenuBtn.addEventListener('click', () => {
                navbarNav.classList.toggle('active');
            });
        }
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
     * Export dashboard functions
     */
    window.Dashboard = {
        initDashboard,
        loadDashboardData,
        updateStatsCards,
        loadRecentTransactions,
        initializeCharts,
        updateCharts,
        showToast
    };

})();
