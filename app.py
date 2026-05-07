from flask import Flask, render_template, request, redirect, url_for, session, flash, jsonify
from database import check_user_login, add_user, get_all_users, username_exists, email_exists, update_user, get_user_by_id, username_exists_for_others, change_user_password, email_exists_for_others, delete_user, get_user_counts, get_teachers, get_students, add_class, get_all_classes, delete_class, get_class_by_id, get_class_students, update_class_enrollments, update_class, class_combination_exists, get_teacher_classes, get_teacher_stats, class_exists, reset_user_password, check_student_exists, save_student_face, get_student_face, create_attendance_session, mark_attendance, get_class_attendance_history, get_session_attendance
import cv2
import numpy as np
import base64
import os
from datetime import date
from dotenv import load_dotenv

load_dotenv()

def serialize(obj):
    """Convert datetime.date and timedelta objects to strings for JSON."""
    import datetime
    if isinstance(obj, datetime.date):
        return obj.strftime('%Y-%m-%d')
    if isinstance(obj, datetime.timedelta):
        total = int(obj.total_seconds())
        return f"{total//3600:02}:{(total%3600)//60:02}:{total%60:02}"
    return str(obj)

def serialize_rows(rows):
    """Apply serialize to all values in a list of dicts."""
    result = []
    for row in rows:
        result.append({k: serialize(v) if hasattr(v, 'strftime') or hasattr(v, 'total_seconds') else v for k, v in row.items()})
    return result

def serialize_row(row):
    if not row:
        return row
    return {k: serialize(v) if hasattr(v, 'strftime') or hasattr(v, 'total_seconds') else v for k, v in row.items()}

def get_current_user():
    if 'user' in session:
        # Get user from users table
        try:
            from database import get_db_connection
            import mysql.connector
            conn = get_db_connection()
            cursor = conn.cursor(dictionary=True)
            cursor.execute("SELECT * FROM users WHERE username = %s", (session['user'],))
            user = cursor.fetchone()
            cursor.close()
            conn.close()
            return user
        except mysql.connector.Error:
            pass
    return None

app = Flask(__name__)
app.secret_key = os.getenv('SECRET_KEY', 'fallback-secret-key')

ADMIN_REGISTRATION_KEY = 'SCHOOL2026'

@app.route('/')
def index():
    return redirect(url_for('login'))

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        username = request.form['username']
        password = request.form['password']
        
        # Check user login
        user = check_user_login(username, password)
        if user:
            session['user'] = username
            session['role'] = user['role']
            
            if user['role'] in ['admin', 'superadmin']:
                return redirect(url_for('admin_dashboard'))
            elif user['role'] == 'teacher':
                return redirect(url_for('teacher_dashboard'))
            elif user['role'] == 'student':
                return redirect(url_for('student_dashboard'))
        
        flash('Username or password does not match')
    
    return render_template('login.html')

@app.route('/register', methods=['GET', 'POST'])
def register():
    if request.method == 'POST':
        full_name = request.form['fullName']
        email = request.form['email']
        username = request.form['username']
        password = request.form['password']
        confirm_password = request.form['confirmPassword']
        registration_key = request.form['registrationKey']
        
        # Validate registration key
        if registration_key != ADMIN_REGISTRATION_KEY:
            flash('Invalid admin registration key')
            return render_template('register.html')
        
        # Validate password match
        if password != confirm_password:
            flash('Passwords do not match')
            return render_template('register.html')
        
        # Check if username already exists
        if username_exists(username):
            flash('Username already exists')
            return render_template('register.html')
        
        # Check if email already exists
        if email_exists(email):
            flash('Email already exists')
            return render_template('register.html')
        
        # Check if this is the first admin (becomes superadmin)
        from database import get_db_connection
        import mysql.connector
        try:
            conn = get_db_connection()
            cursor = conn.cursor()
            cursor.execute("SELECT COUNT(*) FROM users WHERE role IN ('admin', 'superadmin')")
            admin_count = cursor.fetchone()[0]
            cursor.close()
            conn.close()
            
            # First admin becomes superadmin, others become admin
            role = 'superadmin' if admin_count == 0 else 'admin'
            
            # Create the admin user
            if add_user(full_name, username, email, role, password):
                flash('Registration successful! Please login.')
                return redirect(url_for('login'))
            else:
                flash('Registration failed. Please try again.')
        except mysql.connector.Error:
            flash('Database error. Please try again.')
    
    return render_template('register.html')

