/**
 * Form Validation Utilities
 * Provides comprehensive form validation functions
 */

(function() {
    'use strict';

    /**
     * Validation Rules
     */
    const VALIDATION_RULES = {
        required: (value) => value && value.trim().length > 0,
        email: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
        minLength: (value, min) => value && value.length >= min,
        maxLength: (value, max) => value && value.length <= max,
        password: (value) => {
            // At least 8 characters, 1 uppercase, 1 lowercase, 1 number
            const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
            return passwordRegex.test(value);
        },
        match: (value, matchValue) => value === matchValue,
        numeric: (value) => !isNaN(parseFloat(value)) && isFinite(value),
        positive: (value) => parseFloat(value) > 0,
        phone: (value) => /^[0-9]{10}$/.test(value),
        date: (value) => !isNaN(Date.parse(value)),
        futureDate: (value) => new Date(value) > new Date(),
        pastDate: (value) => new Date(value) < new Date()
    };

    /**
     * Error Messages
     */
    const ERROR_MESSAGES = {
        required: 'This field is required',
        email: 'Please enter a valid email address',
        minLength: 'Must be at least {min} characters',
        maxLength: 'Must be no more than {max} characters',
        password: 'Password must be at least 8 characters with uppercase, lowercase, and number',
        match: 'Passwords do not match',
        numeric: 'Please enter a valid number',
        positive: 'Please enter a positive value',
        phone: 'Please enter a valid 10-digit phone number',
        date: 'Please enter a valid date',
        futureDate: 'Date must be in the future',
        pastDate: 'Date must be in the past'
    };

    /**
     * Validate a single field
     * @param {string} value - Field value
     * @param {Array} rules - Array of validation rules
     * @returns {Object} - Validation result with isValid and error message
     */
    function validateField(value, rules) {
        for (const rule of rules) {
            const ruleName = rule.type;
            const ruleParams = rule.params || {};
            
            if (!VALIDATION_RULES[ruleName]) {
                console.warn(`Unknown validation rule: ${ruleName}`);
                continue;
            }

            const isValid = VALIDATION_RULES[ruleName](value, ...Object.values(ruleParams));
            
            if (!isValid) {
                let errorMessage = rule.message || ERROR_MESSAGES[ruleName] || 'Invalid value';
                
                // Replace placeholders in error message
                Object.keys(ruleParams).forEach(key => {
                    errorMessage = errorMessage.replace(`{${key}}`, ruleParams[key]);
                });
                
                return {
                    isValid: false,
                    error: errorMessage
                };
            }
        }
        
        return {
            isValid: true,
            error: null
        };
    }

    /**
     * Validate an entire form
     * @param {HTMLFormElement} form - Form element
     * @param {Object} fieldRules - Object mapping field names to validation rules
     * @returns {Object} - Validation result with isValid and field errors
     */
    function validateForm(form, fieldRules) {
        const formData = new FormData(form);
        const errors = {};
        let isValid = true;

        for (const [fieldName, rules] of Object.entries(fieldRules)) {
            const value = formData.get(fieldName);
            const result = validateField(value, rules);
            
            if (!result.isValid) {
                errors[fieldName] = result.error;
                isValid = false;
            }
        }

        return {
            isValid,
            errors
        };
    }

    /**
     * Display validation error for a field
     * @param {string} fieldName - Field name
     * @param {string} error - Error message
     */
    function displayFieldError(fieldName, error) {
        const errorElement = document.getElementById(`${fieldName}Error`);
        const inputElement = document.querySelector(`[name="${fieldName}"]`);
        
        if (errorElement) {
            errorElement.textContent = error;
            errorElement.style.display = 'block';
        }
        
        if (inputElement) {
            inputElement.classList.add('is-invalid');
            inputElement.classList.remove('is-valid');
        }
    }

    /**
     * Clear validation error for a field
     * @param {string} fieldName - Field name
     */
    function clearFieldError(fieldName) {
        const errorElement = document.getElementById(`${fieldName}Error`);
        const inputElement = document.querySelector(`[name="${fieldName}"]`);
        
        if (errorElement) {
            errorElement.textContent = '';
            errorElement.style.display = 'none';
        }
        
        if (inputElement) {
            inputElement.classList.remove('is-invalid');
            inputElement.classList.add('is-valid');
        }
    }

    /**
     * Clear all validation errors in a form
     * @param {HTMLFormElement} form - Form element
     */
    function clearFormErrors(form) {
        const errorElements = form.querySelectorAll('.form-error');
        const inputElements = form.querySelectorAll('.form-control');
        
        errorElements.forEach(element => {
            element.textContent = '';
            element.style.display = 'none';
        });
        
        inputElements.forEach(element => {
            element.classList.remove('is-invalid', 'is-valid');
        });
    }

    /**
     * Setup real-time validation for a field
     * @param {HTMLInputElement} inputElement - Input element
     * @param {Array} rules - Validation rules
     */
    function setupFieldValidation(inputElement, rules) {
        const fieldName = inputElement.name;
        
        // Validate on blur
        inputElement.addEventListener('blur', function() {
            const value = this.value;
            const result = validateField(value, rules);
            
            if (!result.isValid) {
                displayFieldError(fieldName, result.error);
            } else {
                clearFieldError(fieldName);
            }
        });

        // Clear error on input
        inputElement.addEventListener('input', function() {
            clearFieldError(fieldName);
        });
    }

    /**
     * Check password strength
     * @param {string} password - Password to check
     * @returns {Object} - Strength result with level and message
     */
    function checkPasswordStrength(password) {
        let strength = 0;
        
        if (password.length >= 8) strength++;
        if (password.match(/[a-z]/)) strength++;
        if (password.match(/[A-Z]/)) strength++;
        if (password.match(/[0-9]/)) strength++;
        if (password.match(/[^a-zA-Z0-9]/)) strength++;
        
        const levels = {
            0: { level: 'weak', message: 'Very weak' },
            1: { level: 'weak', message: 'Weak' },
            2: { level: 'medium', message: 'Fair' },
            3: { level: 'medium', message: 'Good' },
            4: { level: 'strong', message: 'Strong' },
            5: { level: 'strong', message: 'Very strong' }
        };
        
        return levels[strength];
    }

    /**
     * Sanitize user input to prevent XSS
     * @param {string} input - Input to sanitize
     * @returns {string} - Sanitized input
     */
    function sanitizeInput(input) {
        const div = document.createElement('div');
        div.textContent = input;
        return div.innerHTML;
    }

    /**
     * Export validation functions
     */
    window.ValidationUtils = {
        validateField,
        validateForm,
        displayFieldError,
        clearFieldError,
        clearFormErrors,
        setupFieldValidation,
        checkPasswordStrength,
        sanitizeInput,
        VALIDATION_RULES,
        ERROR_MESSAGES
    };

})();
