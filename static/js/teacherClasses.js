async function viewStudents(classId) {
    try {
        const response = await fetch(`/teacher/get-class-students/${classId}`);
        const result = await response.json();
        
        if (result.success && result.students.length > 0) {
            const studentsList = result.students.map(student => 
                `<div class="student-item">
                    <span>${student.full_name}</span>
                    <span class="student-username">${student.username}</span>
                </div>`
            ).join('');
            
            const modal = document.createElement('div');
            modal.className = 'modal-overlay';
            modal.innerHTML = `
                <div class="modal">
                    <div class="modal-header">
                        <h2 class="modal-title">Class Students</h2>
                        <button class="close-btn" onclick="this.closest('.modal-overlay').remove()">&times;</button>
                    </div>
                    <div class="modal-body">
                        <div class="students-list">
                            ${studentsList}
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button class="btn btn-cancel" onclick="this.closest('.modal-overlay').remove()">Close</button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
            modal.style.display = 'flex';
        } else {
            alert('No students enrolled in this class');
        }
    } catch (err) {
        alert('Error loading students: ' + err.message);
    }
}