@app.route('/reset-password', methods=['GET', 'POST'])
def reset_password():
    if request.method == 'POST':
        data = request.get_json()
        
        if reset_user_password(data['identifier'], data['newPassword']):
            return jsonify({'success': True, 'message': 'Password reset successfully'})
        else:
            return jsonify({'success': False, 'message': 'User not found or not authorized'})
    
    return render_template('reset.html')

@app.route('/admin/dashboard')
def admin_dashboard():
    if 'user' not in session:
        return redirect(url_for('login'))
    
    user_counts = get_user_counts()
    current_user = get_current_user()
    return render_template('admin/dashboard.html', user_counts=user_counts, current_user=current_user)

@app.route('/admin/manage-users')
def manage_users():
    if 'user' not in session:
        return redirect(url_for('login'))
    
    users = get_all_users()
    current_user = get_current_user()
    return render_template('admin/manageUsers.html', users=users, current_user=current_user)

@app.route('/admin/add-user', methods=['POST'])
def add_user_route():
    if 'user' not in session:
        return jsonify({'success': False, 'message': 'Unauthorized'})
    
    data = request.get_json()
    
    # Check if username already exists
    if username_exists(data['username']):
        return jsonify({'success': False, 'message': 'Username already exists'})
    
    # Check if email already exists
    if email_exists(data['email']):
        return jsonify({'success': False, 'message': 'Email already exists'})
    
    if add_user(data['fullName'], data['username'], data['email'], data['role'], data['password']):
        return jsonify({'success': True, 'message': 'User created successfully'})
    else:
        return jsonify({'success': False, 'message': 'Failed to create user'})

@app.route('/admin/edit-user', methods=['POST'])
def edit_user_route():
    if 'user' not in session:
        return jsonify({'success': False, 'message': 'Unauthorized'})
    
    data = request.get_json()
    
    # Check if username already exists for other users
    if username_exists_for_others(data['username'], data['id']):
        return jsonify({'success': False, 'message': 'Username already exists'})
    
    # Check if email already exists for other users
    if email_exists_for_others(data['email'], data['id']):
        return jsonify({'success': False, 'message': 'Email already exists'})
    
    # Update user (password is optional)
    password = None
    
    if update_user(data['id'], data['fullName'], data['username'], data['email'], data['role'], password):
        return jsonify({'success': True, 'message': 'User updated successfully'})
    else:
        return jsonify({'success': False, 'message': 'Failed to update user'})

@app.route('/admin/change-password', methods=['POST'])
def change_password_route():
    if 'user' not in session:
        return jsonify({'success': False, 'message': 'Unauthorized'})
    
    data = request.get_json()
    
    if change_user_password(data['userId'], data['newPassword']):
        return jsonify({'success': True, 'message': 'Password changed successfully'})
    else:
        return jsonify({'success': False, 'message': 'Failed to change password'})

@app.route('/admin/delete-user', methods=['POST'])
def delete_user_route():
    if 'user' not in session:
        return jsonify({'success': False, 'message': 'Unauthorized'})
    
    data = request.get_json()
    
    # Check if user is superadmin (cannot be deleted)
    user = get_user_by_id(data['userId'])
    if user and user['role'] == 'superadmin':
        return jsonify({'success': False, 'message': 'Superadmin cannot be deleted'})
    
    if delete_user(data['userId']):
        return jsonify({'success': True, 'message': 'User deleted successfully'})
    else:
        return jsonify({'success': False, 'message': 'Failed to delete user'})



