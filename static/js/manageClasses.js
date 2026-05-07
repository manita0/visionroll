function addClass() {
    document.getElementById('modalOverlay').style.display = 'flex';
}

function closeModal() {
    document.getElementById('modalOverlay').style.display = 'none';
    document.getElementById('addClassForm').reset();
    clearErrors();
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

function showEditError(fieldId, message) {
    const errorElement = document.getElementById(fieldId + 'Error');
    const inputElement = document.getElementById(fieldId);
    
    errorElement.textContent = message;
    errorElement.classList.add('show');
    inputElement.classList.add('error');
}

function clearEditErrors() {
    document.querySelectorAll('#editModalOverlay .error-message').forEach(el => {
        el.classList.remove('show');
        el.textContent = '';
    });
    document.querySelectorAll('#editModalOverlay .form-input, #editModalOverlay .form-select').forEach(el => {
        el.classList.remove('error');
    });
}

function handleSubmit(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const classData = {
        subjectName: formData.get('subjectName'),
        classLevel: formData.get('classLevel'),
        section: formData.get('section'),
        teacherId: formData.get('teacherId'),
        schedule: formData.get('schedule')
    };

    fetch('/admin/add-class', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(classData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            closeModal();
            location.reload();
        } else {
            showError('subjectName', data.message);
        }
    })
    .catch(error => {
        showError('subjectName', 'Error creating class. Please try again.');
    });
}

let currentEditClassId = null;

function editClass(classId) {
    currentEditClassId = classId;
    clearEditErrors();
    
    // Fetch class data
    fetch(`/admin/get-class/${classId}`)
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                // Fill form with class data
                document.getElementById('editSubjectName').value = data.class.subject_name;
                document.getElementById('editClassLevel').value = data.class.class_level || '';
                document.getElementById('editSection').value = data.class.section;
                document.getElementById('editTeacherId').value = data.class.teacher_id || '';
                document.getElementById('editSchedule').value = data.class.schedule || '';
                
                // Clear all checkboxes first
                document.querySelectorAll('input[name="students"]').forEach(checkbox => {
                    checkbox.checked = false;
                });
                
                // Check enrolled students
                data.enrolled_students.forEach(studentId => {
                    const checkbox = document.querySelector(`input[name="students"][value="${studentId}"]`);
                    if (checkbox) {
                        checkbox.checked = true;
                    }
                });
                
                // Show modal
                document.getElementById('studentSearchBox').value = '';
                filterStudentList();
                document.getElementById('editModalOverlay').style.display = 'flex';
            } else {
                showEditError('editSubjectName', 'Error loading class data');
            }
        })
        .catch(error => {
            showEditError('editSubjectName', 'Error loading class data');
        });
}

function closeEditModal() {
    document.getElementById('editModalOverlay').style.display = 'none';
    document.getElementById('editClassForm').reset();
    currentEditClassId = null;
}

function handleEditSubmit(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const classData = {
        classId: currentEditClassId,
        subjectName: formData.get('subjectName'),
        classLevel: formData.get('classLevel'),
        section: formData.get('section'),
        teacherId: formData.get('teacherId'),
        schedule: formData.get('schedule')
    };
    
    // Get selected students
    const selectedStudents = [];
    document.querySelectorAll('input[name="students"]:checked').forEach(checkbox => {
        selectedStudents.push(parseInt(checkbox.value));
    });
    
    // Update class details
    fetch('/admin/edit-class', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(classData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            // Update enrollments
            return fetch('/admin/update-class-enrollments', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    classId: currentEditClassId,
                    studentIds: selectedStudents
                })
            });
        } else {
            showEditError('editSubjectName', data.message);
            throw new Error(data.message);
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            closeEditModal();
            location.reload();
        } else {
            showEditError('editSubjectName', 'Error: ' + data.message);
        }
    })
    .catch(error => {
        showEditError('editSubjectName', error.message || 'Error updating class');
    });
}

function filterStudentList() {
    const term = document.getElementById('studentSearchBox').value.toLowerCase();
    document.querySelectorAll('#studentsCheckboxList .student-checkbox').forEach(label => {
        const name = label.dataset.name || '';
        const username = label.dataset.username || '';
        label.style.display = (name.includes(term) || username.includes(term)) ? '' : 'none';
    });
}


function deleteClass(classId, className) {
    if (confirm(`Are you sure you want to delete ${className}?`)) {
        fetch('/admin/delete-class', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ classId: classId })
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
            alert('Error deleting class. Please try again.');
        });
    }
}

function filterClasses() {
    const searchTerm = event.target.value.toLowerCase();
    const cards = document.querySelectorAll('.class-card');

    cards.forEach(card => {
        const className = card.querySelector('.class-info h3').textContent.toLowerCase();
        const section = card.querySelector('.class-section').textContent.toLowerCase();
        const teacher = card.querySelector('.detail-item span').textContent.toLowerCase();

        if (className.includes(searchTerm) || section.includes(searchTerm) || teacher.includes(searchTerm)) {
            card.style.display = '';
        } else {
            card.style.display = 'none';
        }
    });
}

// Set active nav item for manage classes page
document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('nav-classes').classList.add('active');
    
    // Add event listeners for edit buttons
    document.addEventListener('click', function(e) {
        if (e.target.closest('.action-btn.edit')) {
            const button = e.target.closest('.action-btn.edit');
            const classId = button.getAttribute('data-class-id');
            editClass(classId);
        }
        
        if (e.target.closest('.action-btn.delete')) {
            const button = e.target.closest('.action-btn.delete');
            const classId = button.getAttribute('data-class-id');
            const className = button.getAttribute('data-class-name');
            deleteClass(classId, className);
        }
    });
});