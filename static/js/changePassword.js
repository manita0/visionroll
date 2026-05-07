let currentPasswordUserId = null;

function openPasswordModal(userId, fullName) {
    currentPasswordUserId = userId;
    document.getElementById('passwordModalOverlay').style.display = 'flex';
    document.getElementById('changePasswordForm').reset();
    clearPasswordErrors();
}

function closePasswordModal() {
    document.getElementById('passwordModalOverlay').style.display = 'none';
    document.getElementById('changePasswordForm').reset();
    currentPasswordUserId = null;
    clearPasswordErrors();
}

function clearPasswordErrors() {
    document.querySelectorAll('#passwordModalOverlay .error-message').forEach(el => {
        el.classList.remove('show');
        el.textContent = '';
    });
    document.querySelectorAll('#passwordModalOverlay .form-input').forEach(el => {
        el.classList.remove('error');
    });
}

function showPasswordError(fieldId, message) {
    const errorElement = document.getElementById(fieldId + 'Error');
    const inputElement = document.getElementById(fieldId);
    
    errorElement.textContent = message;
    errorElement.classList.add('show');
    inputElement.classList.add('error');
}

function handlePasswordSubmit(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const newPassword = formData.get('newPassword');
    const confirmPassword = formData.get('confirmPassword');
    
    clearPasswordErrors();
    
    if (newPassword !== confirmPassword) {
        showPasswordError('confirmPassword', 'Passwords do not match');
        return;
    }
    
    if (newPassword.length < 6) {
        showPasswordError('newPassword', 'Password must be at least 6 characters');
        return;
    }
    
    fetch('/admin/change-password', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            userId: currentPasswordUserId,
            newPassword: newPassword
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            closePasswordModal();
            alert('Password changed successfully');
        } else {
            showPasswordError('newPassword', data.message);
        }
    })
    .catch(error => {
        showPasswordError('newPassword', 'Error changing password. Please try again.');
    });
}

function toggleNewPassword() {
    const passwordField = document.getElementById('newPassword');
    const icon = event.target;
    
    if (passwordField.type === 'password') {
        passwordField.type = 'text';
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash');
    } else {
        passwordField.type = 'password';
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye');
    }
}

function toggleConfirmPassword() {
    const passwordField = document.getElementById('confirmPassword');
    const icon = event.target;
    
    if (passwordField.type === 'password') {
        passwordField.type = 'text';
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash');
    } else {
        passwordField.type = 'password';
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye');
    }
}

document.addEventListener('DOMContentLoaded', function() {
    document.addEventListener('click', function(e) {
        if (e.target.closest('.action-btn.password')) {
            const button = e.target.closest('.action-btn.password');
            const userId = button.getAttribute('data-user-id');
            const fullName = button.getAttribute('data-full-name');
            openPasswordModal(userId, fullName);
        }
    });
});
