import mysql.connector

# Database connection
def get_db_connection():
    return mysql.connector.connect(
        host='localhost',
        user='root',
        password='Manita@123',
        database='visionroll_db'
    )

# Check user login and get role
def check_user_login(username, password):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM users WHERE BINARY username = %s AND BINARY password = %s", (username, password))
        user = cursor.fetchone()
        cursor.close()
        conn.close()
        return user
    except mysql.connector.Error:
        return None

# Add new user
def add_user(full_name, username, email, role, password):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO users (full_name, username, email, role, password) VALUES (%s, %s, %s, %s, %s)",
            (full_name, username, email, role, password)
        )
        conn.commit()
        cursor.close()
        conn.close()
        return True
    except mysql.connector.Error:
        return False

# Get all users
def get_all_users():
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM users ORDER BY CASE WHEN role = 'superadmin' THEN 0 ELSE 1 END, id DESC")
        users = cursor.fetchall()
        cursor.close()
        conn.close()
        return users
    except mysql.connector.Error:
        return []

# Check if username exists
def username_exists(username):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM users WHERE username = %s", (username,))
        result = cursor.fetchone()
        cursor.close()
        conn.close()
        return result is not None
    except mysql.connector.Error:
        return False

# Check if email exists
def email_exists(email):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM users WHERE email = %s", (email,))
        result = cursor.fetchone()
        cursor.close()
        conn.close()
        return result is not None
    except mysql.connector.Error:
        return False

