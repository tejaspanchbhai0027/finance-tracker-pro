/**
 * Charts Module
 * Handles Chart.js integration and chart management
 */

(function() {
    'use strict';

    /**
     * Chart instances
     */
    let incomeExpenseChart = null;
    let categoryChart = null;
    let trendChart = null;
    let incomeSourcesChart = null;
    let budgetChart = null;

    /**
     * Initialize charts page
     */
    function initChartsPage() {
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
     * Setup event listeners
     */
    function setupEventListeners() {
        // Update charts button
        document.getElementById('updateChartsBtn').addEventListener('click', updateAllCharts);

        // Export charts button
        document.getElementById('exportChartsBtn').addEventListener('click', exportAllCharts);

        // Chart controls
        document.getElementById('chartPeriod').addEventListener('change', updateAllCharts);
        document.getElementById('chartType').addEventListener('change', updateChartType);
        document.getElementById('dataType').addEventListener('change', updateAllCharts);
        document.getElementById('categoryFilter').addEventListener('change', updateAllCharts);

        // Download chart buttons
        document.getElementById('downloadChart1').addEventListener('click', () => downloadChart(incomeExpenseChart, 'income-expense'));
        document.getElementById('downloadChart2').addEventListener('click', () => downloadChart(categoryChart, 'category'));
        document.getElementById('downloadChart3').addEventListener('click', () => downloadChart(trendChart, 'trend'));
        document.getElementById('downloadChart4').addEventListener('click', () => downloadChart(incomeSourcesChart, 'income-sources'));
        document.getElementById('downloadChart5').addEventListener('click', () => downloadChart(budgetChart, 'budget'));

        // Toggle legend buttons
        document.getElementById('toggleLegend1').addEventListener('click', () => toggleLegend(incomeExpenseChart));
        document.getElementById('toggleLegend2').addEventListener('click', () => toggleLegend(categoryChart));
        document.getElementById('toggleLegend3').addEventListener('click', () => toggleLegend(trendChart));
        document.getElementById('toggleLegend4').addEventListener('click', () => toggleLegend(incomeSourcesChart));
        document.getElementById('toggleLegend5').addEventListener('click', () => toggleLegend(budgetChart));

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
     * Initialize charts
     */
    function initializeCharts() {
        // Income vs Expense Chart
        const incomeExpenseCtx = document.getElementById('incomeExpenseChart');
        if (incomeExpenseCtx) {
            incomeExpenseChart = new Chart(incomeExpenseCtx, {
                type: 'line',
                data: {
                    labels: [],
                    datasets: [
                        {
                            label: 'Income',
                            data: [],
                            borderColor: '#22C55E',
                            backgroundColor: 'rgba(34, 197, 94, 0.1)',
                            fill: true,
                            tension: 0.4
                        },
                        {
                            label: 'Expenses',
                            data: [],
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

        // Trend Chart
        const trendCtx = document.getElementById('trendChart');
        if (trendCtx) {
            trendChart = new Chart(trendCtx, {
                type: 'bar',
                data: {
                    labels: [],
                    datasets: [{
                        label: 'Daily Spending',
                        data: [],
                        backgroundColor: '#2563EB'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            display: false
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

        // Income Sources Chart
        const incomeSourcesCtx = document.getElementById('incomeSourcesChart');
        if (incomeSourcesCtx) {
            incomeSourcesChart = new Chart(incomeSourcesCtx, {
                type: 'pie',
                data: {
                    labels: [],
                    datasets: [{
                        data: [],
                        backgroundColor: [
                            '#22C55E',
                            '#2563EB',
                            '#8B5CF6',
                            '#06B6D4',
                            '#F59E0B'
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

        // Budget vs Actual Chart
        const budgetCtx = document.getElementById('budgetChart');
        if (budgetCtx) {
            budgetChart = new Chart(budgetCtx, {
                type: 'bar',
                data: {
                    labels: [],
                    datasets: [
                        {
                            label: 'Budget',
                            data: [],
                            backgroundColor: '#2563EB'
                        },
                        {
                            label: 'Actual',
                            data: [],
                            backgroundColor: '#22C55E'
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

        // Load initial data
        updateAllCharts();
    }

    /**
     * Update all charts
     */
    function updateAllCharts() {
        const transactions = Storage.getTransactions();
        const categories = Storage.getCategories();
        const budgets = Storage.getBudgets();
        const settings = Storage.getSettings();
        const currency = getCurrencySymbol(settings.currency);

        // Get filter values
        const period = document.getElementById('chartPeriod').value;
        const dataType = document.getElementById('dataType').value;
        const categoryFilter = document.getElementById('categoryFilter').value;

        // Filter transactions by period
        const filteredTransactions = filterTransactionsByPeriod(transactions, period);

        // Update income vs expense chart
        updateIncomeExpenseChart(filteredTransactions, period, currency);

        // Update category chart
        updateCategoryChart(filteredTransactions, categories, currency);

        // Update trend chart
        updateTrendChart(filteredTransactions, period, currency);

        // Update income sources chart
        updateIncomeSourcesChart(filteredTransactions, categories, currency);

        // Update budget chart
        updateBudgetChart(filteredTransactions, budgets, categories, period, currency);
    }

    /**
     * Filter transactions by period
     * @param {Array} transactions - Array of transactions
     * @param {string} period - Time period
     * @returns {Array} - Filtered transactions
     */
    function filterTransactionsByPeriod(transactions, period) {
        const now = new Date();
        let startDate;

        switch (period) {
            case 'week':
                startDate = new Date(now);
                startDate.setDate(now.getDate() - now.getDay());
                break;
            case 'month':
                startDate = new Date(now.getFullYear(), now.getMonth(), 1);
                break;
            case 'quarter':
                const quarter = Math.floor(now.getMonth() / 3);
                startDate = new Date(now.getFullYear(), quarter * 3, 1);
                break;
            case 'year':
                startDate = new Date(now.getFullYear(), 0, 1);
                break;
            default:
                startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        }

        return transactions.filter(t => new Date(t.date) >= startDate);
    }

    /**
     * Update income vs expense chart
     * @param {Array} transactions - Array of transactions
     * @param {string} period - Time period
     * @param {string} currency - Currency symbol
     */
    function updateIncomeExpenseChart(transactions, period, currency) {
        if (!incomeExpenseChart) return;

        const chartType = document.getElementById('chartType').value;
        const labels = getPeriodLabels(period);
        const incomeData = new Array(labels.length).fill(0);
        const expenseData = new Array(labels.length).fill(0);

        transactions.forEach(t => {
            const date = new Date(t.date);
            const index = getPeriodIndex(date, period);
            
            if (index >= 0 && index < labels.length) {
                if (t.type === 'income') {
                    incomeData[index] += parseFloat(t.amount);
                } else {
                    expenseData[index] += parseFloat(t.amount);
                }
            }
        });

        // Update chart type
        incomeExpenseChart.config.type = chartType === 'area' ? 'line' : chartType;
        
        if (chartType === 'area') {
            incomeExpenseChart.data.datasets[0].fill = true;
            incomeExpenseChart.data.datasets[1].fill = true;
        } else {
            incomeExpenseChart.data.datasets[0].fill = false;
            incomeExpenseChart.data.datasets[1].fill = false;
        }

        incomeExpenseChart.data.labels = labels;
        incomeExpenseChart.data.datasets[0].data = incomeData;
        incomeExpenseChart.data.datasets[1].data = expenseData;
        incomeExpenseChart.update();
    }

    /**
     * Update category chart
     * @param {Array} transactions - Array of transactions
     * @param {Array} categories - Array of categories
     * @param {string} currency - Currency symbol
     */
    function updateCategoryChart(transactions, categories, currency) {
        if (!categoryChart) return;

        const categoryTotals = {};
        transactions.filter(t => t.type === 'expense').forEach(t => {
            const category = categories.find(c => c.id === t.categoryId);
            const categoryName = category ? category.name : 'Unknown';
            categoryTotals[categoryName] = (categoryTotals[categoryName] || 0) + parseFloat(t.amount);
        });

        categoryChart.data.labels = Object.keys(categoryTotals);
        categoryChart.data.datasets[0].data = Object.values(categoryTotals);
        categoryChart.update();
    }

    /**
     * Update trend chart
     * @param {Array} transactions - Array of transactions
     * @param {string} period - Time period
     * @param {string} currency - Currency symbol
     */
    function updateTrendChart(transactions, period, currency) {
        if (!trendChart) return;

        const labels = getPeriodLabels(period);
        const trendData = new Array(labels.length).fill(0);

        transactions.filter(t => t.type === 'expense').forEach(t => {
            const date = new Date(t.date);
            const index = getPeriodIndex(date, period);
            
            if (index >= 0 && index < labels.length) {
                trendData[index] += parseFloat(t.amount);
            }
        });

        trendChart.data.labels = labels;
        trendChart.data.datasets[0].data = trendData;
        trendChart.update();
    }

    /**
     * Update income sources chart
     * @param {Array} transactions - Array of transactions
     * @param {Array} categories - Array of categories
     * @param {string} currency - Currency symbol
     */
    function updateIncomeSourcesChart(transactions, categories, currency) {
        if (!incomeSourcesChart) return;

        const categoryTotals = {};
        transactions.filter(t => t.type === 'income').forEach(t => {
            const category = categories.find(c => c.id === t.categoryId);
            const categoryName = category ? category.name : 'Unknown';
            categoryTotals[categoryName] = (categoryTotals[categoryName] || 0) + parseFloat(t.amount);
        });

        incomeSourcesChart.data.labels = Object.keys(categoryTotals);
        incomeSourcesChart.data.datasets[0].data = Object.values(categoryTotals);
        incomeSourcesChart.update();
    }

    /**
     * Update budget chart
     * @param {Array} transactions - Array of transactions
     * @param {Array} budgets - Array of budgets
     * @param {Array} categories - Array of categories
     * @param {string} period - Time period
     * @param {string} currency - Currency symbol
     */
    function updateBudgetChart(transactions, budgets, categories, period, currency) {
        if (!budgetChart) return;

        const currentMonth = new Date().toISOString().slice(0, 7);
        const monthlyBudgets = budgets.filter(b => b.month === currentMonth);
        
        const labels = [];
        const budgetData = [];
        const actualData = [];

        monthlyBudgets.forEach(budget => {
            const category = categories.find(c => c.id === budget.categoryId);
            const categoryName = category ? category.name : 'Unknown';
            
            labels.push(categoryName);
            budgetData.push(parseFloat(budget.amount));
            
            const spent = transactions
                .filter(t => t.categoryId === budget.categoryId && t.type === 'expense')
                .reduce((sum, t) => sum + parseFloat(t.amount), 0);
            actualData.push(spent);
        });

        budgetChart.data.labels = labels;
        budgetChart.data.datasets[0].data = budgetData;
        budgetChart.data.datasets[1].data = actualData;
        budgetChart.update();
    }

    /**
     * Get period labels
     * @param {string} period - Time period
     * @returns {Array} - Array of labels
     */
    function getPeriodLabels(period) {
        const now = new Date();
        const labels = [];

        switch (period) {
            case 'week':
                for (let i = 0; i < 7; i++) {
                    const date = new Date(now);
                    date.setDate(now.getDate() - now.getDay() + i);
                    labels.push(date.toLocaleDateString('en-US', { weekday: 'short' }));
                }
                break;
            case 'month':
                const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
                for (let i = 1; i <= daysInMonth; i++) {
                    labels.push(i.toString());
                }
                break;
            case 'quarter':
                for (let i = 0; i < 3; i++) {
                    labels.push(`Month ${i + 1}`);
                }
                break;
            case 'year':
                for (let i = 0; i < 12; i++) {
                    labels.push(new Date(now.getFullYear(), i, 1).toLocaleDateString('en-US', { month: 'short' }));
                }
                break;
            default:
                for (let i = 1; i <= 30; i++) {
                    labels.push(i.toString());
                }
        }

        return labels;
    }

    /**
     * Get period index for a date
     * @param {Date} date - Date object
     * @param {string} period - Time period
     * @returns {number} - Index
     */
    function getPeriodIndex(date, period) {
        const now = new Date();

        switch (period) {
            case 'week':
                const weekStart = new Date(now);
                weekStart.setDate(now.getDate() - now.getDay());
                return Math.floor((date - weekStart) / (1000 * 60 * 60 * 24));
            case 'month':
                return date.getDate() - 1;
            case 'quarter':
                const quarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
                return Math.floor((date.getMonth() - quarterStart.getMonth()) / 1);
            case 'year':
                return date.getMonth();
            default:
                return date.getDate() - 1;
        }
    }

    /**
     * Update chart type
     */
    function updateChartType() {
        updateAllCharts();
    }

    /**
     * Toggle chart legend
     * @param {Object} chart - Chart instance
     */
    function toggleLegend(chart) {
        if (chart) {
            chart.options.plugins.legend.display = !chart.options.plugins.legend.display;
            chart.update();
        }
    }

    /**
     * Download chart as image
     * @param {Object} chart - Chart instance
     * @param {string} name - Chart name
     */
    function downloadChart(chart, name) {
        if (!chart) return;

        const link = document.createElement('a');
        link.download = `chart_${name}_${new Date().toISOString().split('T')[0]}.png`;
        link.href = chart.toBase64Image();
        link.click();
        
        showToast('Chart downloaded successfully', 'success');
    }

    /**
     * Export all charts
     */
    function exportAllCharts() {
        downloadChart(incomeExpenseChart, 'income-expense');
        downloadChart(categoryChart, 'category');
        downloadChart(trendChart, 'trend');
        downloadChart(incomeSourcesChart, 'income-sources');
        downloadChart(budgetChart, 'budget');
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
     * Export charts functions
     */
    window.Charts = {
        initChartsPage,
        updateAllCharts,
        updateIncomeExpenseChart,
        updateCategoryChart,
        updateTrendChart,
        downloadChart,
        exportAllCharts
    };

})();
