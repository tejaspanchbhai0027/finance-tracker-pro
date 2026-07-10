/**
 * Profile Module
 * Handles user profile management and updates
 */

(function() {
    'use strict';

    /**
     * Initialize profile page
     */
    function initProfilePage() {
        // Check authentication
        if (!Auth.isAuthenticated()) {
            window.location.href = 'login.html';
            return;
        }

        // Initialize storage
        Storage.initializeStorage();

        // Load user information
        loadUserInfo();

        // Load profile data
        loadProfileData();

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
     * Load profile data
     */
    function loadProfileData() {
        const currentUser = Auth.getCurrentUser();
        if (!currentUser) return;

        // Update profile card
        document.getElementById('profileName').textContent = `${currentUser.firstName} ${currentUser.lastName}`;
        document.getElementById('profileEmail').textContent = currentUser.email;
        
        // Format member since date
        if (currentUser.createdAt) {
            const createdDate = new Date(currentUser.createdAt);
            document.getElementById('memberSince').textContent = createdDate.toLocaleDateString('en-US', { 
                month: 'long', 
                day: 'numeric', 
                year: 'numeric' 
            });
            
            // Calculate account age
            const now = new Date();
            const diffTime = Math.abs(now - createdDate);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            document.getElementById('accountAge').textContent = `${diffDays} days`;
        }

        // Load account statistics
        loadAccountStatistics();

        // Load profile form
        loadProfileForm(currentUser);
    }

    /**
     * Load account statistics
     */
    function loadAccountStatistics() {
        const transactions = Storage.getTransactions();
        const budgets = Storage.getBudgets();

        document.getElementById('totalTransactions').textContent = transactions.length;
        document.getElementById('totalBudgets').textContent = budgets.length;
    }

    /**
     * Load profile form with user data
     * @param {Object} user - User object
     */
    function loadProfileForm(user) {
        document.getElementById('firstName').value = user.firstName || '';
        document.getElementById('lastName').value = user.lastName || '';
        document.getElementById('email').value = user.email || '';
        document.getElementById('phone').value = user.phone || '';
        document.getElementById('bio').value = user.bio || '';
    }

    /**
     * Setup event listeners
     */
    function setupEventListeners() {
        // Profile form submission
        document.getElementById('profileForm').addEventListener('submit', handleProfileUpdate);

        // Change avatar button
        document.getElementById('changeAvatarBtn').addEventListener('click', () => {
            document.getElementById('avatarInput').click();
        });

        // Avatar input change
        document.getElementById('avatarInput').addEventListener('change', handleAvatarUpload);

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
     * Handle profile update
     * @param {Event} e - Form submit event
     */
    async function handleProfileUpdate(e) {
        e.preventDefault();

        const form = e.target;
        
        // Clear previous errors
        ValidationUtils.clearFormErrors(form);

        // Validate form
        const validationResult = ValidationUtils.validateForm(form, {
            firstName: [
                { type: 'required' },
                { type: 'minLength', params: { min: 2 } }
            ],
            lastName: [
                { type: 'required' },
                { type: 'minLength', params: { min: 2 } }
            ],
            email: [
                { type: 'required' },
                { type: 'email' }
            ]
        });

        if (!validationResult.isValid) {
            Object.entries(validationResult.errors).forEach(([field, error]) => {
                ValidationUtils.displayFieldError(field, error);
            });
            return;
        }

        // Get form data
        const formData = new FormData(form);
        const profileData = {
            firstName: ValidationUtils.sanitizeInput(formData.get('firstName')),
            lastName: ValidationUtils.sanitizeInput(formData.get('lastName')),
            phone: ValidationUtils.sanitizeInput(formData.get('phone')),
            bio: ValidationUtils.sanitizeInput(formData.get('bio'))
        };

        // Update user in storage
        const currentUser = Auth.getCurrentUser();
        if (currentUser) {
            const users = JSON.parse(localStorage.getItem('finance_tracker_users') || '[]');
            const userIndex = users.findIndex(u => u.id === currentUser.id);
            
            if (userIndex !== -1) {
                users[userIndex] = { ...users[userIndex], ...profileData };
                localStorage.setItem('finance_tracker_users', JSON.stringify(users));
                
                // Update current user session
                const updatedUser = { ...currentUser, ...profileData };
                localStorage.setItem('finance_tracker_current_user', JSON.stringify(updatedUser));
                
                // Update UI
                document.getElementById('profileName').textContent = `${profileData.firstName} ${profileData.lastName}`;
                document.getElementById('userName').textContent = `${profileData.firstName} ${profileData.lastName}`;
                
                showToast('Profile updated successfully', 'success');
            }
        }
    }

    /**
     * Handle avatar upload
     * @param {Event} e - File input change event
     */
    function handleAvatarUpload(e) {
        const file = e.target.files[0];
        if (!file) return;

        // Validate file type
        if (!file.type.startsWith('image/')) {
            showToast('Please select an image file', 'error');
            return;
        }

        // Validate file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
            showToast('File size must be less than 5MB', 'error');
            return;
        }

        const reader = new FileReader();
        reader.onload = function(event) {
            const avatarData = event.target.result;
            
            // Update avatar display
            const profileAvatar = document.getElementById('profileAvatar');
            profileAvatar.style.backgroundImage = `url(${avatarData})`;
            profileAvatar.style.backgroundSize = 'cover';
            profileAvatar.style.backgroundPosition = 'center';
            profileAvatar.innerHTML = '';
            
            // Save avatar data to user profile
            const currentUser = Auth.getCurrentUser();
            if (currentUser) {
                const users = JSON.parse(localStorage.getItem('finance_tracker_users') || '[]');
                const userIndex = users.findIndex(u => u.id === currentUser.id);
                
                if (userIndex !== -1) {
                    users[userIndex].avatar = avatarData;
                    localStorage.setItem('finance_tracker_users', JSON.stringify(users));
                    
                    showToast('Avatar updated successfully', 'success');
                }
            }
        };
        reader.readAsDataURL(file);
        
        // Reset input
        e.target.value = '';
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
     * Export profile functions
     */
    window.Profile = {
        initProfilePage,
        loadProfileData,
        handleProfileUpdate,
        handleAvatarUpload
    };

})();