# Teacher dashboard
@app.route('/teacher/dashboard')
def teacher_dashboard():
    if 'user' not in session or session.get('role') != 'teacher':
        return redirect(url_for('login'))
    
    current_user = get_current_user()
    teacher_classes = get_teacher_classes(current_user['id']) if current_user else []
    teacher_stats = get_teacher_stats(current_user['id']) if current_user else {'total_classes': 0, 'total_students': 0}
    
    return render_template('teacher/tec_dashboard.html', 
                         current_user=current_user,
                         teacher_classes=teacher_classes,
                         teacher_stats=teacher_stats)

# Teacher classes view
@app.route('/teacher/classes')
def teacher_classes():
    if 'user' not in session or session.get('role') != 'teacher':
        return redirect(url_for('login'))
    
    current_user = get_current_user()
    teacher_classes = get_teacher_classes(current_user['id']) if current_user else []
    
    return render_template('teacher/tec_classes.html', 
                         current_user=current_user,
                         teacher_classes=teacher_classes)

# Teacher attendance view
@app.route('/teacher/attendance')
def teacher_attendance():
    if 'user' not in session or session.get('role') != 'teacher':
        return redirect(url_for('login'))
    
    current_user = get_current_user()
    teacher_classes = get_teacher_classes(current_user['id']) if current_user else []
    
    return render_template('teacher/tec_attendance.html', 
                         current_user=current_user,
                         teacher_classes=teacher_classes)

# Student dashboard
@app.route('/student/dashboard')
def student_dashboard():
    if 'user' not in session or session.get('role') != 'student':
        return redirect(url_for('login'))
    
    current_user = get_current_user()
    return render_template('student/std_dashboard.html', current_user=current_user)

@app.route('/admin/manage-classes')
def manage_classes():
    if 'user' not in session:
        return redirect(url_for('login'))
    
    current_user = get_current_user()
    classes = get_all_classes()
    teachers = get_teachers()
    students = get_students()
    return render_template('admin/manageClasses.html', current_user=current_user, classes=classes, teachers=teachers, students=students)

@app.route('/admin/add-class', methods=['POST'])
def add_class_route():
    if 'user' not in session:
        return jsonify({'success': False, 'message': 'Unauthorized'})
    
    data = request.get_json()
    
    # Check if class already exists
    if class_exists(data['subjectName'], data['classLevel'], data['section']):
        return jsonify({'success': False, 'message': 'Class already exists with the same subject, class level, and section'})
    
    if add_class(data['subjectName'], data['classLevel'], data['section'], data['teacherId'], data['schedule']):
        return jsonify({'success': True, 'message': 'Class created successfully'})
    else:
        return jsonify({'success': False, 'message': 'Failed to create class'})

@app.route('/admin/delete-class', methods=['POST'])
def delete_class_route():
    if 'user' not in session:
        return jsonify({'success': False, 'message': 'Unauthorized'})
    
    data = request.get_json()
    
    if delete_class(data['classId']):
        return jsonify({'success': True, 'message': 'Class deleted successfully'})
    else:
        return jsonify({'success': False, 'message': 'Failed to delete class'})

@app.route('/admin/get-class/<int:class_id>', methods=['GET'])
def get_class_data(class_id):
    if 'user' not in session:
        return jsonify({'success': False, 'message': 'Unauthorized'})
    
    class_data = get_class_by_id(class_id)
    enrolled_students = get_class_students(class_id)
    
    if class_data:
        return jsonify({
            'success': True,
            'class': class_data,
            'enrolled_students': [s['id'] for s in enrolled_students]
        })
    else:
        return jsonify({'success': False, 'message': 'Class not found'})

