/**
 * Statistics Module
 * Handles advanced statistical calculations and financial analysis
 */

(function() {
    'use strict';

    /**
     * Initialize statistics page
     */
    function initStatisticsPage() {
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

        // Calculate and display statistics
        calculateStatistics();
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
        const statsCategory = document.getElementById('statsCategory');

        // Clear existing options
        statsCategory.innerHTML = '<option value="">All Categories</option>';

        // Add categories
        categories.forEach(category => {
            statsCategory.innerHTML += `<option value="${category.id}">${category.name}</option>`;
        });
    }

    /**
     * Setup event listeners
     */
    function setupEventListeners() {
        // Update statistics button
        document.getElementById('updateStatsBtn').addEventListener('click', calculateStatistics);

        // Export statistics button
        document.getElementById('exportStatsBtn').addEventListener('click', exportStatistics);

        // Filter changes
        document.getElementById('statsPeriod').addEventListener('change', calculateStatistics);
        document.getElementById('statsCategory').addEventListener('change', calculateStatistics);
        document.getElementById('statsType').addEventListener('change', calculateStatistics);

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
     * Calculate and display statistics
     */
    function calculateStatistics() {
        const transactions = Storage.getTransactions();
        const categories = Storage.getCategories();
        const settings = Storage.getSettings();
        const currency = getCurrencySymbol(settings.currency);

        // Get filter values
        const period = document.getElementById('statsPeriod').value;
        const categoryFilter = document.getElementById('statsCategory').value;
        const typeFilter = document.getElementById('statsType').value;

        // Filter transactions
        const filteredTransactions = filterTransactions(transactions, period, categoryFilter, typeFilter);

        // Calculate overview statistics
        const overviewStats = calculateOverviewStats(filteredTransactions, period);
        updateOverviewStats(overviewStats, currency);

        // Calculate spending patterns
        const spendingPatterns = calculateSpendingPatterns(filteredTransactions, categories);
        updateSpendingPatterns(spendingPatterns, currency);

        // Calculate category statistics
        const categoryStats = calculateCategoryStatistics(filteredTransactions, categories);
        updateCategoryStats(categoryStats, currency);

        // Calculate trend analysis
        const trendAnalysis = calculateTrendAnalysis(filteredTransactions);
        updateTrendAnalysis(trendAnalysis, currency);

        // Generate financial insights
        const insights = generateInsights(filteredTransactions, categories, overviewStats);
        updateFinancialInsights(insights);
    }

    /**
     * Filter transactions based on criteria
     * @param {Array} transactions - Array of transactions
     * @param {string} period - Time period
     * @param {string} categoryFilter - Category filter
     * @param {string} typeFilter - Type filter
     * @returns {Array} - Filtered transactions
     */
    function filterTransactions(transactions, period, categoryFilter, typeFilter) {
        let filtered = [...transactions];

        // Filter by period
        if (period !== 'all') {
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
            }

            if (startDate) {
                filtered = filtered.filter(t => new Date(t.date) >= startDate);
            }
        }

        // Filter by category
        if (categoryFilter) {
            filtered = filtered.filter(t => t.categoryId === categoryFilter);
        }

        // Filter by type
        if (typeFilter) {
            filtered = filtered.filter(t => t.type === typeFilter);
        }

        return filtered;
    }

    /**
     * Calculate overview statistics
     * @param {Array} transactions - Array of transactions
     * @param {string} period - Time period
     * @returns {Object} - Overview statistics
     */
    function calculateOverviewStats(transactions, period) {
        const expenses = transactions.filter(t => t.type === 'expense').map(t => parseFloat(t.amount));
        
        if (expenses.length === 0) {
            return {
                avgDailySpending: 0,
                medianSpending: 0,
                stdDeviation: 0,
                highestTransaction: 0
            };
        }

        const avgDailySpending = calculateAverage(expenses);
        const medianSpending = calculateMedian(expenses);
        const stdDeviation = calculateStandardDeviation(expenses);
        const highestTransaction = Math.max(...expenses);

        return {
            avgDailySpending,
            medianSpending,
            stdDeviation,
            highestTransaction
        };
    }

    /**
     * Calculate average
     * @param {Array} values - Array of values
     * @returns {number} - Average
     */
    function calculateAverage(values) {
        if (values.length === 0) return 0;
        return values.reduce((sum, val) => sum + val, 0) / values.length;
    }

    /**
     * Calculate median
     * @param {Array} values - Array of values
     * @returns {number} - Median
     */
    function calculateMedian(values) {
        if (values.length === 0) return 0;
        const sorted = [...values].sort((a, b) => a - b);
        const mid = Math.floor(sorted.length / 2);
        return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    }

    /**
     * Calculate standard deviation
     * @param {Array} values - Array of values
     * @returns {number} - Standard deviation
     */
    function calculateStandardDeviation(values) {
        if (values.length === 0) return 0;
        const avg = calculateAverage(values);
        const squareDiffs = values.map(value => Math.pow(value - avg, 2));
        const avgSquareDiff = calculateAverage(squareDiffs);
        return Math.sqrt(avgSquareDiff);
    }

    /**
     * Update overview statistics display
     * @param {Object} stats - Statistics object
     * @param {string} currency - Currency symbol
     */
    function updateOverviewStats(stats, currency) {
        document.getElementById('avgDailySpending').textContent = formatCurrency(stats.avgDailySpending, currency);
        document.getElementById('medianSpending').textContent = formatCurrency(stats.medianSpending, currency);
        document.getElementById('stdDeviation').textContent = formatCurrency(stats.stdDeviation, currency);
        document.getElementById('highestTransaction').textContent = formatCurrency(stats.highestTransaction, currency);
    }

    /**
     * Calculate spending patterns
     * @param {Array} transactions - Array of transactions
     * @param {Array} categories - Array of categories
     * @returns {Object} - Spending patterns
     */
    function calculateSpendingPatterns(transactions, categories) {
        const expenses = transactions.filter(t => t.type === 'expense');
        
        // Day of week spending
        const dayOfWeekSpending = [0, 0, 0, 0, 0, 0, 0];
        const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        
        expenses.forEach(t => {
            const day = new Date(t.date).getDay();
            dayOfWeekSpending[day] += parseFloat(t.amount);
        });

        // Find highest and lowest spending days
        const maxDayIndex = dayOfWeekSpending.indexOf(Math.max(...dayOfWeekSpending));
        const minDayIndex = dayOfWeekSpending.indexOf(Math.min(...dayOfWeekSpending.filter(v => v > 0)));

        return {
            dayOfWeekSpending,
            highestSpendingDay: dayNames[maxDayIndex],
            lowestSpendingDay: dayNames[minDayIndex],
            totalTransactions: expenses.length
        };
    }

    /**
     * Update spending patterns display
     * @param {Object} patterns - Spending patterns object
     * @param {string} currency - Currency symbol
     */
    function updateSpendingPatterns(patterns, currency) {
        const container = document.getElementById('spendingPatterns');
        
        container.innerHTML = `
            <div style="margin-bottom: var(--spacing-md);">
                <div class="flex-between" style="margin-bottom: var(--spacing-xs);">
                    <span style="color: var(--color-text-secondary);">Total Transactions</span>
                    <span style="font-weight: var(--font-weight-semibold);">${patterns.totalTransactions}</span>
                </div>
                <div class="flex-between" style="margin-bottom: var(--spacing-xs);">
                    <span style="color: var(--color-text-secondary);">Highest Spending Day</span>
                    <span style="font-weight: var(--font-weight-semibold);">${patterns.highestSpendingDay}</span>
                </div>
                <div class="flex-between">
                    <span style="color: var(--color-text-secondary);">Lowest Spending Day</span>
                    <span style="font-weight: var(--font-weight-semibold);">${patterns.lowestSpendingDay}</span>
                </div>
            </div>
            <div>
                <h4 style="margin-bottom: var(--spacing-sm); font-size: var(--font-size-sm);">Spending by Day of Week</h4>
                <div style="display: flex; gap: var(--spacing-xs); flex-wrap: wrap;">
                    ${patterns.dayOfWeekSpending.map((amount, index) => `
                        <div style="flex: 1; min-width: 60px; text-align: center; padding: var(--spacing-sm); background: var(--color-hover); border-radius: var(--border-radius-sm);">
                            <div style="font-size: var(--font-size-xs); color: var(--color-text-secondary); margin-bottom: var(--spacing-xs);">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][index]}</div>
                            <div style="font-weight: var(--font-weight-semibold); font-size: var(--font-size-sm);">${amount > 0 ? currency + amount.toLocaleString('en-IN', { maximumFractionDigits: 0 }) : '-'}</div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    /**
     * Calculate category statistics
     * @param {Array} transactions - Array of transactions
     * @param {Array} categories - Array of categories
     * @returns {Array} - Category statistics
     */
    function calculateCategoryStatistics(transactions, categories) {
        const categoryStats = {};
        
        transactions.filter(t => t.type === 'expense').forEach(t => {
            const category = categories.find(c => c.id === t.categoryId);
            const categoryName = category ? category.name : 'Unknown';
            
            if (!categoryStats[categoryName]) {
                categoryStats[categoryName] = {
                    count: 0,
                    total: 0,
                    amounts: []
                };
            }
            
            categoryStats[categoryName].count++;
            categoryStats[categoryName].total += parseFloat(t.amount);
            categoryStats[categoryName].amounts.push(parseFloat(t.amount));
        });

        // Calculate statistics for each category
        return Object.entries(categoryStats).map(([name, data]) => ({
            name,
            count: data.count,
            total: data.total,
            average: data.total / data.count,
            median: calculateMedian(data.amounts)
        })).sort((a, b) => b.total - a.total);
    }

    /**
     * Update category statistics display
     * @param {Array} stats - Category statistics array
     * @param {string} currency - Currency symbol
     */
    function updateCategoryStats(stats, currency) {
        const container = document.getElementById('categoryStats');
        
        if (stats.length === 0) {
            container.innerHTML = '<p style="color: var(--color-text-secondary);">No category data available</p>';
            return;
        }

        container.innerHTML = `
            <div style="max-height: 300px; overflow-y: auto;">
                ${stats.slice(0, 10).map(stat => `
                    <div style="padding: var(--spacing-sm); border-bottom: 1px solid var(--color-border);">
                        <div class="flex-between" style="margin-bottom: var(--spacing-xs);">
                            <span style="font-weight: var(--font-weight-medium);">${stat.name}</span>
                            <span style="font-weight: var(--font-weight-semibold);">${currency}${stat.total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </div>
                        <div class="flex-between" style="font-size: var(--font-size-sm); color: var(--color-text-secondary);">
                            <span>${stat.count} transactions</span>
                            <span>Avg: ${currency}${stat.average.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    /**
     * Calculate trend analysis
     * @param {Array} transactions - Array of transactions
     * @returns {Object} - Trend analysis
     */
    function calculateTrendAnalysis(transactions) {
        const expenses = transactions.filter(t => t.type === 'expense').sort((a, b) => new Date(a.date) - new Date(b.date));
        
        if (expenses.length < 2) {
            return {
                trend: 'insufficient_data',
                change: 0,
                changePercent: 0
            };
        }

        // Calculate trend by comparing first half vs second half
        const midPoint = Math.floor(expenses.length / 2);
        const firstHalf = expenses.slice(0, midPoint);
        const secondHalf = expenses.slice(midPoint);

        const firstHalfTotal = firstHalf.reduce((sum, t) => sum + parseFloat(t.amount), 0);
        const secondHalfTotal = secondHalf.reduce((sum, t) => sum + parseFloat(t.amount), 0);

        const change = secondHalfTotal - firstHalfTotal;
        const changePercent = firstHalfTotal > 0 ? (change / firstHalfTotal) * 100 : 0;

        let trend = 'stable';
        if (changePercent > 10) trend = 'increasing';
        else if (changePercent < -10) trend = 'decreasing';

        return {
            trend,
            change,
            changePercent,
            firstHalfTotal,
            secondHalfTotal
        };
    }

    /**
     * Update trend analysis display
     * @param {Object} analysis - Trend analysis object
     * @param {string} currency - Currency symbol
     */
    function updateTrendAnalysis(analysis, currency) {
        const container = document.getElementById('trendAnalysis');
        
        if (analysis.trend === 'insufficient_data') {
            container.innerHTML = '<p style="color: var(--color-text-secondary);">Insufficient data for trend analysis</p>';
            return;
        }

        const trendColors = {
            increasing: 'var(--color-danger)',
            decreasing: 'var(--color-success)',
            stable: 'var(--color-primary)'
        };

        const trendIcons = {
            increasing: 'fa-arrow-up',
            decreasing: 'fa-arrow-down',
            stable: 'fa-minus'
        };

        container.innerHTML = `
            <div class="flex-between" style="margin-bottom: var(--spacing-md);">
                <div>
                    <div style="font-size: var(--font-size-sm); color: var(--color-text-secondary); margin-bottom: var(--spacing-xs);">Spending Trend</div>
                    <div style="font-size: var(--font-size-lg); font-weight: var(--font-weight-bold); color: ${trendColors[analysis.trend]};">
                        <i class="fas ${trendIcons[analysis.trend]}"></i>
                        ${analysis.trend.charAt(0).toUpperCase() + analysis.trend.slice(1)}
                    </div>
                </div>
                <div style="text-align: right;">
                    <div style="font-size: var(--font-size-sm); color: var(--color-text-secondary); margin-bottom: var(--spacing-xs);">Change</div>
                    <div style="font-size: var(--font-size-lg); font-weight: var(--font-weight-bold); color: ${analysis.change >= 0 ? 'var(--color-danger)' : 'var(--color-success)'};">
                        ${analysis.change >= 0 ? '+' : ''}${currency}${analysis.change.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                </div>
                <div style="text-align: right;">
                    <div style="font-size: var(--font-size-sm); color: var(--color-text-secondary); margin-bottom: var(--spacing-xs);">Change %</div>
                    <div style="font-size: var(--font-size-lg); font-weight: var(--font-weight-bold); color: ${analysis.changePercent >= 0 ? 'var(--color-danger)' : 'var(--color-success)'};">
                        ${analysis.changePercent >= 0 ? '+' : ''}${analysis.changePercent.toFixed(1)}%
                    </div>
                </div>
            </div>
            <div class="progress" style="margin-bottom: var(--spacing-sm);">
                <div class="progress-bar ${analysis.changePercent >= 0 ? 'progress-bar-danger' : 'progress-bar-success'}" style="width: ${Math.min(Math.abs(analysis.changePercent), 100)}%"></div>
            </div>
            <div style="font-size: var(--font-size-sm); color: var(--color-text-secondary);">
                Previous period: ${currency}${analysis.firstHalfTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} | Current period: ${currency}${analysis.secondHalfTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
        `;
    }

    /**
     * Generate financial insights
     * @param {Array} transactions - Array of transactions
     * @param {Array} categories - Array of categories
     * @param {Object} overviewStats - Overview statistics
     * @returns {Array} - Insights array
     */
    function generateInsights(transactions, categories, overviewStats) {
        const insights = [];
        const expenses = transactions.filter(t => t.type === 'expense');
        const income = transactions.filter(t => t.type === 'income');

        // Income vs expense ratio
        const totalIncome = income.reduce((sum, t) => sum + parseFloat(t.amount), 0);
        const totalExpense = expenses.reduce((sum, t) => sum + parseFloat(t.amount), 0);
        
        if (totalIncome > 0) {
            const savingsRate = ((totalIncome - totalExpense) / totalIncome) * 100;
            if (savingsRate < 10) {
                insights.push({
                    type: 'warning',
                    icon: 'fa-exclamation-triangle',
                    title: 'Low Savings Rate',
                    message: `Your savings rate is ${savingsRate.toFixed(1)}%. Consider reducing expenses to increase savings.`
                });
            } else if (savingsRate > 30) {
                insights.push({
                    type: 'success',
                    icon: 'fa-check-circle',
                    title: 'Excellent Savings Rate',
                    message: `Your savings rate is ${savingsRate.toFixed(1)}%. Great job managing your finances!`
                });
            }
        }

        // High spending category
        const categoryTotals = {};
        expenses.forEach(t => {
            const category = categories.find(c => c.id === t.categoryId);
            const categoryName = category ? category.name : 'Unknown';
            categoryTotals[categoryName] = (categoryTotals[categoryName] || 0) + parseFloat(t.amount);
        });

        const sortedCategories = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
        if (sortedCategories.length > 0) {
            const topCategory = sortedCategories[0];
            const topCategoryPercent = (topCategory[1] / totalExpense) * 100;
            
            if (topCategoryPercent > 40) {
                insights.push({
                    type: 'info',
                    icon: 'fa-info-circle',
                    title: 'Top Spending Category',
                    message: `${topCategory[0]} accounts for ${topCategoryPercent.toFixed(1)}% of your expenses. Review if this aligns with your priorities.`
                });
            }
        }

        // Spending trend
        if (overviewStats.stdDeviation > overviewStats.avgDailySpending * 0.5) {
            insights.push({
                type: 'warning',
                icon: 'fa-chart-line',
                title: 'High Spending Variability',
                message: 'Your spending shows high variability. Consider creating a more consistent budget.'
            });
        }

        // Transaction frequency
        if (expenses.length > 0) {
            const avgTransactionSize = totalExpense / expenses.length;
            if (avgTransactionSize > 5000) {
                insights.push({
                    type: 'info',
                    icon: 'fa-receipt',
                    title: 'Large Average Transaction',
                    message: `Your average transaction size is ${formatCurrency(avgTransactionSize)}. Consider breaking down large purchases.`
                });
            }
        }

        return insights;
    }

    /**
     * Update financial insights display
     * @param {Array} insights - Insights array
     */
    function updateFinancialInsights(insights) {
        const container = document.getElementById('financialInsights');
        
        if (insights.length === 0) {
            container.innerHTML = '<p style="color: var(--color-text-secondary);">Add more transactions to generate insights</p>';
            return;
        }

        container.innerHTML = `
            <div class="grid-1" style="gap: var(--spacing-md);">
                ${insights.map(insight => `
                    <div style="padding: var(--spacing-md); background: var(--color-hover); border-left: 4px solid var(--color-${insight.type}); border-radius: var(--border-radius-md);">
                        <div class="flex-row" style="gap: var(--spacing-sm); margin-bottom: var(--spacing-xs);">
                            <i class="fas ${insight.icon}" style="color: var(--color-${insight.type});"></i>
                            <span style="font-weight: var(--font-weight-semibold);">${insight.title}</span>
                        </div>
                        <p style="color: var(--color-text-secondary); margin-bottom: 0; font-size: var(--font-size-sm);">${insight.message}</p>
                    </div>
                `).join('')}
            </div>
        `;
    }

    /**
     * Export statistics
     */
    function exportStatistics() {
        const transactions = Storage.getTransactions();
        const categories = Storage.getCategories();
        const settings = Storage.getSettings();
        const currency = getCurrencySymbol(settings.currency);

        // Get current statistics
        const period = document.getElementById('statsPeriod').value;
        const categoryFilter = document.getElementById('statsCategory').value;
        const typeFilter = document.getElementById('statsType').value;

        const filteredTransactions = filterTransactions(transactions, period, categoryFilter, typeFilter);
        const overviewStats = calculateOverviewStats(filteredTransactions, period);
        const categoryStats = calculateCategoryStatistics(filteredTransactions, categories);

        // Create report content
        let report = 'FINANCIAL STATISTICS REPORT\n';
        report += '=============================\n\n';
        report += `Generated: ${new Date().toLocaleString()}\n`;
        report += `Period: ${period}\n`;
        report += `Currency: ${settings.currency}\n\n`;
        
        report += 'OVERVIEW STATISTICS\n';
        report += '-------------------\n';
        report += `Average Daily Spending: ${currency}${overviewStats.avgDailySpending.toFixed(2)}\n`;
        report += `Median Spending: ${currency}${overviewStats.medianSpending.toFixed(2)}\n`;
        report += `Standard Deviation: ${currency}${overviewStats.stdDeviation.toFixed(2)}\n`;
        report += `Highest Transaction: ${currency}${overviewStats.highestTransaction.toFixed(2)}\n\n`;

        report += 'CATEGORY STATISTICS\n';
        report += '--------------------\n';
        categoryStats.forEach(stat => {
            report += `${stat.name}: ${currency}${stat.total.toFixed(2)} (${stat.count} transactions, avg: ${currency}${stat.average.toFixed(2)})\n`;
        });

        // Create download
        const blob = new Blob([report], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `statistics_report_${new Date().toISOString().split('T')[0]}.txt`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        showToast('Statistics exported successfully', 'success');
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
     * Export statistics functions
     */
    window.Statistics = {
        initStatisticsPage,
        calculateStatistics,
        calculateOverviewStats,
        calculateSpendingPatterns,
        calculateCategoryStatistics,
        calculateTrendAnalysis,
        generateInsights,
        exportStatistics
    };

})();
