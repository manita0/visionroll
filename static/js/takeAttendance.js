let video = document.getElementById('video');
let canvas = document.getElementById('canvas');
let ctx = canvas.getContext('2d');
let stream = null;
let selectedClassId = null;
let recognitionInterval = null;
let attendanceData = {};

document.getElementById('classSelect').addEventListener('change', function() {
    selectedClassId = this.value;
    document.getElementById('startBtn').disabled = !selectedClassId;
    
    if (selectedClassId) {
        loadStudents();
    }
});

async function loadStudents() {
    try {
        const response = await fetch(`/teacher/get-class-students/${selectedClassId}`);
        const result = await response.json();
        
        if (result.success) {
            attendanceData = {};
            const studentList = document.getElementById('studentList');
            studentList.innerHTML = '';
            
            result.students.forEach(student => {
                attendanceData[student.id] = {
                    name: student.full_name,
                    status: 'absent',
                    hasFace: student.has_face,
                    manually_edited: false
                };
                
                const item = document.createElement('div');
                item.className = 'student-item absent';
                item.id = `student-${student.id}`;
                item.style.cursor = 'pointer';
                item.title = 'Click to manually toggle attendance';
                item.innerHTML = `
                    <span>${student.full_name}</span>
                    <span class="status-badge">Absent</span>
                `;
                item.addEventListener('click', () => manualToggle(student.id));
                studentList.appendChild(item);
            });
        }
    } catch (err) {
        alert('Failed to load students: ' + err.message);
    }
}

document.getElementById('startBtn').addEventListener('click', async function() {
    try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
        video.srcObject = stream;
        
        document.getElementById('startBtn').disabled = true;
        document.getElementById('stopBtn').disabled = false;
        document.getElementById('statusText').textContent = 'Scanning for faces...';
        
        // Start face recognition every 2 seconds
        recognitionInterval = setInterval(recognizeFaces, 2000);
    } catch (err) {
        alert('Camera access denied: ' + err.message);
    }
});

document.getElementById('stopBtn').addEventListener('click', function() {
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        video.srcObject = null;
    }
    
    if (recognitionInterval) {
        clearInterval(recognitionInterval);
    }
    
    document.getElementById('startBtn').disabled = false;
    document.getElementById('stopBtn').disabled = true;
    document.getElementById('saveBtn').disabled = false;
    document.getElementById('statusText').textContent = 'Stopped. Review and save attendance.';
});

async function recognizeFaces() {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);
    
    const imageData = canvas.toDataURL('image/jpeg');
    
    try {
        const response = await fetch('/teacher/recognize-face', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                classId: selectedClassId,
                image: imageData
            })
        });
        
        const result = await response.json();
        
        if (result.success && result.studentId) {
            markPresent(result.studentId, result.confidence);
        }
    } catch (err) {
        console.error('Recognition error:', err);
    }
}

function markPresent(studentId, confidence) {
    if (attendanceData[studentId] && attendanceData[studentId].status === 'absent') {
        attendanceData[studentId].status = 'present';
        attendanceData[studentId].confidence = confidence;
        attendanceData[studentId].manually_edited = false;
        
        const item = document.getElementById(`student-${studentId}`);
        item.className = 'student-item present';
        item.querySelector('.status-badge').textContent = 'Present';
        
        document.getElementById('statusText').textContent = `Recognized: ${attendanceData[studentId].name}`;
    }
}

function manualToggle(studentId) {
    const data = attendanceData[studentId];
    if (!data) return;

    data.status = data.status === 'present' ? 'absent' : 'present';
    data.manually_edited = true;
    if (data.status === 'present') data.confidence = null;

    const item = document.getElementById(`student-${studentId}`);
    item.className = `student-item ${data.status}`;
    item.querySelector('.status-badge').textContent =
        data.status === 'present' ? 'Present' : 'Absent';
}

document.getElementById('saveBtn').addEventListener('click', async function() {
    if (!confirm('Save attendance for this session?')) {
        return;
    }
    
    document.getElementById('saveBtn').disabled = true;
    document.getElementById('saveBtn').innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
    
    try {
        const response = await fetch('/teacher/save-attendance', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                classId: selectedClassId,
                attendance: attendanceData
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert('Attendance saved successfully!');
            location.reload();
        } else {
            alert('Error: ' + result.message);
            document.getElementById('saveBtn').disabled = false;
            document.getElementById('saveBtn').innerHTML = '<i class="fas fa-save"></i> Save Attendance';
        }
    } catch (err) {
        alert('Failed to save: ' + err.message);
        document.getElementById('saveBtn').disabled = false;
        document.getElementById('saveBtn').innerHTML = '<i class="fas fa-save"></i> Save Attendance';
    }
});