@app.route('/admin/update-class-enrollments', methods=['POST'])
def update_enrollments_route():
    if 'user' not in session:
        return jsonify({'success': False, 'message': 'Unauthorized'})
    
    data = request.get_json()
    
    if update_class_enrollments(data['classId'], data['studentIds']):
        return jsonify({'success': True, 'message': 'Students updated successfully'})
    else:
        return jsonify({'success': False, 'message': 'Failed to update students'})

@app.route('/admin/edit-class', methods=['POST'])
def edit_class_route():
    if 'user' not in session:
        return jsonify({'success': False, 'message': 'Unauthorized'})
    
    data = request.get_json()
    
    # Check for duplicate class combination
    if class_combination_exists(data['subjectName'], data['section'], data['teacherId'], data['classId']):
        return jsonify({'success': False, 'message': 'Class with same subject, section and teacher already exists'})
    
    if update_class(data['classId'], data['subjectName'], data['classLevel'], data['section'], data['teacherId'], data['schedule']):
        return jsonify({'success': True, 'message': 'Class updated successfully'})
    else:
        return jsonify({'success': False, 'message': 'Failed to update class'})

@app.route('/admin/register-faces')
def register_faces():
    if 'user' not in session:
        return redirect(url_for('login'))
    
    current_user = get_current_user()
    students = get_students()
    return render_template('admin/registerFaces.html', current_user=current_user, students=students)

