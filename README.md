# VisionRoll 
A web-based attendance system that uses face recognition to automatically mark student attendance in real time.

## Tech Stack
- **Backend:** Python 3.11, Flask 2.3
- **Face Recognition:** OpenCV (Haar Cascade + LBPH)
- **Database:** MySQL
- **Frontend:** HTML, CSS, JavaScript, Jinja2

## Features
- Real-time face recognition attendance via webcam
- User roles: Admin, Teacher, Student
- Admin: manage users, classes, and face registration
- Teacher: take attendance, manual override, view class history
- Student dashboard: view personal attendance and enrolled classes
- Secret-key protected admin registration (first admin becomes superadmin)
- Minimum 10 face images required per student for registration

## Installation

```bash
# 1. Clone the repo
git clone https://github.com/manita0/visionroll.git
cd visionroll

# 2. Install dependencies
pip install -r requirements.txt

# 3. Copy .env.example to .env and fill in your MySQL credentials and secret key
cp .env.example .env

# 4. Set up the database
mysql -u root -p < database/init_db.sql
mysql -u root -p < database/create_classes_tables.sql
mysql -u root -p < database/attendance_tables.sql

# 5. Run the app
python run.py
```

Open your browser at `http://localhost:5000`

## Admin Access
- Go to http://localhost:5000/register and use the secret key (SCHOOL2026) to register.
- The first person to register becomes superadmin.

## Notes
- Minimum **10 face images** required per student for face registration
- Webcam must be connected to the server machine
- Runs on local network only