# Get user by ID
def get_user_by_id(user_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM users WHERE id = %s", (user_id,))
        user = cursor.fetchone()
        cursor.close()
        conn.close()
        return user
    except mysql.connector.Error:
        return None

# Update user
def update_user(user_id, full_name, username, email, role, password=None):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        if password:
            cursor.execute(
                "UPDATE users SET full_name = %s, username = %s, email = %s, role = %s, password = %s WHERE id = %s",
                (full_name, username, email, role, password, user_id)
            )
        else:
            cursor.execute(
                "UPDATE users SET full_name = %s, username = %s, email = %s, role = %s WHERE id = %s",
                (full_name, username, email, role, user_id)
            )
        
        conn.commit()
        cursor.close()
        conn.close()
        return True
    except mysql.connector.Error:
        return False

# Check if username exists for other users (excluding current user)
def username_exists_for_others(username, user_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM users WHERE username = %s AND id != %s", (username, user_id))
        result = cursor.fetchone()
        cursor.close()
        conn.close()
        return result is not None
    except mysql.connector.Error:
        return False

# Check if email exists for other users (excluding current user)
def email_exists_for_others(email, user_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM users WHERE email = %s AND id != %s", (email, user_id))
        result = cursor.fetchone()
        cursor.close()
        conn.close()
        return result is not None
    except mysql.connector.Error:
        return False

# Check if user exists and is student or teacher
def check_student_exists(identifier):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT id, role FROM users WHERE username = %s OR email = %s", (identifier, identifier))
        user = cursor.fetchone()
        cursor.close()
        conn.close()
        return user and user['role'] in ['student', 'teacher']
    except mysql.connector.Error:
        return False

# Reset password for user by username or email
def reset_user_password(identifier, new_password):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        
        # Check if identifier is email or username
        cursor.execute("SELECT id, role FROM users WHERE username = %s OR email = %s", (identifier, identifier))
        user = cursor.fetchone()
        
        if user and user['role'] in ['student', 'teacher']:
            # Update password
            cursor.execute("UPDATE users SET password = %s WHERE id = %s", (new_password, user['id']))
            conn.commit()
            cursor.close()
            conn.close()
            return True
        
        cursor.close()
        conn.close()
        return False
    except mysql.connector.Error:
        return False

# Change user password
def change_user_password(user_id, new_password):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("UPDATE users SET password = %s WHERE id = %s", (new_password, user_id))
        conn.commit()
        cursor.close()
        conn.close()
        return True
    except mysql.connector.Error:
        return False

# Delete user
def delete_user(user_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM users WHERE id = %s", (user_id,))
        conn.commit()
        cursor.close()
        conn.close()
        return True
    except mysql.connector.Error:
        return False

# Get user counts by role
def get_user_counts():
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        cursor.execute("SELECT COUNT(*) FROM users WHERE role = 'student'")
        student_count = cursor.fetchone()[0]
        
        cursor.execute("SELECT COUNT(*) FROM users WHERE role = 'teacher'")
        teacher_count = cursor.fetchone()[0]
        
        cursor.execute("SELECT COUNT(*) FROM users WHERE role IN ('admin', 'superadmin')")
        admin_count = cursor.fetchone()[0]
        
        cursor.close()
        conn.close()
        
        return {
            'students': student_count,
            'teachers': teacher_count,
            'admins': admin_count
        }
    except mysql.connector.Error:
        return {'students': 0, 'teachers': 0, 'admins': 0}

# Get all teachers
def get_teachers():
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT id, full_name FROM users WHERE role = 'teacher' ORDER BY full_name")
        teachers = cursor.fetchall()
        cursor.close()
        conn.close()
        return teachers
    except mysql.connector.Error:
        return []

# Get all students
def get_students():
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            SELECT u.id, u.full_name, u.username,
                   CASE WHEN sf.id IS NOT NULL THEN 1 ELSE 0 END as has_face
            FROM users u
            LEFT JOIN student_faces sf ON u.id = sf.student_id
            WHERE u.role = 'student'
            ORDER BY u.full_name
        """)
        students = cursor.fetchall()
        cursor.close()
        conn.close()
        return students
    except mysql.connector.Error:
        return []

# Check if class already exists
def class_exists(subject_name, class_level, section):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id FROM classes WHERE subject_name = %s AND class_level = %s AND section = %s",
            (subject_name, class_level, section)
        )
        result = cursor.fetchone()
        cursor.close()
        conn.close()
        return result is not None
    except mysql.connector.Error:
        return False

# Add new class
def add_class(subject_name, class_level, section, teacher_id, schedule):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO classes (subject_name, class_level, section, teacher_id, schedule) VALUES (%s, %s, %s, %s, %s)",
            (subject_name, class_level, section, teacher_id, schedule)
        )
        conn.commit()
        cursor.close()
        conn.close()
        return True
    except mysql.connector.Error:
        return False

# Get all classes with teacher names and student counts
def get_all_classes():
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        query = """
        SELECT c.*, u.full_name as teacher_name,
               COUNT(ce.student_id) as student_count
        FROM classes c
        LEFT JOIN users u ON c.teacher_id = u.id
        LEFT JOIN class_enrollments ce ON c.id = ce.class_id
        GROUP BY c.id
        ORDER BY c.class_level, c.subject_name, c.section
        """
        cursor.execute(query)
        classes = cursor.fetchall()
        cursor.close()
        conn.close()
        return classes
    except mysql.connector.Error:
        return []

# Delete class
def delete_class(class_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM classes WHERE id = %s", (class_id,))
        conn.commit()
        cursor.close()
        conn.close()
        return True
    except mysql.connector.Error:
        return False

# Get class by ID
def get_class_by_id(class_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM classes WHERE id = %s", (class_id,))
        class_data = cursor.fetchone()
        cursor.close()
        conn.close()
        return class_data
    except mysql.connector.Error:
        return None

# Get enrolled students for a class
def get_class_students(class_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        query = """
        SELECT u.id, u.full_name, u.username,
               CASE WHEN sf.id IS NOT NULL THEN 1 ELSE 0 END as has_face
        FROM users u
        JOIN class_enrollments ce ON u.id = ce.student_id
        LEFT JOIN student_faces sf ON u.id = sf.student_id
        WHERE ce.class_id = %s AND u.role = 'student'
        ORDER BY u.full_name
        """
        cursor.execute(query, (class_id,))
        students = cursor.fetchall()
        cursor.close()
        conn.close()
        return students
    except mysql.connector.Error:
        return []

# Update class enrollments
def update_class_enrollments(class_id, student_ids):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Remove all existing enrollments
        cursor.execute("DELETE FROM class_enrollments WHERE class_id = %s", (class_id,))
        
        # Add new enrollments
        for student_id in student_ids:
            cursor.execute(
                "INSERT INTO class_enrollments (class_id, student_id) VALUES (%s, %s)",
                (class_id, student_id)
            )
        
        conn.commit()
        cursor.close()
        conn.close()
        return True
    except mysql.connector.Error:
        return False

# Check if class combination exists (excluding current class for updates)
def class_combination_exists(subject_name, section, teacher_id, exclude_class_id=None):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        if exclude_class_id:
            cursor.execute(
                "SELECT id FROM classes WHERE subject_name = %s AND section = %s AND teacher_id = %s AND id != %s",
                (subject_name, section, teacher_id, exclude_class_id)
            )
        else:
            cursor.execute(
                "SELECT id FROM classes WHERE subject_name = %s AND section = %s AND teacher_id = %s",
                (subject_name, section, teacher_id)
            )
        
        result = cursor.fetchone()
        cursor.close()
        conn.close()
        return result is not None
    except mysql.connector.Error:
        return False

# Update class details
def update_class(class_id, subject_name, class_level, section, teacher_id, schedule):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE classes SET subject_name = %s, class_level = %s, section = %s, teacher_id = %s, schedule = %s WHERE id = %s",
            (subject_name, class_level, section, teacher_id, schedule, class_id)
        )
        conn.commit()
        cursor.close()
        conn.close()
        return True
    except mysql.connector.Error:
        return False

# Get teacher's classes
def get_teacher_classes(teacher_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        query = """
        SELECT c.*, COUNT(ce.student_id) as student_count
        FROM classes c
        LEFT JOIN class_enrollments ce ON c.id = ce.class_id
        WHERE c.teacher_id = %s
        GROUP BY c.id
        ORDER BY c.class_level, c.subject_name, c.section
        """
        cursor.execute(query, (teacher_id,))
        classes = cursor.fetchall()
        cursor.close()
        conn.close()
        return classes
    except mysql.connector.Error:
        return []

# Get teacher statistics
def get_teacher_stats(teacher_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Get total classes
        cursor.execute("SELECT COUNT(*) FROM classes WHERE teacher_id = %s", (teacher_id,))
        total_classes = cursor.fetchone()[0]
        
        # Get total students across all classes
        cursor.execute("""
            SELECT COUNT(DISTINCT ce.student_id) 
            FROM class_enrollments ce 
            JOIN classes c ON ce.class_id = c.id 
            WHERE c.teacher_id = %s
        """, (teacher_id,))
        total_students = cursor.fetchone()[0]
        
        cursor.close()
        conn.close()
        
        return {
            'total_classes': total_classes,
            'total_students': total_students
        }
    except mysql.connector.Error:
        return {'total_classes': 0, 'total_students': 0}

# ==================== FACE RECOGNITION & ATTENDANCE FUNCTIONS ====================

# Save student face data
def save_student_face(student_id, face_data, image_count):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Check if face data already exists
        cursor.execute("SELECT id FROM student_faces WHERE student_id = %s", (student_id,))
        existing = cursor.fetchone()
        
        if existing:
            # Update existing face data
            cursor.execute(
                "UPDATE student_faces SET face_data = %s, image_count = %s, updated_at = NOW() WHERE student_id = %s",
                (face_data, image_count, student_id)
            )
        else:
            # Insert new face data
            cursor.execute(
                "INSERT INTO student_faces (student_id, face_data, image_count) VALUES (%s, %s, %s)",
                (student_id, face_data, image_count)
            )
        
        conn.commit()
        cursor.close()
        conn.close()
        return True
    except mysql.connector.Error:
        return False

# Get student face data
def get_student_face(student_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM student_faces WHERE student_id = %s", (student_id,))
        face_data = cursor.fetchone()
        cursor.close()
        conn.close()
        return face_data
    except mysql.connector.Error:
        return None

# Check if student has registered face
def has_registered_face(student_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT id FROM student_faces WHERE student_id = %s", (student_id,))
        result = cursor.fetchone()
        cursor.close()
        conn.close()
        return result is not None
    except mysql.connector.Error:
        return False

# Delete student face data
def delete_student_face(student_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM student_faces WHERE student_id = %s", (student_id,))
        conn.commit()
        cursor.close()
        conn.close()
        return True
    except mysql.connector.Error:
        return False

# Create attendance session
def create_attendance_session(class_id, teacher_id, session_date):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Get total students in class
        cursor.execute(
            "SELECT COUNT(*) FROM class_enrollments WHERE class_id = %s",
            (class_id,)
        )
        total_students = cursor.fetchone()[0]
        
        # Create session
        cursor.execute(
            "INSERT INTO attendance_sessions (class_id, teacher_id, session_date, session_time, total_students) VALUES (%s, %s, %s, CURTIME(), %s)",
            (class_id, teacher_id, session_date, total_students)
        )
        session_id = cursor.lastrowid
        
        # Mark all students as absent initially
        cursor.execute(
            """INSERT INTO attendance_records (session_id, student_id, status)
               SELECT %s, student_id, 'absent'
               FROM class_enrollments
               WHERE class_id = %s""",
            (session_id, class_id)
        )
        
        conn.commit()
        cursor.close()
        conn.close()
        return session_id
    except mysql.connector.Error:
        return None

# Mark student as present
def mark_attendance(session_id, student_id, confidence=None, manually_edited=False):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Update attendance record
        cursor.execute(
            "UPDATE attendance_records SET status = 'present', recognition_confidence = %s, manually_edited = %s, marked_at = NOW() WHERE session_id = %s AND student_id = %s",
            (confidence, manually_edited, session_id, student_id)
        )
        
        # Update session counts
        cursor.execute(
            """UPDATE attendance_sessions 
               SET present_count = (SELECT COUNT(*) FROM attendance_records WHERE session_id = %s AND status = 'present'),
                   absent_count = (SELECT COUNT(*) FROM attendance_records WHERE session_id = %s AND status = 'absent')
               WHERE id = %s""",
            (session_id, session_id, session_id)
        )
        
        conn.commit()
        cursor.close()
        conn.close()
        return True
    except mysql.connector.Error:
        return False

# Get attendance session by class and date
def get_attendance_session(class_id, session_date):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            "SELECT * FROM attendance_sessions WHERE class_id = %s AND session_date = %s",
            (class_id, session_date)
        )
        session = cursor.fetchone()
        cursor.close()
        conn.close()
        return session
    except mysql.connector.Error:
        return None

# Get attendance records for a session
def get_session_attendance(session_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        query = """
        SELECT ar.*, u.full_name, u.username
        FROM attendance_records ar
        JOIN users u ON ar.student_id = u.id
        WHERE ar.session_id = %s
        ORDER BY u.full_name
        """
        cursor.execute(query, (session_id,))
        records = cursor.fetchall()
        cursor.close()
        conn.close()
        return records
    except mysql.connector.Error:
        return []

# Get student attendance history
def get_student_attendance(student_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        query = """
        SELECT ar.*, ats.session_date, ats.session_time, c.subject_name, c.class_level, c.section
        FROM attendance_records ar
        JOIN attendance_sessions ats ON ar.session_id = ats.id
        JOIN classes c ON ats.class_id = c.id
        WHERE ar.student_id = %s
        ORDER BY ats.session_date DESC, ats.session_time DESC
        """
        cursor.execute(query, (student_id,))
        records = cursor.fetchall()
        cursor.close()
        conn.close()
        return records
    except mysql.connector.Error:
        return []

# Get class attendance history
def get_class_attendance_history(class_id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        query = """
        SELECT ats.*, u.full_name as teacher_name
        FROM attendance_sessions ats
        JOIN users u ON ats.teacher_id = u.id
        WHERE ats.class_id = %s
        ORDER BY ats.session_date DESC, ats.session_time DESC
        """
        cursor.execute(query, (class_id,))
        sessions = cursor.fetchall()
        cursor.close()
        conn.close()
        return sessions
    except mysql.connector.Error:
        return []