let currentClassId = '';

document.getElementById('classFilter').addEventListener('change', function() {
    currentClassId = this.value;
    loadSessions();
});

async function loadSessions() {
    const sessionsList = document.getElementById('sessionsList');
    
    try {
        const url = currentClassId 
            ? `/admin/get-all-attendance?classId=${currentClassId}`
            : '/admin/get-all-attendance';
        
        const response = await fetch(url);
        const result = await response.json();
        
        if (result.success && result.sessions.length > 0) {
            sessionsList.innerHTML = result.sessions.map(session => `
                <div class="session-card">
                    <div class="session-header">
                        <div class="session-info">
                            <h4>${session.subject_name} - Class ${session.class_level} (${session.section})</h4>
                            <p>${formatDate(session.session_date)} • Teacher: ${session.teacher_name}</p>
                        </div>
                        <div class="session-stats">
                            <span class="stat present">${session.present_count} Present</span>
                            <span class="stat absent">${session.absent_count} Absent</span>
                        </div>
                    </div>
                    <button class="view-details-btn" onclick="viewDetails(${session.id})">
                        <i class="fas fa-eye"></i> View Details
                    </button>
                </div>
            `).join('');
        } else {
            sessionsList.innerHTML = '<div class="no-records"><p>No attendance records found</p></div>';
        }
    } catch (err) {
        sessionsList.innerHTML = '<div class="no-records"><p>Error loading sessions</p></div>';
    }
}

async function viewDetails(sessionId) {
    try {
        const response = await fetch(`/admin/get-session-details/${sessionId}`);
        const result = await response.json();
        
        if (result.success) {
            const session = result.session;
            const records = result.records;
            
            document.getElementById('modalTitle').textContent = 
                `${session.subject_name} - ${formatDate(session.session_date)}`;
            
            document.getElementById('sessionDetails').innerHTML = `
                <div class="session-summary">
                    <p><strong>Class:</strong> ${session.class_level} - ${session.section}</p>
                    <p><strong>Teacher:</strong> ${session.teacher_name}</p>
                    <p><strong>Total Students:</strong> ${session.total_students}</p>
                    <p><strong>Present:</strong> ${session.present_count}</p>
                    <p><strong>Absent:</strong> ${session.absent_count}</p>
                </div>
                <h4 style="margin-top: 20px; margin-bottom: 10px;">Student List</h4>
                <div class="students-list">
                    ${records.map(record => `
                        <div class="student-item ${record.status}">
                            <span>${record.full_name}</span>
                            <span class="status-badge">${record.status === 'present' ? 'Present' : 'Absent'}</span>
                        </div>
                    `).join('')}
                </div>
            `;
            
            document.getElementById('detailsModal').style.display = 'flex';
        }
    } catch (err) {
        alert('Error loading details: ' + err.message);
    }
}

function closeModal() {
    document.getElementById('detailsModal').style.display = 'none';
}


function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

loadSessions();
