let currentClassId = '';

async function loadClasses() {
    try {
        const response = await fetch('/student/get-enrolled-classes');
        const result = await response.json();
        
        if (result.success) {
            const classFilter = document.getElementById('classFilter');
            result.classes.forEach(cls => {
                const option = document.createElement('option');
                option.value = cls.id;
                option.textContent = `${cls.subject_name} - Class ${cls.class_level} (${cls.section})`;
                classFilter.appendChild(option);
            });
        }
    } catch (err) {
        console.error('Error loading classes:', err);
    }
}

document.getElementById('classFilter').addEventListener('change', function() {
    currentClassId = this.value;
    loadAttendance();
});

async function loadAttendance() {
    const recordsList = document.getElementById('recordsList');
    
    try {
        const url = currentClassId 
            ? `/student/get-my-attendance?classId=${currentClassId}`
            : '/student/get-my-attendance';
        
        const response = await fetch(url);
        const result = await response.json();
        
        if (result.success) {
            // Update summary
            document.getElementById('totalPresent').textContent = result.summary.present;
            document.getElementById('totalAbsent').textContent = result.summary.absent;
            document.getElementById('attendanceRate').textContent = result.summary.rate + '%';
            
            // Display records
            if (result.records.length > 0) {
                recordsList.innerHTML = result.records.map(record => `
                    <div class="record-card ${record.status}">
                        <div class="record-header">
                            <div class="record-info">
                                <h4>${record.subject_name}</h4>
                                <p>Class ${record.class_level} - Section ${record.section}</p>
                            </div>
                            <div class="record-status ${record.status}">
                                <i class="fa-solid fa-${record.status === 'present' ? 'check' : 'times'}"></i>
                                ${record.status === 'present' ? 'Present' : 'Absent'}
                            </div>
                        </div>
                        <div class="record-date">
                            <i class="fa-solid fa-calendar"></i>
                            ${formatDate(record.session_date)}
                            ${record.session_time ? `at ${record.session_time}` : ''}
                        </div>
                    </div>
                `).join('');
            } else {
                recordsList.innerHTML = '<div class="no-records"><p>No attendance records found</p></div>';
            }
        }
    } catch (err) {
        recordsList.innerHTML = '<div class="no-records"><p>Error loading attendance</p></div>';
    }
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    });
}

loadClasses();
loadAttendance();
