async function loadDashboard() {
    try {
        const response = await fetch('/student/get-attendance-data');
        const result = await response.json();
        
        if (result.success) {
            // Update stats
            document.getElementById('totalClasses').textContent = result.stats.total_classes;
            document.getElementById('attendanceRate').textContent = result.stats.attendance_rate + '%';
            document.getElementById('totalPresent').textContent = result.stats.total_present;
            
            // Load recent attendance
            const recentDiv = document.getElementById('recentAttendance');
            if (result.recent.length > 0) {
                recentDiv.innerHTML = result.recent.map(record => `
                    <div class="attendance-item">
                        <div class="attendance-info">
                            <h4>${record.subject_name}</h4>
                            <p>Class ${record.class_level} - Section ${record.section}</p>
                        </div>
                        <div class="attendance-status ${record.status}">
                            <i class="fa-solid fa-${record.status === 'present' ? 'check' : 'times'}"></i>
                            ${record.status === 'present' ? 'Present' : 'Absent'}
                        </div>
                        <div class="attendance-date">${formatDate(record.session_date)}</div>
                    </div>
                `).join('');
            } else {
                recentDiv.innerHTML = '<div class="no-records"><p>No attendance records yet</p></div>';
            }
            
            // Load class list
            const classList = document.getElementById('classList');
            if (result.classes.length > 0) {
                classList.innerHTML = result.classes.map(cls => `
                    <div class="class-item">
                        <div class="class-info">
                            <h4>${cls.subject_name}</h4>
                            <p>${cls.teacher_name} • ${cls.schedule || 'No schedule'}</p>
                        </div>
                        <div class="class-attendance">${cls.attendance_percentage}%</div>
                    </div>
                `).join('');
            } else {
                classList.innerHTML = '<div class="no-records"><p>Not enrolled in any classes</p></div>';
            }
        }
    } catch (err) {
        console.error('Error loading dashboard:', err);
    }
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (date.toDateString() === today.toDateString()) {
        return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
        return 'Yesterday';
    } else {
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
}

loadDashboard();
