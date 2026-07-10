/**
 * Budget Module
 * Handles budget CRUD operations and spending tracking
 */

(function() {
    'use strict';

    /**
     * State variables
     */
    let budgetToDelete = null;

    /**
     * Initialize budget page
     */
    function initBudgetPage() {
        // Check authentication
        if (!Auth.isAuthenticated()) {
            window.location.href = 'login.html';
            return;
        }

        // Initialize storage
        Storage.initializeStorage();

        // Load user information
        loadUserInfo();

        // Load budgets
        loadBudgets();

        // Setup event listeners
        setupEventListeners();

        // Load categories in modal
        loadCategories();

        // Set default month to current month
        const currentMonth = new Date().toISOString().slice(0, 7);
        document.getElementById('month').value = currentMonth;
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
     * Load budgets
     */
    function loadBudgets() {
        const budgets = Storage.getBudgets();
        const transactions = Storage.getTransactions();
        const categories = Storage.getCategories();
        const settings = Storage.getSettings();
        const currency = getCurrencySymbol(settings.currency);
        const monthFilter = document.getElementById('monthFilter').value;

        // Update currency symbol
        document.getElementById('currencySymbol').textContent = currency;

        // Filter budgets by month if selected
        let filteredBudgets = budgets;
        if (monthFilter) {
            filteredBudgets = budgets.filter(b => b.month === monthFilter);
        }

        // Calculate budget stats
        const stats = calculateBudgetStats(filteredBudgets, transactions);
        updateBudgetStats(stats, currency);

        // Render budget cards
        renderBudgetCards(filteredBudgets, transactions, categories, currency);

        // Update month filter options
        updateMonthFilter(budgets);
    }

    /**
     * Calculate budget statistics
     * @param {Array} budgets - Array of budgets
     * @param {Array} transactions - Array of transactions
     * @returns {Object} - Statistics object
     */
    function calculateBudgetStats(budgets, transactions) {
        let totalBudget = 0;
        let totalSpent = 0;
        let overBudgetCount = 0;

        budgets.forEach(budget => {
            totalBudget += parseFloat(budget.amount);
            
            // Calculate spent for this budget
            const spent = calculateSpentForBudget(budget, transactions);
            totalSpent += spent;
            
            if (spent > parseFloat(budget.amount)) {
                overBudgetCount++;
            }
        });

        const totalRemaining = totalBudget - totalSpent;

        return {
            totalBudget,
            totalSpent,
            totalRemaining,
            overBudgetCount
        };
    }

    /**
     * Calculate spent amount for a budget
     * @param {Object} budget - Budget object
     * @param {Array} transactions - Array of transactions
     * @returns {number} - Spent amount
     */
    function calculateSpentForBudget(budget, transactions) {
        return transactions
            .filter(t => {
                const transactionDate = new Date(t.date);
                const budgetMonth = budget.month + '-01';
                return t.categoryId === budget.categoryId && 
                       t.type === 'expense' &&
                       transactionDate.toISOString().slice(0, 7) === budget.month;
            })
            .reduce((sum, t) => sum + parseFloat(t.amount), 0);
    }

    /**
     * Update budget statistics display
     * @param {Object} stats - Statistics object
     * @param {string} currency - Currency symbol
     */
    function updateBudgetStats(stats, currency) {
        document.getElementById('totalBudget').textContent = formatCurrency(stats.totalBudget, currency);
        document.getElementById('totalSpent').textContent = formatCurrency(stats.totalSpent, currency);
        document.getElementById('totalRemaining').textContent = formatCurrency(stats.totalRemaining, currency);
        document.getElementById('overBudgetCount').textContent = stats.overBudgetCount;
    }

    /**
     * Render budget cards
     * @param {Array} budgets - Array of budgets
     * @param {Array} transactions - Array of transactions
     * @param {Array} categories - Array of categories
     * @param {string} currency - Currency symbol
     */
    function renderBudgetCards(budgets, transactions, categories, currency) {
        const grid = document.getElementById('budgetCardsGrid');
        const emptyState = document.getElementById('emptyState');

        if (budgets.length === 0) {
            grid.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }

        grid.style.display = 'grid';
        emptyState.style.display = 'none';

        grid.innerHTML = budgets.map(budget => {
            const category = categories.find(c => c.id === budget.categoryId) || { name: 'Unknown', icon: 'fa-question-circle' };
            const spent = calculateSpentForBudget(budget, transactions);
            const remaining = parseFloat(budget.amount) - spent;
            const percentage = Math.min((spent / parseFloat(budget.amount)) * 100, 100);
            
            // Determine status
            let status = 'success';
            let statusText = 'On Track';
            if (percentage >= 100) {
                status = 'danger';
                statusText = 'Over Budget';
            } else if (percentage >= 80) {
                status = 'warning';
                statusText = 'Near Limit';
            }

            return `
                <div class="card" style="border-left: 4px solid var(--color-${status});">
                    <div class="flex-between" style="margin-bottom: var(--spacing-md);">
                        <div class="flex-row" style="gap: var(--spacing-sm);">
                            <div style="width: 40px; height: 40px; background: rgba(37, 99, 235, 0.1); border-radius: var(--border-radius-md); display: flex; align-items: center; justify-content: center; color: var(--color-primary);">
                                <i class="fas ${category.icon}"></i>
                            </div>
                            <div>
                                <h4 style="margin-bottom: 0; font-size: var(--font-size-base);">${category.name}</h4>
                                <p style="color: var(--color-text-secondary); margin-bottom: 0; font-size: var(--font-size-sm);">${budget.month}</p>
                            </div>
                        </div>
                        <div class="table-actions">
                            <button class="table-action-btn edit" data-id="${budget.id}" title="Edit">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="table-action-btn delete" data-id="${budget.id}" title="Delete">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>

                    <div style="margin-bottom: var(--spacing-md);">
                        <div class="flex-between" style="margin-bottom: var(--spacing-xs);">
                            <span style="font-size: var(--font-size-sm); color: var(--color-text-secondary);">Spent</span>
                            <span style="font-weight: var(--font-weight-semibold);">${currency}${spent.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </div>
                        <div class="flex-between" style="margin-bottom: var(--spacing-xs);">
                            <span style="font-size: var(--font-size-sm); color: var(--color-text-secondary);">Budget</span>
                            <span style="font-weight: var(--font-weight-semibold);">${currency}${parseFloat(budget.amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </div>
                        <div class="flex-between">
                            <span style="font-size: var(--font-size-sm); color: var(--color-text-secondary);">Remaining</span>
                            <span style="font-weight: var(--font-weight-semibold); color: ${remaining >= 0 ? 'var(--color-success)' : 'var(--color-danger)'};">${currency}${remaining.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </div>
                    </div>

                    <div class="progress" style="margin-bottom: var(--spacing-sm);">
                        <div class="progress-bar progress-bar-${status}" style="width: ${percentage}%"></div>
                    </div>

                    <div class="flex-between">
                        <span class="badge badge-${status}">${statusText}</span>
                        <span style="font-size: var(--font-size-sm); color: var(--color-text-secondary);">${percentage.toFixed(0)}% used</span>
                    </div>
                </div>
            `;
        }).join('');
    }

    /**
     * Update month filter options
     * @param {Array} budgets - Array of budgets
     */
    function updateMonthFilter(budgets) {
        const monthFilter = document.getElementById('monthFilter');
        const months = [...new Set(budgets.map(b => b.month))];
        
        // Keep the first option (All Months)
        monthFilter.innerHTML = '<option value="">All Months</option>';
        
        // Add unique months
        months.sort().forEach(month => {
            const date = new Date(month + '-01');
            const monthName = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
            monthFilter.innerHTML += `<option value="${month}">${monthName}</option>`;
        });
    }

    /**
     * Load categories in modal
     */
    function loadCategories() {
        const categories = Storage.getCategories();
        const categorySelect = document.getElementById('categoryId');

        // Clear existing options
        categorySelect.innerHTML = '<option value="">Select category</option>';

        // Add expense categories only
        categories.filter(c => c.type === 'expense').forEach(category => {
            categorySelect.innerHTML += `<option value="${category.id}">${category.name}</option>`;
        });
    }

    /**
     * Setup event listeners
     */
    function setupEventListeners() {
        // Add budget button
        document.getElementById('addBudgetBtn').addEventListener('click', () => {
            openModal();
        });

        // Empty state add button
        document.getElementById('emptyStateAddBtn').addEventListener('click', () => {
            openModal();
        });

        // Modal close buttons
        document.getElementById('closeModalBtn').addEventListener('click', closeModal);
        document.getElementById('cancelBtn').addEventListener('click', closeModal);

        // Budget form submission
        document.getElementById('budgetForm').addEventListener('submit', handleFormSubmit);

        // Month filter change
        document.getElementById('monthFilter').addEventListener('change', () => {
            loadBudgets();
        });

        // Budget card action buttons
        document.getElementById('budgetCardsGrid').addEventListener('click', (e) => {
            const editBtn = e.target.closest('.edit');
            const deleteBtn = e.target.closest('.delete');

            if (editBtn) {
                const budgetId = editBtn.getAttribute('data-id');
                editBudget(budgetId);
            }

            if (deleteBtn) {
                const budgetId = deleteBtn.getAttribute('data-id');
                confirmDelete(budgetId);
            }
        });

        // Delete modal
        document.getElementById('closeDeleteModalBtn').addEventListener('click', closeDeleteModal);
        document.getElementById('cancelDeleteBtn').addEventListener('click', closeDeleteModal);
        document.getElementById('confirmDeleteBtn').addEventListener('click', executeDelete);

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
     * Open modal for adding/editing budget
     * @param {Object} budget - Budget object (for edit mode)
     */
    function openModal(budget = null) {
        const modal = document.getElementById('budgetModal');
        const form = document.getElementById('budgetForm');
        const title = document.getElementById('modalTitle');

        // Reset form
        form.reset();
        ValidationUtils.clearFormErrors(form);

        // Set default month to current month
        const currentMonth = new Date().toISOString().slice(0, 7);
        document.getElementById('month').value = currentMonth;

        if (budget) {
            // Edit mode
            title.textContent = 'Edit Budget';
            document.getElementById('budgetId').value = budget.id;
            document.getElementById('categoryId').value = budget.categoryId;
            document.getElementById('amount').value = budget.amount;
            document.getElementById('month').value = budget.month;
            document.getElementById('note').value = budget.note || '';
        } else {
            // Add mode
            title.textContent = 'Add Budget';
            document.getElementById('budgetId').value = '';
        }

        modal.classList.add('active');
    }

    /**
     * Close modal
     */
    function closeModal() {
        const modal = document.getElementById('budgetModal');
        modal.classList.remove('active');
    }

    /**
     * Handle form submission
     * @param {Event} e - Form submit event
     */
    async function handleFormSubmit(e) {
        e.preventDefault();

        const form = document.getElementById('budgetForm');
        const saveBtn = document.getElementById('saveBtn');

        // Clear previous errors
        ValidationUtils.clearFormErrors(form);

        // Validate form
        const validationResult = ValidationUtils.validateForm(form, {
            categoryId: [{ type: 'required' }],
            amount: [
                { type: 'required' },
                { type: 'positive' }
            ],
            month: [{ type: 'required' }]
        });

        if (!validationResult.isValid) {
            Object.entries(validationResult.errors).forEach(([field, error]) => {
                ValidationUtils.displayFieldError(field, error);
            });
            return;
        }

        // Get form data
        const formData = new FormData(form);
        const budgetData = {
            categoryId: formData.get('categoryId'),
            amount: parseFloat(formData.get('amount')),
            month: formData.get('month'),
            note: formData.get('note')
        };

        // Show loading state
        saveBtn.classList.add('loading');
        saveBtn.disabled = true;

        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 500));

        const budgetId = formData.get('id');
        const budgets = Storage.getBudgets();

        if (budgetId) {
            // Update existing budget
            const index = budgets.findIndex(b => b.id === budgetId);
            if (index !== -1) {
                budgets[index] = { ...budgets[index], ...budgetData };
                Storage.setBudgets(budgets);
                showToast('Budget updated successfully', 'success');
            }
        } else {
            // Add new budget
            budgetData.id = generateId();
            budgets.push(budgetData);
            Storage.setBudgets(budgets);
            showToast('Budget created successfully', 'success');
        }

        // Remove loading state
        saveBtn.classList.remove('loading');
        saveBtn.disabled = false;

        // Close modal and reload
        closeModal();
        loadBudgets();
    }

    /**
     * Edit budget
     * @param {string} budgetId - Budget ID
     */
    function editBudget(budgetId) {
        const budgets = Storage.getBudgets();
        const budget = budgets.find(b => b.id === budgetId);
        
        if (budget) {
            openModal(budget);
        }
    }

    /**
     * Confirm delete budget
     * @param {string} budgetId - Budget ID
     */
    function confirmDelete(budgetId) {
        budgetToDelete = budgetId;
        const modal = document.getElementById('deleteModal');
        modal.classList.add('active');
    }

    /**
     * Close delete modal
     */
    function closeDeleteModal() {
        const modal = document.getElementById('deleteModal');
        modal.classList.remove('active');
        budgetToDelete = null;
    }

    /**
     * Execute delete budget
     */
    function executeDelete() {
        if (budgetToDelete) {
            const budgets = Storage.getBudgets();
            const filtered = budgets.filter(b => b.id !== budgetToDelete);
            Storage.setBudgets(filtered);
            showToast('Budget deleted successfully', 'success');
            closeDeleteModal();
            loadBudgets();
        }
    }

    /**
     * Generate unique ID
     * @returns {string} - Unique ID
     */
    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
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
     * Export budget functions
     */
    window.Budget = {
        initBudgetPage,
        loadBudgets,
        openModal,
        closeModal,
        editBudget,
        deleteBudget: executeDelete
    };

})();
