/**
 * Transaction Module
 * Handles transaction CRUD operations and management
 */

(function() {
    'use strict';

    /**
     * State variables
     */
    let currentPage = 1;
    const itemsPerPage = 10;
    let filteredTransactions = [];
    let sortColumn = 'date';
    let sortDirection = 'desc';
    let transactionToDelete = null;

    /**
     * Initialize transactions page
     */
    function initTransactionsPage() {
        // Check authentication
        if (!Auth.isAuthenticated()) {
            window.location.href = 'login.html';
            return;
        }

        // Initialize storage
        Storage.initializeStorage();

        // Load user information
        loadUserInfo();

        // Load transactions
        loadTransactions();

        // Setup event listeners
        setupEventListeners();

        // Load categories in modal
        loadCategories();

        // Check for URL parameters
        checkUrlParams();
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
     * Load transactions
     */
    function loadTransactions() {
        const transactions = Storage.getTransactions();
        const categories = Storage.getCategories();
        const settings = Storage.getSettings();
        const currency = getCurrencySymbol(settings.currency);

        // Apply filters
        filteredTransactions = applyFilters(transactions);

        // Apply sorting
        filteredTransactions = applySorting(filteredTransactions);

        // Update currency symbol
        document.getElementById('currencySymbol').textContent = currency;

        // Render table
        renderTable();

        // Update pagination
        updatePagination();
    }

    /**
     * Apply filters to transactions
     * @param {Array} transactions - Array of transactions
     * @returns {Array} - Filtered transactions
     */
    function applyFilters(transactions) {
        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        const typeFilter = document.getElementById('typeFilter').value;
        const categoryFilter = document.getElementById('categoryFilter').value;
        const dateFilter = document.getElementById('dateFilter').value;

        return transactions.filter(t => {
            // Search filter
            if (searchTerm) {
                const category = Storage.getCategories().find(c => c.id === t.categoryId);
                const categoryName = category ? category.name.toLowerCase() : '';
                const note = (t.note || '').toLowerCase();
                
                if (!categoryName.includes(searchTerm) && !note.includes(searchTerm)) {
                    return false;
                }
            }

            // Type filter
            if (typeFilter && t.type !== typeFilter) {
                return false;
            }

            // Category filter
            if (categoryFilter && t.categoryId !== categoryFilter) {
                return false;
            }

            // Date filter
            if (dateFilter) {
                const transactionDate = new Date(t.date);
                const today = new Date();
                today.setHours(0, 0, 0, 0);

                switch (dateFilter) {
                    case 'today':
                        if (transactionDate.toDateString() !== today.toDateString()) {
                            return false;
                        }
                        break;
                    case 'yesterday':
                        const yesterday = new Date(today);
                        yesterday.setDate(yesterday.getDate() - 1);
                        if (transactionDate.toDateString() !== yesterday.toDateString()) {
                            return false;
                        }
                        break;
                    case 'thisWeek':
                        const weekAgo = new Date(today);
                        weekAgo.setDate(weekAgo.getDate() - 7);
                        if (transactionDate < weekAgo) {
                            return false;
                        }
                        break;
                    case 'thisMonth':
                        if (transactionDate.getMonth() !== today.getMonth() || 
                            transactionDate.getFullYear() !== today.getFullYear()) {
                            return false;
                        }
                        break;
                    case 'lastMonth':
                        const lastMonth = new Date(today);
                        lastMonth.setMonth(lastMonth.getMonth() - 1);
                        if (transactionDate.getMonth() !== lastMonth.getMonth() || 
                            transactionDate.getFullYear() !== lastMonth.getFullYear()) {
                            return false;
                        }
                        break;
                    case 'thisYear':
                        if (transactionDate.getFullYear() !== today.getFullYear()) {
                            return false;
                        }
                        break;
                }
            }

            return true;
        });
    }

    /**
     * Apply sorting to transactions
     * @param {Array} transactions - Array of transactions
     * @returns {Array} - Sorted transactions
     */
    function applySorting(transactions) {
        return [...transactions].sort((a, b) => {
            let comparison = 0;

            switch (sortColumn) {
                case 'date':
                    comparison = new Date(a.date) - new Date(b.date);
                    break;
                case 'amount':
                    comparison = parseFloat(a.amount) - parseFloat(b.amount);
                    break;
                case 'category':
                    const categoryA = Storage.getCategories().find(c => c.id === a.categoryId);
                    const categoryB = Storage.getCategories().find(c => c.id === b.categoryId);
                    const nameA = categoryA ? categoryA.name : '';
                    const nameB = categoryB ? categoryB.name : '';
                    comparison = nameA.localeCompare(nameB);
                    break;
                case 'note':
                    comparison = (a.note || '').localeCompare(b.note || '');
                    break;
                case 'type':
                    comparison = a.type.localeCompare(b.type);
                    break;
                default:
                    comparison = 0;
            }

            return sortDirection === 'asc' ? comparison : -comparison;
        });
    }

    /**
     * Render transactions table
     */
    function renderTable() {
        const tbody = document.getElementById('transactionsTableBody');
        const categories = Storage.getCategories();
        const settings = Storage.getSettings();
        const currency = getCurrencySymbol(settings.currency);

        // Calculate pagination
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        const paginatedTransactions = filteredTransactions.slice(startIndex, endIndex);

        if (paginatedTransactions.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6">
                        <div class="table-empty">
                            <div class="table-empty-icon">
                                <i class="fas fa-receipt"></i>
                            </div>
                            <div class="table-empty-text">No transactions found</div>
                            <div class="table-empty-subtext">Try adjusting your filters or add a new transaction</div>
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = paginatedTransactions.map(t => {
            const category = categories.find(c => c.id === t.categoryId) || { name: 'Unknown', icon: 'fa-question-circle' };
            const isIncome = t.type === 'income';

            return `
                <tr>
                    <td>${formatDate(t.date)}</td>
                    <td>
                        <div class="d-flex align-items-center gap-2">
                            <i class="fas ${category.icon}" style="color: var(--color-primary);"></i>
                            ${category.name}
                        </div>
                    </td>
                    <td>${t.note || '-'}</td>
                    <td>
                        <span class="${isIncome ? 'text-success' : 'text-danger'}" style="font-weight: 600;">
                            ${isIncome ? '+' : '-'}${currency}${parseFloat(t.amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                    </td>
                    <td>
                        <span class="badge badge-${isIncome ? 'success' : 'danger'}">
                            ${isIncome ? 'Income' : 'Expense'}
                        </span>
                    </td>
                    <td>
                        <div class="table-actions">
                            <button class="table-action-btn edit" data-id="${t.id}" title="Edit">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="table-action-btn delete" data-id="${t.id}" title="Delete">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    /**
     * Update pagination
     */
    function updatePagination() {
        const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage);
        const showingCount = Math.min(currentPage * itemsPerPage, filteredTransactions.length);
        
        document.getElementById('showingCount').textContent = showingCount;
        document.getElementById('totalCount').textContent = filteredTransactions.length;

        // Update pagination buttons
        document.getElementById('prevBtn').disabled = currentPage === 1;
        document.getElementById('nextBtn').disabled = currentPage === totalPages || totalPages === 0;

        // Update page buttons
        for (let i = 1; i <= 3; i++) {
            const pageBtn = document.getElementById(`page${i}Btn`);
            if (pageBtn) {
                if (i <= totalPages) {
                    pageBtn.style.display = 'inline-flex';
                    pageBtn.classList.toggle('active', i === currentPage);
                    pageBtn.disabled = false;
                } else {
                    pageBtn.style.display = 'none';
                }
            }
        }
    }

    /**
     * Load categories in modal
     */
    function loadCategories() {
        const categories = Storage.getCategories();
        const categorySelect = document.getElementById('categoryId');
        const filterSelect = document.getElementById('categoryFilter');

        // Clear existing options
        categorySelect.innerHTML = '<option value="">Select category</option>';
        filterSelect.innerHTML = '<option value="">All Categories</option>';

        // Add categories
        categories.forEach(category => {
            categorySelect.innerHTML += `<option value="${category.id}">${category.name}</option>`;
            filterSelect.innerHTML += `<option value="${category.id}">${category.name}</option>`;
        });
    }

    /**
     * Setup event listeners
     */
    function setupEventListeners() {
        // Search input
        document.getElementById('searchInput').addEventListener('input', debounce(() => {
            currentPage = 1;
            loadTransactions();
        }, 300));

        // Filter selects
        document.getElementById('typeFilter').addEventListener('change', () => {
            currentPage = 1;
            loadTransactions();
        });

        document.getElementById('categoryFilter').addEventListener('change', () => {
            currentPage = 1;
            loadTransactions();
        });

        document.getElementById('dateFilter').addEventListener('change', () => {
            currentPage = 1;
            loadTransactions();
        });

        // Add transaction button
        document.getElementById('addTransactionBtn').addEventListener('click', () => {
            openModal();
        });

        // Modal close buttons
        document.getElementById('closeModalBtn').addEventListener('click', closeModal);
        document.getElementById('cancelBtn').addEventListener('click', closeModal);

        // Transaction form submission
        document.getElementById('transactionForm').addEventListener('submit', handleFormSubmit);

        // Table sort buttons
        document.querySelectorAll('.table-sortable').forEach(th => {
            th.addEventListener('click', () => {
                const column = th.getAttribute('data-sort');
                if (sortColumn === column) {
                    sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
                } else {
                    sortColumn = column;
                    sortDirection = 'desc';
                }
                
                // Update sort indicators
                document.querySelectorAll('.table-sortable').forEach(header => {
                    header.classList.remove('asc', 'desc');
                });
                th.classList.add(sortDirection);
                
                loadTransactions();
            });
        });

        // Table action buttons
        document.getElementById('transactionsTableBody').addEventListener('click', (e) => {
            const editBtn = e.target.closest('.edit');
            const deleteBtn = e.target.closest('.delete');

            if (editBtn) {
                const transactionId = editBtn.getAttribute('data-id');
                editTransaction(transactionId);
            }

            if (deleteBtn) {
                const transactionId = deleteBtn.getAttribute('data-id');
                confirmDelete(transactionId);
            }
        });

        // Pagination buttons
        document.getElementById('prevBtn').addEventListener('click', () => {
            if (currentPage > 1) {
                currentPage--;
                loadTransactions();
            }
        });

        document.getElementById('nextBtn').addEventListener('click', () => {
            const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage);
            if (currentPage < totalPages) {
                currentPage++;
                loadTransactions();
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
     * Open modal for adding/editing transaction
     * @param {Object} transaction - Transaction object (for edit mode)
     */
    function openModal(transaction = null) {
        const modal = document.getElementById('transactionModal');
        const form = document.getElementById('transactionForm');
        const title = document.getElementById('modalTitle');

        // Reset form
        form.reset();
        ValidationUtils.clearFormErrors(form);

        if (transaction) {
            // Edit mode
            title.textContent = 'Edit Transaction';
            document.getElementById('transactionId').value = transaction.id;
            document.getElementById('amount').value = transaction.amount;
            document.getElementById('categoryId').value = transaction.categoryId;
            document.getElementById('date').value = transaction.date;
            document.getElementById('note').value = transaction.note || '';
            
            if (transaction.type === 'income') {
                document.getElementById('typeIncome').checked = true;
            } else {
                document.getElementById('typeExpense').checked = true;
            }
        } else {
            // Add mode
            title.textContent = 'Add Transaction';
            document.getElementById('transactionId').value = '';
            document.getElementById('date').value = new Date().toISOString().split('T')[0];
            document.getElementById('typeExpense').checked = true;
        }

        modal.classList.add('active');
    }

    /**
     * Close modal
     */
    function closeModal() {
        const modal = document.getElementById('transactionModal');
        modal.classList.remove('active');
    }

    /**
     * Handle form submission
     * @param {Event} e - Form submit event
     */
    async function handleFormSubmit(e) {
        e.preventDefault();

        const form = document.getElementById('transactionForm');
        const saveBtn = document.getElementById('saveBtn');

        // Clear previous errors
        ValidationUtils.clearFormErrors(form);

        // Validate form
        const validationResult = ValidationUtils.validateForm(form, {
            type: [{ type: 'required' }],
            amount: [
                { type: 'required' },
                { type: 'positive' }
            ],
            categoryId: [{ type: 'required' }],
            date: [{ type: 'required' }]
        });

        if (!validationResult.isValid) {
            Object.entries(validationResult.errors).forEach(([field, error]) => {
                ValidationUtils.displayFieldError(field, error);
            });
            return;
        }

        // Get form data
        const formData = new FormData(form);
        const transactionData = {
            type: formData.get('type'),
            amount: parseFloat(formData.get('amount')),
            categoryId: formData.get('categoryId'),
            date: formData.get('date'),
            note: formData.get('note')
        };

        // Show loading state
        saveBtn.classList.add('loading');
        saveBtn.disabled = true;

        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 500));

        const transactionId = formData.get('id');

        if (transactionId) {
            // Update existing transaction
            Storage.updateTransaction(transactionId, transactionData);
            showToast('Transaction updated successfully', 'success');
        } else {
            // Add new transaction
            Storage.addTransaction(transactionData);
            showToast('Transaction added successfully', 'success');
        }

        // Remove loading state
        saveBtn.classList.remove('loading');
        saveBtn.disabled = false;

        // Close modal and reload
        closeModal();
        loadTransactions();
    }

    /**
     * Edit transaction
     * @param {string} transactionId - Transaction ID
     */
    function editTransaction(transactionId) {
        const transactions = Storage.getTransactions();
        const transaction = transactions.find(t => t.id === transactionId);
        
        if (transaction) {
            openModal(transaction);
        }
    }

    /**
     * Confirm delete transaction
     * @param {string} transactionId - Transaction ID
     */
    function confirmDelete(transactionId) {
        transactionToDelete = transactionId;
        const modal = document.getElementById('deleteModal');
        modal.classList.add('active');
    }

    /**
     * Close delete modal
     */
    function closeDeleteModal() {
        const modal = document.getElementById('deleteModal');
        modal.classList.remove('active');
        transactionToDelete = null;
    }

    /**
     * Execute delete transaction
     */
    function executeDelete() {
        if (transactionToDelete) {
            Storage.deleteTransaction(transactionToDelete);
            showToast('Transaction deleted successfully', 'success');
            closeDeleteModal();
            loadTransactions();
        }
    }

    /**
     * Check URL parameters
     */
    function checkUrlParams() {
        const urlParams = new URLSearchParams(window.location.search);
        const action = urlParams.get('action');

        if (action === 'add') {
            openModal();
        }
    }

    /**
     * Debounce function
     * @param {Function} func - Function to debounce
     * @param {number} wait - Wait time in milliseconds
     * @returns {Function} - Debounced function
     */
    function debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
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
     * Export transaction functions
     */
    window.Transaction = {
        initTransactionsPage,
        loadTransactions,
        openModal,
        closeModal,
        editTransaction,
        deleteTransaction: executeDelete
    };

})();
