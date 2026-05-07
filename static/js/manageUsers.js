

function addUser() {
    document.getElementById('modalOverlay').style.display = 'flex';
}

function closeModal() {
    document.getElementById('modalOverlay').style.display = 'none';
    document.getElementById('addUserForm').reset();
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

function showError(fieldId, message) {
    const errorElement = document.getElementById(fieldId + 'Error');
    const inputElement = document.querySelector(`[name="${fieldId}"]`);
    
    errorElement.textContent = message;
    errorElement.classList.add('show');
    inputElement.classList.add('error');
}

function validateForm(userData) {
    clearErrors();
    let isValid = true;

    // Full name validation (3-25 characters, only alphabets and spaces)
    const fullNameRegex = /^[a-zA-Z\s]+$/;
    if (userData.fullName.length < 3 || userData.fullName.length > 25) {
        showError('fullName', 'Full name must be between 3 and 25 characters');
        isValid = false;
    } else if (!fullNameRegex.test(userData.fullName)) {
        showError('fullName', 'Full name can only contain letters and spaces');
        isValid = false;
    }

    // Username validation (4+ letters, max 20 chars, letters + numbers)
    const letterCount = (userData.username.match(/[a-zA-Z]/g) || []).length;
    const usernameRegex = /^[a-zA-Z0-9]+$/;
    
    if (userData.username.length > 20) {
        showError('username', 'Username must be maximum 20 characters');
        isValid = false;
    } else if (letterCount < 3) {
        showError('username', 'Username must have at least 3 letters');
        isValid = false;
    } else if (!usernameRegex.test(userData.username)) {
        showError('username', 'Username can only contain letters and numbers');
        isValid = false;
    }

    // Email validation (only .edu.np domain for school)
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.edu\.np$/;
    if (!emailRegex.test(userData.email)) {
        showError('email', 'Please enter a valid school email (e.g., user@schoolname.edu.np)');
        isValid = false;
    }

    // Password validation (8+ chars, 1 uppercase, at least 1 special char, no spaces)
    const hasUppercase = /[A-Z]/.test(userData.password);
    const hasSpecialChar = /[@#$%^&*!]/.test(userData.password);
    const hasSpaces = /\s/.test(userData.password);
    const validCharsOnly = /^[A-Za-z\d@#$%^&*!]+$/.test(userData.password);
    
    if (userData.password.length < 8) {
        showError('password', 'Password must be at least 8 characters');
        isValid = false;
    } else if (!hasUppercase) {
        showError('password', 'Password must have at least 1 uppercase letter');
        isValid = false;
    } else if (!hasSpecialChar) {
        showError('password', 'Password must have at least 1 special character (@#$%^&*!)');
        isValid = false;
    } else if (hasSpaces) {
        showError('password', 'Password cannot contain spaces');
        isValid = false;
    } else if (!validCharsOnly) {
        showError('password', 'Password can only contain letters, numbers, and special characters');
        isValid = false;
    }

    return isValid;
}

function handleSubmit(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const userData = {
        fullName: formData.get('fullName'),
        username: formData.get('username'),
        email: formData.get('email'),
        role: formData.get('role'),
        password: formData.get('password')
    };

    if (!validateForm(userData)) {
        return;
    }

    fetch('/admin/add-user', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            closeModal();
            location.reload();
        } else {
            if (data.message.includes('Username')) {
                showError('username', data.message);
            } else if (data.message.includes('Email')) {
                showError('email', data.message);
            } else {
                showError('email', data.message);
            }
        }
    })
    .catch(error => {
        showError('email', 'Error creating user. Please try again.');
    });
}



function deleteUser(userId, userName) {
    if (confirm(`Are you sure you want to delete ${userName}?`)) {
        fetch('/admin/delete-user', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ userId: userId })
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                location.reload();
            } else {
                alert('Error: ' + data.message);
            }
        })
        .catch(error => {
            alert('Error deleting user. Please try again.');
        });
    }
}

function switchTab(tab) {
    // Update active tab
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    event.target.classList.add('active');

    // Filter table rows
    const rows = document.querySelectorAll('#usersTableBody tr');
    let visibleCount = 0;

    rows.forEach(row => {
        const role = row.getAttribute('data-role');
        if (tab === 'all' || 
            (tab === 'students' && role === 'student') ||
            (tab === 'teachers' && role === 'teacher') ||
            (tab === 'admins' && (role === 'admin' || role === 'superadmin'))) {
            row.style.display = '';
            visibleCount++;
        } else {
            row.style.display = 'none';
        }
    });

    // Update count
    document.getElementById('userCount').textContent = `${visibleCount} users found`;

    // Update section title
    const titles = {
        'all': 'All Users',
        'students': 'Students',
        'teachers': 'Teachers',
        'admins': 'Admins'
    };
    document.querySelector('.section-title').textContent = titles[tab];
}

function filterUsers() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase().trim();
    const roleFilter = document.getElementById('roleFilter').value;
    const rows = document.querySelectorAll('#usersTableBody tr');
    let visibleCount = 0;

    rows.forEach(row => {
        const name = row.querySelector('.user-name').textContent.toLowerCase();
        const username = row.querySelector('.user-username').textContent.toLowerCase();
        const email = row.querySelector('.user-email').textContent.toLowerCase();
        const role = row.getAttribute('data-role');

        // If search is empty, show all users (only filter by role)
        const matchesSearch = searchTerm === '' || 
                            name.includes(searchTerm) || 
                            username.includes(searchTerm) || 
                            email.includes(searchTerm);
        const matchesRole = roleFilter === 'all' || role === roleFilter || (roleFilter === 'admin' && role === 'superadmin');

        if (matchesSearch && matchesRole) {
            row.style.display = '';
            visibleCount++;
        } else {
            row.style.display = 'none';
        }
    });

    document.getElementById('userCount').textContent = `${visibleCount} users found`;
}

function toggleAddPassword() {
    const passwordField = document.getElementById('addPasswordField');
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

// Set active nav item for manage users page
document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('nav-users').classList.add('active');
    
    // Add event listeners for edit buttons
    document.querySelectorAll('.action-btn.edit').forEach(button => {
        button.addEventListener('click', function() {
            const userId = this.dataset.userId;
            const fullName = this.dataset.fullName;
            const username = this.dataset.username;
            const email = this.dataset.email;
            const role = this.dataset.role;
            openEditModal(userId, fullName, username, email, role);
        });
    });
    
    // Add event listeners for password buttons
    document.querySelectorAll('.action-btn.password').forEach(button => {
        button.addEventListener('click', function() {
            const userId = this.dataset.userId;
            const fullName = this.dataset.fullName;
            openPasswordModal(userId, fullName);
        });
    });
    
    // Add event listeners for delete buttons
    document.querySelectorAll('.action-btn.delete').forEach(button => {
        button.addEventListener('click', function() {
            const userId = this.dataset.userId;
            const fullName = this.dataset.fullName;
            deleteUser(userId, fullName);
        });
    });
});