@app.route('/admin/train-face', methods=['POST'])
def train_face():
    if 'user' not in session:
        return jsonify({'success': False, 'message': 'Unauthorized'})
    
    data = request.get_json()
    student_id = data['studentId']
    images = data['images']
    
    if len(images) < 10:
        return jsonify({'success': False, 'message': 'At least 10 images required'})
    
    try:
        # Initialize face detector
        face_cascade = cv2.CascadeClassifier(
            cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
        
        faces_data = []
        labels = []
        
        # Process each image
        for img_data in images:
            # Decode base64 image
            img_str = img_data.split(',')[1]
            img_bytes = base64.b64decode(img_str)
            nparr = np.frombuffer(img_bytes, np.uint8)
            img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            
            # Detect faces
            faces = face_cascade.detectMultiScale(gray, 1.3, 5)
            
            for (x, y, w, h) in faces:
                face_roi = gray[y:y+h, x:x+w]
                face_roi = cv2.resize(face_roi, (200, 200))
                faces_data.append(face_roi)
                labels.append(int(student_id))
        
        if len(faces_data) == 0:
            return jsonify({'success': False, 'message': 'No faces detected in images'})
        
        # Train LBPH recognizer
        recognizer = cv2.face.LBPHFaceRecognizer_create()
        recognizer.train(faces_data, np.array(labels))
        
        # Save model to temp .yml file then read as bytes
        import os
        os.makedirs('static/models', exist_ok=True)
        model_path = f'static/models/temp_train_{student_id}.yml'
        recognizer.save(model_path)
        with open(model_path, 'rb') as f:
            model_data = f.read()
        os.remove(model_path)
        
        # Duplicate face check — compare against all other students' existing models
        all_students = get_students()
        import os
        os.makedirs('static/models', exist_ok=True)
        for other in all_students:
            if str(other['id']) == str(student_id) or not other.get('has_face'):
                continue
            other_face = get_student_face(other['id'])
            if not other_face:
                continue
            temp_path = f'static/models/dupcheck_{other["id"]}.yml'
            with open(temp_path, 'wb') as f:
                f.write(other_face['face_data'])
            dup_recognizer = cv2.face.LBPHFaceRecognizer_create()
            dup_recognizer.read(temp_path)
            os.remove(temp_path)
            confidences = []
            for face_roi in faces_data:
                _, conf = dup_recognizer.predict(face_roi)
                confidences.append(conf)
            avg_confidence = sum(confidences) / len(confidences)
            if avg_confidence < 50:
                return jsonify({'success': False, 'message': f'Duplicate face detected! This face is already registered for student: {other["full_name"]}. Please use a different person.'})

        # Save to database
        if save_student_face(student_id, model_data, len(faces_data)):
            return jsonify({'success': True, 'message': 'Face registered successfully'})
        else:
            return jsonify({'success': False, 'message': 'Failed to save face data'})
    
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

@app.route('/admin/delete-face', methods=['POST'])
def delete_face():
    if 'user' not in session:
        return jsonify({'success': False, 'message': 'Unauthorized'})
    data = request.get_json()
    from database import delete_student_face
    if delete_student_face(data['studentId']):
        return jsonify({'success': True, 'message': 'Face data deleted successfully'})
    return jsonify({'success': False, 'message': 'Failed to delete face data'})


@app.route('/teacher/get-class-students/<int:class_id>')
def get_class_students_route(class_id):
    if 'user' not in session or session.get('role') != 'teacher':
        return jsonify({'success': False, 'message': 'Unauthorized'})
    
    students = get_class_students(class_id)
    return jsonify({'success': True, 'students': students})

@app.route('/teacher/recognize-face', methods=['POST'])
def recognize_face():
    if 'user' not in session or session.get('role') != 'teacher':
        return jsonify({'success': False, 'message': 'Unauthorized'})
    
    data = request.get_json()
    class_id = data['classId']
    image_data = data['image']
    
    try:
        # Decode image
        img_str = image_data.split(',')[1]
        img_bytes = base64.b64decode(img_str)
        nparr = np.frombuffer(img_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        
        # Detect face
        face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
        faces = face_cascade.detectMultiScale(gray, 1.3, 5)
        
        if len(faces) == 0:
            return jsonify({'success': False, 'message': 'No face detected'})
        
        # Get class students
        students = get_class_students(class_id)
        
        best_match = None
        best_confidence = float('inf')
        
        # Try to match with each student
        for student in students:
            if not student.get('has_face'):
                continue
            
            face_data = get_student_face(student['id'])
            if not face_data:
                continue
            
            # Load recognizer
            import os
            model_path = f'static/models/temp_{student["id"]}.yml'
            os.makedirs('static/models', exist_ok=True)
            
            with open(model_path, 'wb') as f:
                f.write(face_data['face_data'])
            
            recognizer = cv2.face.LBPHFaceRecognizer_create()
            recognizer.read(model_path)
            os.remove(model_path)
            
            # Recognize face
            for (x, y, w, h) in faces:
                face_roi = gray[y:y+h, x:x+w]
                face_roi = cv2.resize(face_roi, (200, 200))
                
                label, confidence = recognizer.predict(face_roi)
                
                if confidence < best_confidence and confidence < 50:
                    best_confidence = confidence
                    best_match = student['id']
        
        if best_match:
            return jsonify({
                'success': True,
                'studentId': best_match,
                'confidence': float(best_confidence)
            })
        else:
            return jsonify({'success': False, 'message': 'No match found'})
    
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

@app.route('/teacher/save-attendance', methods=['POST'])
def save_attendance():
    if 'user' not in session or session.get('role') != 'teacher':
        return jsonify({'success': False, 'message': 'Unauthorized'})
    
    data = request.get_json()
    class_id = data['classId']
    attendance = data['attendance']
    
    current_user = get_current_user()
    today = date.today()
    
    # Create attendance session
    session_id = create_attendance_session(class_id, current_user['id'], today)
    
    if not session_id:
        return jsonify({'success': False, 'message': 'Failed to create session'})
    
    # Mark present students
    for student_id, info in attendance.items():
        if info['status'] == 'present':
            mark_attendance(session_id, int(student_id), info.get('confidence'), info.get('manually_edited', False))
    
    return jsonify({'success': True, 'message': 'Attendance saved'})

@app.route('/teacher/view-attendance')
def teacher_view_attendance():
    if 'user' not in session or session.get('role') != 'teacher':
        return redirect(url_for('login'))
    
    current_user = get_current_user()
    teacher_classes = get_teacher_classes(current_user['id']) if current_user else []
    
    return render_template('teacher/tec_viewAttendance.html', 
                         current_user=current_user,
                         teacher_classes=teacher_classes)

@app.route('/teacher/get-attendance-sessions')
def get_attendance_sessions():
    if 'user' not in session or session.get('role') != 'teacher':
        return jsonify({'success': False, 'message': 'Unauthorized'})
    
    current_user = get_current_user()
    class_id = request.args.get('classId')
    
    try:
        from database import get_db_connection
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        if class_id:
            query = """
            SELECT ats.*, c.subject_name, c.class_level, c.section
            FROM attendance_sessions ats
            JOIN classes c ON ats.class_id = c.id
            WHERE ats.teacher_id = %s AND ats.class_id = %s
            ORDER BY ats.session_date DESC, ats.session_time DESC
            """
            cursor.execute(query, (current_user['id'], class_id))
        else:
            query = """
            SELECT ats.*, c.subject_name, c.class_level, c.section
            FROM attendance_sessions ats
            JOIN classes c ON ats.class_id = c.id
            WHERE ats.teacher_id = %s
            ORDER BY ats.session_date DESC, ats.session_time DESC
            """
            cursor.execute(query, (current_user['id'],))
        
        sessions = cursor.fetchall()
        cursor.close()
        conn.close()
        
        return jsonify({'success': True, 'sessions': serialize_rows(sessions)})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

@app.route('/teacher/get-session-details/<int:session_id>')
def get_session_details(session_id):
    if 'user' not in session or session.get('role') != 'teacher':
        return jsonify({'success': False, 'message': 'Unauthorized'})
    
    try:
        from database import get_db_connection
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("""
            SELECT ats.*, c.subject_name, c.class_level, c.section
            FROM attendance_sessions ats
            JOIN classes c ON ats.class_id = c.id
            WHERE ats.id = %s
        """, (session_id,))
        session_data = cursor.fetchone()
        
        records = get_session_attendance(session_id)
        
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'session': serialize_row(session_data),
            'records': serialize_rows(records)
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

@app.route('/student/get-attendance-data')
def get_student_attendance_data():
    if 'user' not in session or session.get('role') != 'student':
        return jsonify({'success': False, 'message': 'Unauthorized'})
    
    current_user = get_current_user()
    
    try:
        from database import get_db_connection
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Get enrolled classes
        cursor.execute("""
            SELECT c.*, u.full_name as teacher_name
            FROM classes c
            JOIN class_enrollments ce ON c.id = ce.class_id
            JOIN users u ON c.teacher_id = u.id
            WHERE ce.student_id = %s
        """, (current_user['id'],))
        classes = cursor.fetchall()
        
        # Calculate attendance for each class
        for cls in classes:
            cursor.execute("""
                SELECT COUNT(*) as total,
                       SUM(CASE WHEN ar.status = 'present' THEN 1 ELSE 0 END) as present
                FROM attendance_records ar
                JOIN attendance_sessions ats ON ar.session_id = ats.id
                WHERE ats.class_id = %s AND ar.student_id = %s
            """, (cls['id'], current_user['id']))
            stats = cursor.fetchone()
            cls['attendance_percentage'] = round((stats['present'] / stats['total'] * 100) if stats['total'] > 0 else 0)
        
        # Get recent attendance (last 10)
        cursor.execute("""
            SELECT ar.*, ats.session_date, c.subject_name, c.class_level, c.section
            FROM attendance_records ar
            JOIN attendance_sessions ats ON ar.session_id = ats.id
            JOIN classes c ON ats.class_id = c.id
            WHERE ar.student_id = %s
            ORDER BY ats.session_date DESC, ats.session_time DESC
            LIMIT 10
        """, (current_user['id'],))
        recent = cursor.fetchall()
        
        # Calculate overall stats
        cursor.execute("""
            SELECT COUNT(*) as total,
                   SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as present
            FROM attendance_records
            WHERE student_id = %s
        """, (current_user['id'],))
        overall = cursor.fetchone()
        
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'stats': {
                'total_classes': len(classes),
                'total_present': overall['present'] or 0,
                'attendance_rate': round((overall['present'] / overall['total'] * 100) if overall['total'] > 0 else 0)
            },
            'classes': serialize_rows(classes),
            'recent': serialize_rows(recent)
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

@app.route('/student/attendance')
def student_attendance():
    if 'user' not in session or session.get('role') != 'student':
        return redirect(url_for('login'))
    
    current_user = get_current_user()
    return render_template('student/std_attendance.html', current_user=current_user)

@app.route('/student/get-enrolled-classes')
def get_enrolled_classes():
    if 'user' not in session or session.get('role') != 'student':
        return jsonify({'success': False, 'message': 'Unauthorized'})
    
    current_user = get_current_user()
    
    try:
        from database import get_db_connection
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("""
            SELECT c.id, c.subject_name, c.class_level, c.section
            FROM classes c
            JOIN class_enrollments ce ON c.id = ce.class_id
            WHERE ce.student_id = %s
            ORDER BY c.subject_name
        """, (current_user['id'],))
        classes = cursor.fetchall()
        
        cursor.close()
        conn.close()
        
        return jsonify({'success': True, 'classes': classes})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

@app.route('/student/get-my-attendance')
def get_my_attendance():
    if 'user' not in session or session.get('role') != 'student':
        return jsonify({'success': False, 'message': 'Unauthorized'})
    
    current_user = get_current_user()
    class_id = request.args.get('classId')
    
    try:
        from database import get_db_connection
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        if class_id:
            cursor.execute("""
                SELECT ar.*, ats.session_date, ats.session_time,
                       c.subject_name, c.class_level, c.section
                FROM attendance_records ar
                JOIN attendance_sessions ats ON ar.session_id = ats.id
                JOIN classes c ON ats.class_id = c.id
                WHERE ar.student_id = %s AND c.id = %s
                ORDER BY ats.session_date DESC, ats.session_time DESC
            """, (current_user['id'], class_id))
        else:
            cursor.execute("""
                SELECT ar.*, ats.session_date, ats.session_time,
                       c.subject_name, c.class_level, c.section
                FROM attendance_records ar
                JOIN attendance_sessions ats ON ar.session_id = ats.id
                JOIN classes c ON ats.class_id = c.id
                WHERE ar.student_id = %s
                ORDER BY ats.session_date DESC, ats.session_time DESC
            """, (current_user['id'],))
        
        records = cursor.fetchall()
        
        # Calculate summary
        present = sum(1 for r in records if r['status'] == 'present')
        absent = len(records) - present
        rate = round((present / len(records) * 100) if len(records) > 0 else 0)
        
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'records': serialize_rows(records),
            'summary': {
                'present': present,
                'absent': absent,
                'rate': rate
            }
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

@app.route('/student/classes')
def student_classes():
    if 'user' not in session or session.get('role') != 'student':
        return redirect(url_for('login'))
    
    current_user = get_current_user()
    return render_template('student/std_classes.html', current_user=current_user)

@app.route('/student/get-my-classes')
def get_my_classes():
    if 'user' not in session or session.get('role') != 'student':
        return jsonify({'success': False, 'message': 'Unauthorized'})
    
    current_user = get_current_user()
    
    try:
        from database import get_db_connection
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("""
            SELECT c.*, u.full_name as teacher_name
            FROM classes c
            JOIN class_enrollments ce ON c.id = ce.class_id
            JOIN users u ON c.teacher_id = u.id
            WHERE ce.student_id = %s
            ORDER BY c.subject_name
        """, (current_user['id'],))
        classes = cursor.fetchall()
        
        # Get attendance stats for each class
        for cls in classes:
            cursor.execute("""
                SELECT COUNT(*) as total,
                       SUM(CASE WHEN ar.status = 'present' THEN 1 ELSE 0 END) as present
                FROM attendance_records ar
                JOIN attendance_sessions ats ON ar.session_id = ats.id
                WHERE ats.class_id = %s AND ar.student_id = %s
            """, (cls['id'], current_user['id']))
            stats = cursor.fetchone()
            
            cls['total_sessions'] = stats['total'] or 0
            cls['present_count'] = stats['present'] or 0
            cls['absent_count'] = (stats['total'] or 0) - (stats['present'] or 0)
            cls['attendance_percentage'] = round((stats['present'] / stats['total'] * 100) if stats['total'] > 0 else 0)
        
        cursor.close()
        conn.close()
        
        return jsonify({'success': True, 'classes': classes})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

@app.route('/admin/get-today-attendance')
def get_today_attendance():
    if 'user' not in session:
        return jsonify({'success': False, 'message': 'Unauthorized'})
    
    try:
        from database import get_db_connection
        from datetime import date
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        today = date.today()
        cursor.execute("""
            SELECT COUNT(*) as total,
                   SUM(CASE WHEN ar.status = 'present' THEN 1 ELSE 0 END) as present
            FROM attendance_records ar
            JOIN attendance_sessions ats ON ar.session_id = ats.id
            WHERE ats.session_date = %s
        """, (today,))
        result = cursor.fetchone()
        
        cursor.close()
        conn.close()
        
        percentage = round((result['present'] / result['total'] * 100) if result['total'] > 0 else 0, 1)
        return jsonify({'success': True, 'percentage': percentage})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

@app.route('/admin/view-attendance')
def admin_view_attendance():
    if 'user' not in session:
        return redirect(url_for('login'))
    
    current_user = get_current_user()
    classes = get_all_classes()
    return render_template('admin/viewAttendance.html', current_user=current_user, classes=classes)

@app.route('/admin/get-all-attendance')
def get_all_attendance():
    if 'user' not in session:
        return jsonify({'success': False, 'message': 'Unauthorized'})
    
    class_id = request.args.get('classId')
    
    try:
        from database import get_db_connection
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        if class_id:
            query = """
            SELECT ats.*, c.subject_name, c.class_level, c.section, u.full_name as teacher_name
            FROM attendance_sessions ats
            JOIN classes c ON ats.class_id = c.id
            JOIN users u ON ats.teacher_id = u.id
            WHERE ats.class_id = %s
            ORDER BY ats.session_date DESC, ats.session_time DESC
            """
            cursor.execute(query, (class_id,))
        else:
            query = """
            SELECT ats.*, c.subject_name, c.class_level, c.section, u.full_name as teacher_name
            FROM attendance_sessions ats
            JOIN classes c ON ats.class_id = c.id
            JOIN users u ON ats.teacher_id = u.id
            ORDER BY ats.session_date DESC, ats.session_time DESC
            """
            cursor.execute(query)
        
        sessions = cursor.fetchall()
        cursor.close()
        conn.close()
        
        return jsonify({'success': True, 'sessions': serialize_rows(sessions)})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

@app.route('/admin/get-session-details/<int:session_id>')
def admin_get_session_details(session_id):
    if 'user' not in session:
        return jsonify({'success': False, 'message': 'Unauthorized'})
    
    try:
        from database import get_db_connection
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("""
            SELECT ats.*, c.subject_name, c.class_level, c.section, u.full_name as teacher_name
            FROM attendance_sessions ats
            JOIN classes c ON ats.class_id = c.id
            JOIN users u ON ats.teacher_id = u.id
            WHERE ats.id = %s
        """, (session_id,))
        session_data = cursor.fetchone()
        
        records = get_session_attendance(session_id)
        
        cursor.close()
        conn.close()
        
        return jsonify({
            'success': True,
            'session': serialize_row(session_data),
            'records': serialize_rows(records)
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

@app.route('/logout')
def logout():
    session.clear()
    return redirect(url_for('login'))

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)