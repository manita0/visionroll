function validatePassword(password) {
  const hasUppercase = /[A-Z]/.test(password);
  const hasSpecialChar = /[@#$%^&*!]/.test(password);
  const hasSpaces = /\s/.test(password);
  const validCharsOnly = /^[A-Za-z\d@#$%^&*!]+$/.test(password);
  
  if (password.length < 8) {
    showPasswordError('Password must be at least 8 characters');
    return false;
  } else if (!hasUppercase) {
    showPasswordError('Password must have at least 1 uppercase letter');
    return false;
  } else if (!hasSpecialChar) {
    showPasswordError('Password must have at least 1 special character (@#$%^&*!)');
    return false;
  } else if (hasSpaces) {
    showPasswordError('Password cannot contain spaces');
    return false;
  } else if (!validCharsOnly) {
    showPasswordError('Password can only contain letters, numbers, and special characters');
    return false;
  }
  
  return true;
}

function showPasswordError(message) {
  const errorElement = document.getElementById('passwordError');
  const inputElement = document.getElementById('newPassword');
  
  errorElement.textContent = message;
  errorElement.classList.add('show');
  inputElement.classList.add('error');
}

function validateIdentifier(id) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return id.length >= 3 || emailRegex.test(id);
}

function handleReset(e) {
  e.preventDefault();

  // Clear errors and messages
  document.querySelectorAll('.error-message').forEach(el => el.classList.remove('show'));
  document.querySelectorAll('.form-input').forEach(el => el.classList.remove('error'));
  document.getElementById('message').textContent = '';
  document.getElementById('message').className = 'message';

  const id = document.getElementById('identifier').value.trim();
  const pw = document.getElementById('newPassword').value;
  const confirm = document.getElementById('confirmPassword').value;

  let valid = true;

  if (!validateIdentifier(id)) {
    document.getElementById('identifierError').classList.add('show');
    document.getElementById('identifier').classList.add('error');
    valid = false;
  }

  if (!validatePassword(pw)) {
    valid = false;
  }

  if (pw !== confirm) {
    document.getElementById('confirmError').classList.add('show');
    document.getElementById('confirmPassword').classList.add('error');
    valid = false;
  }

  if (!valid) return;

  // Send request to backend
  fetch('/reset-password', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      identifier: id,
      newPassword: pw
    })
  })
  .then(response => response.json())
  .then(data => {
    const messageEl = document.getElementById('message');
    if (data.success) {
      messageEl.textContent = data.message;
      messageEl.className = 'message success';
      setTimeout(() => {
        window.location.href = '/login';
      }, 2000);
    } else {
      messageEl.textContent = data.message;
      messageEl.className = 'message error';
    }
  })
  .catch(error => {
    const messageEl = document.getElementById('message');
    messageEl.textContent = 'Error resetting password. Please try again.';
    messageEl.className = 'message error';
  });
}

function toggleNewPassword() {
  const input = document.getElementById('newPassword');
  const icon = input.nextElementSibling;
  
  if (input.type === 'password') {
    input.type = 'text';
    icon.classList.remove('fa-eye');
    icon.classList.add('fa-eye-slash');
  } else {
    input.type = 'password';
    icon.classList.remove('fa-eye-slash');
    icon.classList.add('fa-eye');
  }
}

function toggleConfirmPassword() {
  const input = document.getElementById('confirmPassword');
  const icon = input.nextElementSibling;
    
  if (input.type === 'password') {
    input.type = 'text';
    icon.classList.remove('fa-eye');
    icon.classList.add('fa-eye-slash');
  } else {
    input.type = 'password';
    icon.classList.remove('fa-eye-slash');
    icon.classList.add('fa-eye');
  }
}

