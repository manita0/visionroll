let video = document.getElementById('video');
let canvas = document.getElementById('canvas');
let ctx = canvas.getContext('2d');
let stream = null;
let capturedImages = [];
let selectedStudentId = null;
let selectedStudentName = null;
let selectedHasFace = false;

// --- Searchable student selector ---
const searchInput = document.getElementById('studentSearch');
const dropdown = document.getElementById('studentDropdown');
const allOptions = Array.from(document.querySelectorAll('.student-option'));

searchInput.addEventListener('input', function() {
    const term = this.value.toLowerCase();
    let anyVisible = false;
    allOptions.forEach(opt => {
        const name = opt.dataset.name.toLowerCase();
        const username = opt.dataset.username.toLowerCase();
        const match = name.includes(term) || username.includes(term);
        opt.style.display = match ? '' : 'none';
        if (match) anyVisible = true;
    });
    dropdown.style.display = (this.value && anyVisible) ? 'block' : 'none';
});

searchInput.addEventListener('focus', function() {
    if (this.value) dropdown.style.display = 'block';
});

document.addEventListener('click', function(e) {
    if (!e.target.closest('#studentSearch') && !e.target.closest('#studentDropdown')) {
        dropdown.style.display = 'none';
    }
});

allOptions.forEach(opt => {
    opt.addEventListener('click', function() {
        selectedStudentId = this.dataset.id;
        selectedStudentName = this.dataset.name;
        selectedHasFace = this.dataset.hasFace === '1';

        searchInput.value = `${this.dataset.name} (${this.dataset.username})`;
        dropdown.style.display = 'none';

        capturedImages = [];
        updateUI();

        const deleteBtn = document.getElementById('deleteFaceBtn');
        if (selectedHasFace) {
            deleteBtn.style.display = 'inline-block';
            if (!confirm(`${selectedStudentName} already has a registered face. Do you want to re-register and replace the existing data?`)) {
                searchInput.value = '';
                selectedStudentId = null;
                selectedStudentName = null;
                selectedHasFace = false;
                deleteBtn.style.display = 'none';
            }
        } else {
            deleteBtn.style.display = 'none';
        }

        document.getElementById('captureBtn').disabled = !selectedStudentId || !stream;
    });
});

// --- Delete face ---
document.getElementById('deleteFaceBtn').addEventListener('click', async function() {
    if (!confirm(`Are you sure you want to delete the registered face for ${selectedStudentName}? This cannot be undone.`)) return;
    try {
        const response = await fetch('/admin/delete-face', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ studentId: selectedStudentId })
        });
        const result = await response.json();
        if (result.success) {
            alert('Face data deleted successfully.');
            location.reload();
        } else {
            alert('Error: ' + result.message);
        }
    } catch (err) {
        alert('Failed to delete: ' + err.message);
    }
});

// --- Camera controls ---
document.getElementById('startCamera').addEventListener('click', async function() {
    try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
        video.srcObject = stream;
        document.getElementById('startCamera').disabled = true;
        document.getElementById('stopCamera').disabled = false;
        document.getElementById('captureBtn').disabled = !selectedStudentId;
    } catch (err) {
        alert('Camera access denied: ' + err.message);
    }
});

document.getElementById('captureBtn').addEventListener('click', function() {
    if (!selectedStudentId) { alert('Please select a student first'); return; }
    if (capturedImages.length >= 30) { alert('Maximum 30 images captured'); return; }
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);
    capturedImages.push(canvas.toDataURL('image/jpeg'));
    updateUI();
});

document.getElementById('trainBtn').addEventListener('click', async function() {
    if (capturedImages.length < 10) { alert('Please capture at least 10 images'); return; }

    const confirmMsg = selectedHasFace
        ? `${selectedStudentName} already has a registered face. Replace with new training data (${capturedImages.length} images)?`
        : `Train face model for ${selectedStudentName} with ${capturedImages.length} images?`;

    if (!confirm(confirmMsg)) return;

    document.getElementById('trainBtn').disabled = true;
    document.getElementById('trainBtn').innerHTML = '<i class="fas fa-spinner fa-spin"></i> Training...';

    try {
        const response = await fetch('/admin/train-face', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ studentId: selectedStudentId, images: capturedImages })
        });
        const result = await response.json();
        if (result.success) {
            alert('Face registered successfully!');
            location.reload();
        } else {
            alert('Error: ' + result.message);
        }
    } catch (err) {
        alert('Training failed: ' + err.message);
    } finally {
        document.getElementById('trainBtn').disabled = false;
        document.getElementById('trainBtn').innerHTML = '<i class="fas fa-brain"></i> Train Model';
    }
});

document.getElementById('stopCamera').addEventListener('click', function() {
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        video.srcObject = null;
        document.getElementById('startCamera').disabled = false;
        document.getElementById('stopCamera').disabled = true;
        document.getElementById('captureBtn').disabled = true;
    }
});

function updateUI() {
    const count = capturedImages.length;
    document.getElementById('captureCount').textContent = count;
    document.getElementById('progressFill').style.width = (count / 30 * 100) + '%';
    document.getElementById('trainBtn').disabled = count < 10;

    const previewGrid = document.getElementById('previewGrid');
    previewGrid.innerHTML = '';
    capturedImages.forEach((img, index) => {
        const imgEl = document.createElement('img');
        imgEl.src = img;
        imgEl.className = 'preview-image';
        imgEl.title = `Image ${index + 1}`;
        previewGrid.appendChild(imgEl);
    });
}
