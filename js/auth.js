/**
 * Authentication Module
 * Handles user login, registration, and session management
 */

(function() {
    'use strict';

    /**
     * Storage Keys
     */
    const STORAGE_KEYS = {
        USERS: 'finance_tracker_users',
        CURRENT_USER: 'finance_tracker_current_user',
        SESSION: 'finance_tracker_session'
    };

    /**
     * Initialize users storage if empty
     */
    function initializeUsersStorage() {
        if (!localStorage.getItem(STORAGE_KEYS.USERS)) {
            localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify([]));
        }
    }

    /**
     * Get all users from storage
     * @returns {Array} - Array of user objects
     */
    function getUsers() {
        const users = localStorage.getItem(STORAGE_KEYS.USERS);
        return users ? JSON.parse(users) : [];
    }

    /**
     * Save users to storage
     * @param {Array} users - Array of user objects
     */
    function saveUsers(users) {
        localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    }

    /**
     * Find user by email
     * @param {string} email - User email
     * @returns {Object|null} - User object or null
     */
    function findUserByEmail(email) {
        const users = getUsers();
        return users.find(user => user.email.toLowerCase() === email.toLowerCase()) || null;
    }

    /**
     * Register a new user
     * @param {Object} userData - User registration data
     * @returns {Object} - Result with success and message
     */
    function registerUser(userData) {
        try {
            // Check if user already exists
            const existingUser = findUserByEmail(userData.email);
            if (existingUser) {
                return {
                    success: false,
                    message: 'An account with this email already exists'
                };
            }

            // Create new user object
            const newUser = {
                id: generateUserId(),
                firstName: ValidationUtils.sanitizeInput(userData.firstName),
                lastName: ValidationUtils.sanitizeInput(userData.lastName),
                email: ValidationUtils.sanitizeInput(userData.email.toLowerCase()),
                password: hashPassword(userData.password),
                currency: userData.currency || 'INR',
                createdAt: new Date().toISOString(),
                settings: {
                    theme: 'light',
                    language: 'en'
                }
            };

            // Save user
            const users = getUsers();
            users.push(newUser);
            saveUsers(users);

            return {
                success: true,
                message: 'Account created successfully',
                user: {
                    id: newUser.id,
                    firstName: newUser.firstName,
                    lastName: newUser.lastName,
                    email: newUser.email,
                    currency: newUser.currency
                }
            };
        } catch (error) {
            console.error('Registration error:', error);
            return {
                success: false,
                message: 'An error occurred during registration'
            };
        }
    }

    /**
     * Login user
     * @param {string} email - User email
     * @param {string} password - User password
     * @returns {Object} - Result with success and message
     */
    function loginUser(email, password) {
        try {
            const user = findUserByEmail(email);
            
            if (!user) {
                return {
                    success: false,
                    message: 'Invalid email or password'
                };
            }

            if (!verifyPassword(password, user.password)) {
                return {
                    success: false,
                    message: 'Invalid email or password'
                };
            }

            // Create session
            const session = {
                userId: user.id,
                email: user.email,
                createdAt: new Date().toISOString(),
                expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 days
            };

            localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
            localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify({
                id: user.id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                currency: user.currency,
                settings: user.settings
            }));

            return {
                success: true,
                message: 'Login successful',
                user: {
                    id: user.id,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    email: user.email,
                    currency: user.currency
                }
            };
        } catch (error) {
            console.error('Login error:', error);
            return {
                success: false,
                message: 'An error occurred during login'
            };
        }
    }

    /**
     * Logout user
     */
    function logoutUser() {
        localStorage.removeItem(STORAGE_KEYS.SESSION);
        localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
        window.location.href = '../index.html';
    }

    /**
     * Get current logged-in user
     * @returns {Object|null} - Current user or null
     */
    function getCurrentUser() {
        const user = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
        return user ? JSON.parse(user) : null;
    }

    /**
     * Check if user is authenticated
     * @returns {boolean} - Authentication status
     */
    function isAuthenticated() {
        const session = localStorage.getItem(STORAGE_KEYS.SESSION);
        if (!session) return false;

        const sessionData = JSON.parse(session);
        const now = new Date().toISOString();
        
        // Check if session is expired
        if (sessionData.expiresAt < now) {
            logoutUser();
            return false;
        }

        return true;
    }

    /**
     * Generate unique user ID
     * @returns {string} - Unique user ID
     */
    function generateUserId() {
        return 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * Simple password hashing (for demo purposes)
     * In production, use proper hashing like bcrypt
     * @param {string} password - Plain text password
     * @returns {string} - Hashed password
     */
    function hashPassword(password) {
        // Simple hash for demo - NOT secure for production
        let hash = 0;
        for (let i = 0; i < password.length; i++) {
            const char = password.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return hash.toString(16);
    }

    /**
     * Verify password against hash
     * @param {string} password - Plain text password
     * @param {string} hash - Hashed password
     * @returns {boolean} - Match result
     */
    function verifyPassword(password, hash) {
        return hashPassword(password) === hash;
    }

    /**
     * Initialize login form
     */
    function initLoginForm() {
        const form = document.getElementById('loginForm');
        if (!form) return;

        // Setup field validation
        const emailInput = document.getElementById('email');
        const passwordInput = document.getElementById('password');

        if (emailInput) {
            ValidationUtils.setupFieldValidation(emailInput, [
                { type: 'required' },
                { type: 'email' }
            ]);
        }

        if (passwordInput) {
            ValidationUtils.setupFieldValidation(passwordInput, [
                { type: 'required' }
            ]);
        }

        // Setup password toggle
        const toggleButtons = document.querySelectorAll('.toggle-password');
        toggleButtons.forEach(button => {
            button.addEventListener('click', function() {
                const targetId = this.getAttribute('data-target');
                const targetInput = document.getElementById(targetId);
                const icon = this.querySelector('i');
                
                if (targetInput.type === 'password') {
                    targetInput.type = 'text';
                    icon.classList.remove('fa-eye');
                    icon.classList.add('fa-eye-slash');
                } else {
                    targetInput.type = 'password';
                    icon.classList.remove('fa-eye-slash');
                    icon.classList.add('fa-eye');
                }
            });
        });

        // Handle form submission
        form.addEventListener('submit', async function(e) {
            e.preventDefault();

            // Clear previous errors
            ValidationUtils.clearFormErrors(form);
            document.getElementById('loginError').style.display = 'none';

            // Validate form
            const validationResult = ValidationUtils.validateForm(form, {
                email: [
                    { type: 'required' },
                    { type: 'email' }
                ],
                password: [
                    { type: 'required' }
                ]
            });

            if (!validationResult.isValid) {
                // Display errors
                Object.entries(validationResult.errors).forEach(([field, error]) => {
                    ValidationUtils.displayFieldError(field, error);
                });
                return;
            }

            // Get form data
            const formData = new FormData(form);
            const email = formData.get('email');
            const password = formData.get('password');

            // Show loading state
            const submitBtn = document.getElementById('loginBtn');
            submitBtn.classList.add('loading');
            submitBtn.disabled = true;

            // Simulate API call delay
            await new Promise(resolve => setTimeout(resolve, 1000));

            // Attempt login
            initializeUsersStorage();
            const result = loginUser(email, password);

            // Remove loading state
            submitBtn.classList.remove('loading');
            submitBtn.disabled = false;

            if (result.success) {
                // Redirect to dashboard
                window.location.href = 'dashboard.html';
            } else {
                // Show error
                const errorDiv = document.getElementById('loginError');
                const errorMessage = document.getElementById('loginErrorMessage');
                errorMessage.textContent = result.message;
                errorDiv.style.display = 'block';
            }
        });
    }

    /**
     * Initialize register form
     */
    function initRegisterForm() {
        const form = document.getElementById('registerForm');
        if (!form) return;

        // Setup field validation
        const firstNameInput = document.getElementById('firstName');
        const lastNameInput = document.getElementById('lastName');
        const emailInput = document.getElementById('email');
        const passwordInput = document.getElementById('password');
        const confirmPasswordInput = document.getElementById('confirmPassword');

        if (firstNameInput) {
            ValidationUtils.setupFieldValidation(firstNameInput, [
                { type: 'required' },
                { type: 'minLength', params: { min: 2 } }
            ]);
        }

        if (lastNameInput) {
            ValidationUtils.setupFieldValidation(lastNameInput, [
                { type: 'required' },
                { type: 'minLength', params: { min: 2 } }
            ]);
        }

        if (emailInput) {
            ValidationUtils.setupFieldValidation(emailInput, [
                { type: 'required' },
                { type: 'email' }
            ]);
        }

        if (passwordInput) {
            ValidationUtils.setupFieldValidation(passwordInput, [
                { type: 'required' },
                { type: 'password' }
            ]);

            // Add password strength indicator
            passwordInput.addEventListener('input', function() {
                const strength = ValidationUtils.checkPasswordStrength(this.value);
                // You can add UI feedback here if needed
            });
        }

        if (confirmPasswordInput) {
            ValidationUtils.setupFieldValidation(confirmPasswordInput, [
                { type: 'required' },
                { type: 'match', params: { matchValue: () => passwordInput.value } }
            ]);
        }

        // Setup password toggle
        const toggleButtons = document.querySelectorAll('.toggle-password');
        toggleButtons.forEach(button => {
            button.addEventListener('click', function() {
                const targetId = this.getAttribute('data-target');
                const targetInput = document.getElementById(targetId);
                const icon = this.querySelector('i');
                
                if (targetInput.type === 'password') {
                    targetInput.type = 'text';
                    icon.classList.remove('fa-eye');
                    icon.classList.add('fa-eye-slash');
                } else {
                    targetInput.type = 'password';
                    icon.classList.remove('fa-eye-slash');
                    icon.classList.add('fa-eye');
                }
            });
        });

        // Handle form submission
        form.addEventListener('submit', async function(e) {
            e.preventDefault();

            // Clear previous errors
            ValidationUtils.clearFormErrors(form);
            document.getElementById('registerError').style.display = 'none';
            document.getElementById('registerSuccess').style.display = 'none';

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
                ],
                password: [
                    { type: 'required' },
                    { type: 'password' }
                ],
                confirmPassword: [
                    { type: 'required' },
                    { type: 'match', params: { matchValue: document.getElementById('password').value } }
                ],
                terms: [
                    { type: 'required' }
                ]
            });

            if (!validationResult.isValid) {
                // Display errors
                Object.entries(validationResult.errors).forEach(([field, error]) => {
                    ValidationUtils.displayFieldError(field, error);
                });
                return;
            }

            // Get form data
            const formData = new FormData(form);
            const userData = {
                firstName: formData.get('firstName'),
                lastName: formData.get('lastName'),
                email: formData.get('email'),
                password: formData.get('password'),
                confirmPassword: formData.get('confirmPassword'),
                currency: formData.get('currency'),
                terms: formData.get('terms')
            };

            // Validate password match
            if (userData.password !== userData.confirmPassword) {
                ValidationUtils.displayFieldError('confirmPassword', 'Passwords do not match');
                return;
            }

            // Show loading state
            const submitBtn = document.getElementById('registerBtn');
            submitBtn.classList.add('loading');
            submitBtn.disabled = true;

            // Simulate API call delay
            await new Promise(resolve => setTimeout(resolve, 1000));

            // Attempt registration
            initializeUsersStorage();
            const result = registerUser(userData);

            // Remove loading state
            submitBtn.classList.remove('loading');
            submitBtn.disabled = false;

            if (result.success) {
                // Show success message
                const successDiv = document.getElementById('registerSuccess');
                successDiv.style.display = 'block';

                // Redirect to login after 2 seconds
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 2000);
            } else {
                // Show error
                const errorDiv = document.getElementById('registerError');
                const errorMessage = document.getElementById('registerErrorMessage');
                errorMessage.textContent = result.message;
                errorDiv.style.display = 'block';
            }
        });
    }

    /**
     * Export authentication functions
     */
    window.Auth = {
        initLoginForm,
        initRegisterForm,
        loginUser,
        registerUser,
        logoutUser,
        getCurrentUser,
        isAuthenticated,
        initializeUsersStorage
    };

})();
