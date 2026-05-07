function validateEmail(email) {
  // Email validation (only .edu.np domain for school)
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.edu\.np$/;
  return emailRegex.test(email);
}

function validateUsername(username) {
  // Username validation (4+ letters, max 20 chars, letters + numbers)
  const letterCount = (username.match(/[a-zA-Z]/g) || []).length;
  const usernameRegex = /^[a-zA-Z0-9]+$/;
  
  if (username.length > 20) {
    return 'Username must be maximum 20 characters';
  } else if (letterCount < 3) {
    return 'Username must have at least 3 letters';
  } else if (!usernameRegex.test(username)) {
    return 'Username can only contain letters and numbers';
  }
  return null;
}

function validateFullName(fullName) {
  // Full name validation (3-25 characters, only alphabets and spaces)
  const fullNameRegex = /^[a-zA-Z\s]+$/;
  if (fullName.length < 3 || fullName.length > 25) {
    return 'Full name must be between 3 and 25 characters';
  } else if (!fullNameRegex.test(fullName)) {
    return 'Full name can only contain letters and spaces';
  }
  return null;
}

function validatePassword(password) {
  // Password validation (8+ chars, 1 uppercase, at least 1 special char, no spaces)
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecialChar = /[@#$%^&*!]/.test(password);
  const hasSpaces = /\s/.test(password);
  const validCharsOnly = /^[A-Za-z\d@#$%^&*!]+$/.test(password);
  
  if (password.length < 8) {
    return 'Password must be at least 8 characters';
  } else if (!hasUppercase) {
    return 'Password must have at least 1 uppercase letter';
  } else if (!hasSpecialChar) {
    return 'Password must have at least 1 special character (@#$%^&*!)';
  } else if (hasSpaces) {
    return 'Password cannot contain spaces';
  } else if (!validCharsOnly) {
    return 'Password can only contain letters, numbers, and special characters';
  }
  
  return null;
}

function validateRegistrationKey(key) {
  return key.trim().length > 0;
}

function showError(fieldName, message) {
  const errorDiv = document.getElementById(fieldName + 'Error');
  const inputElement = document.querySelector(`input[name="${fieldName}"]`);
  
  if (errorDiv) {
    errorDiv.textContent = message;
    errorDiv.classList.add('show');
  }
  if (inputElement) {
    inputElement.classList.add('error');
  }
}

function clearErrors() {
  document.querySelectorAll('.error-message').forEach(el => {
    el.classList.remove('show');
    el.textContent = '';
  });
  document.querySelectorAll('.form-input').forEach(el => {
    el.classList.remove('error');
  });
}

// Real-time validation
document.addEventListener('DOMContentLoaded', function() {
  const form = document.getElementById('registerForm');
  const fullName = document.querySelector('input[name="fullName"]');
  const email = document.querySelector('input[name="email"]');
  const username = document.querySelector('input[name="username"]');
  const password = document.querySelector('input[name="password"]');
  const confirmPassword = document.querySelector('input[name="confirmPassword"]');
  const registrationKey = document.querySelector('input[name="registrationKey"]');

  // Validate on form submit
  form.addEventListener('submit', function(e) {
    e.preventDefault();
    clearErrors();
    
    let isValid = true;

    // Full name validation
    const fullNameError = validateFullName(fullName.value.trim());
    if (fullNameError) {
      showError('fullName', fullNameError);
      isValid = false;
    }

    // Email validation
    if (!validateEmail(email.value)) {
      showError('email', 'Please enter a valid school email (e.g., user@schoolname.edu.np)');
      isValid = false;
    }

    // Username validation
    const usernameError = validateUsername(username.value);
    if (usernameError) {
      showError('username', usernameError);
      isValid = false;
    }

    // Password validation
    const passwordError = validatePassword(password.value);
    if (passwordError) {
      showError('password', passwordError);
      isValid = false;
    }

    // Confirm password validation
    if (password.value !== confirmPassword.value) {
      showError('confirmPassword', 'Passwords do not match');
      isValid = false;
    }

    // Registration key validation
    if (!validateRegistrationKey(registrationKey.value)) {
      showError('registrationKey', 'Please enter the admin registration key');
      isValid = false;
    }

    // If all validations pass, submit via AJAX
    if (isValid) {
      const submitButton = form.querySelector('button[type="submit"]');
      submitButton.disabled = true;

      // Submit form data via AJAX
      fetch(form.action, {
        method: 'POST',
        body: new FormData(form)
      })
      .then(response => response.text())
      .then(html => {
        // Check if registration was successful (redirects to login)
        if (html.includes('Sign in to your account')) {
          // Success - redirect to login
          window.location.href = '/login';
        } else {
          // Error - parse and show error message
          const parser = new DOMParser();
          const doc = parser.parseFromString(html, 'text/html');
          const errorMsg = doc.querySelector('.error-message.show');
          
          if (errorMsg) {
            const errorText = errorMsg.textContent.trim();
            
            // Show error in appropriate field
            if (errorText.includes('Username')) {
              showError('username', errorText);
            } else if (errorText.includes('Email')) {
              showError('email', errorText);
            } else if (errorText.includes('key')) {
              showError('registrationKey', errorText);
            } else {
              showError('registrationKey', errorText);
            }
          }
          
          submitButton.disabled = false;
        }
      })
      .catch(error => {
        showError('registrationKey', 'Registration failed. Please try again.');
        submitButton.disabled = false;
      });
    }
  });

  // Real-time feedback on blur
  fullName.addEventListener('blur', function() {
    const error = validateFullName(this.value.trim());
    if (this.value && error) {
      this.classList.add('error');
    } else {
      this.classList.remove('error');
    }
  });

  email.addEventListener('blur', function() {
    if (this.value && !validateEmail(this.value)) {
      this.classList.add('error');
    } else {
      this.classList.remove('error');
    }
  });

  username.addEventListener('blur', function() {
    const error = validateUsername(this.value);
    if (this.value && error) {
      this.classList.add('error');
    } else {
      this.classList.remove('error');
    }
  });

  password.addEventListener('blur', function() {
    const error = validatePassword(this.value);
    if (this.value && error) {
      this.classList.add('error');
    } else {
      this.classList.remove('error');
    }
  });

  confirmPassword.addEventListener('blur', function() {
    if (this.value && this.value !== password.value) {
      this.classList.add('error');
    } else {
      this.classList.remove('error');
    }
  });
});

function toggleRegisterPassword() {
  const passwordField = document.getElementById('registerPassword');
  const toggleIcon = passwordField.nextElementSibling;
  
  if (passwordField.type === 'password') {
    passwordField.type = 'text';
    toggleIcon.classList.remove('fa-eye');
    toggleIcon.classList.add('fa-eye-slash');
  } else {
    passwordField.type = 'password';
    toggleIcon.classList.remove('fa-eye-slash');
    toggleIcon.classList.add('fa-eye');
  }
}

function toggleRegisterConfirmPassword() {
  const passwordField = document.getElementById('registerConfirmPassword');
  const toggleIcon = passwordField.nextElementSibling;
  
  if (passwordField.type === 'password') {
    passwordField.type = 'text';
    toggleIcon.classList.remove('fa-eye');
    toggleIcon.classList.add('fa-eye-slash');
  } else {
    passwordField.type = 'password';
    toggleIcon.classList.remove('fa-eye-slash');
    toggleIcon.classList.add('fa-eye');
  }
}
