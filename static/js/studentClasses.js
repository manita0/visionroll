async function loadClasses() {
    const classesGrid = document.getElementById('classesGrid');
    
    try {
        const response = await fetch('/student/get-my-classes');
        const result = await response.json();
        
        if (result.success && result.classes.length > 0) {
            classesGrid.innerHTML = result.classes.map(cls => `
                <div class="class-card">
                    <div class="class-header">
                        <div class="class-info">
                            <h3>${cls.subject_name}</h3>
                            <p>Class ${cls.class_level} - Section ${cls.section}</p>
                        </div>
                        <div class="attendance-badge ${getAttendanceClass(cls.attendance_percentage)}">
                            ${cls.attendance_percentage}%
                        </div>
                    </div>
                    
                    <div class="class-details">
                        <div class="detail-item">
                            <i class="fa-solid fa-user-tie"></i>
                            <span>${cls.teacher_name}</span>
                        </div>
                        <div class="detail-item">
                            <i class="fa-solid fa-clock"></i>
                            <span>${cls.schedule || 'No schedule set'}</span>
                        </div>
                    </div>
                    
                    <div class="class-stats">
                        <div class="stat-item">
                            <span class="stat-label">Total Sessions</span>
                            <span class="stat-value">${cls.total_sessions}</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">Present</span>
                            <span class="stat-value present">${cls.present_count}</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">Absent</span>
                            <span class="stat-value absent">${cls.absent_count}</span>
                        </div>
                    </div>
                </div>
            `).join('');
        } else {
            classesGrid.innerHTML = `
                <div class="no-classes">
                    <div class="no-classes-icon">
                        <i class="fa-solid fa-book"></i>
                    </div>
                    <h3>No Classes Enrolled</h3>
                    <p>You are not enrolled in any classes yet</p>
                </div>
            `;
        }
    } catch (err) {
        classesGrid.innerHTML = '<div class="no-classes"><p>Error loading classes</p></div>';
    }
}

function getAttendanceClass(percentage) {
    if (percentage >= 75) return 'good';
    if (percentage >= 50) return 'average';
    return 'low';
}

loadClasses();
