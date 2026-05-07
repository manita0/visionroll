let currentEditUserId = null;

function openEditModal(userId, fullName, username, email, role) {
    currentEditUserId = userId;
    
    // Pre-fill form with existing data
    document.getElementById('editFullName').value = fullName;
    document.getElementById('editUsername').value = username;
    document.getElementById('editEmail').value = email;
    document.getElementById('editRole').value = role;
    
    // Clear any previous errors
    clearEditErrors();
    
    // Show modal
    document.getElementById('editModalOverlay').style.display = 'flex';
}

function closeEditModal() {
    document.getElementById('editModalOverlay').style.display = 'none';
    document.getElementById('editUserForm').reset();
    clearEditErrors();
    currentEditUserId = null;
}

function clearEditErrors() {
    document.querySelectorAll('.edit-error-message').forEach(el => {
        el.classList.remove('show');
        el.textContent = '';
    });
    document.querySelectorAll('.edit-form-input').forEach(el => {
        el.classList.remove('error');
    });
}

function showEditError(fieldId, message) {
    const errorElement = document.getElementById(fieldId + 'EditError');
    const inputElement = document.getElementById('edit' + fieldId.charAt(0).toUpperCase() + fieldId.slice(1));
    
    errorElement.textContent = message;
    errorElement.classList.add('show');
    inputElement.classList.add('error');
}

function validateEditForm(userData) {
    clearEditErrors();
    let isValid = true;

    // Full name validation (3-25 characters, only alphabets and spaces)
    const fullNameRegex = /^[a-zA-Z\s]+$/;
    if (userData.fullName.length < 3 || userData.fullName.length > 25) {
        showEditError('fullName', 'Full name must be between 3 and 25 characters');
        isValid = false;
    } else if (!fullNameRegex.test(userData.fullName)) {
        showEditError('fullName', 'Full name can only contain letters and spaces');
        isValid = false;
    }

    // Username validation (4+ letters, max 20 chars, letters + numbers)
    const letterCount = (userData.username.match(/[a-zA-Z]/g) || []).length;
    const usernameRegex = /^[a-zA-Z0-9]+$/;
    
    if (userData.username.length > 20) {
        showEditError('username', 'Username must be maximum 20 characters');
        isValid = false;
    } else if (letterCount < 3) {
        showEditError('username', 'Username must have at least 3 letters');
        isValid = false;
    } else if (!usernameRegex.test(userData.username)) {
        showEditError('username', 'Username can only contain letters and numbers');
        isValid = false;
    }

    // Email validation (only .edu.np domain for school)
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.edu\.np$/;
    if (!emailRegex.test(userData.email)) {
        showEditError('email', 'Please enter a valid school email (e.g., user@schoolname.edu.np)');
        isValid = false;
    }



    return isValid;
}

function handleEditSubmit(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const userData = {
        id: currentEditUserId,
        fullName: formData.get('fullName'),
        username: formData.get('username'),
        email: formData.get('email'),
        role: formData.get('role')
    };

    if (!validateEditForm(userData)) {
        return;
    }

    fetch('/admin/edit-user', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            closeEditModal();
            location.reload();
        } else {
            if (data.message.includes('Username')) {
                showEditError('username', data.message);
            } else if (data.message.includes('Email')) {
                showEditError('email', data.message);
            } else {
                showEditError('email', data.message);
            }
        }
    })
    .catch(error => {
        showEditError('email', 'Error updating user. Please try again.');
    });
}