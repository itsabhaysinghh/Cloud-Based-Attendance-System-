import datetime
import os
import uuid
import logging
import json
import math
import cv2
import random
import string
import numpy as np
from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.utils import secure_filename
from deepface import DeepFace

# Flask app setup
app = Flask(__name__)
app.secret_key = ''.join(random.choice(string.ascii_letters + string.digits) for _ in range(32))
CORS(app)

# Directories
REGISTERED_FOLDER = os.path.join(os.getcwd(), "registered_faces")
CAPTURED_FOLDER = os.path.join(os.getcwd(), "captured_faces")
os.makedirs(REGISTERED_FOLDER, exist_ok=True)
os.makedirs(CAPTURED_FOLDER, exist_ok=True)

# Database files
FACE_DB_PATH = os.path.join(os.getcwd(), "face_db.json")
STUDENT_DB_PATH = os.path.join(os.getcwd(), "student_db.json")
ATTENDANCE_LOG_PATH = os.path.join(os.getcwd(), "attendance_log.json")

# Logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[logging.FileHandler("app.log"), logging.StreamHandler()]
)
logger = logging.getLogger(__name__)

# Initialize DBs
def initialize_db_files():
    for path in [FACE_DB_PATH, STUDENT_DB_PATH, ATTENDANCE_LOG_PATH]:
        if not os.path.exists(path):
            with open(path, 'w') as f:
                json.dump({}, f)

initialize_db_files()

# Pre-load DeepFace model to avoid first-request lag
logger.info("Loading DeepFace model (VGG-Face)... this may take a moment.")
try:
    # We build it once to cache it in memory (DeepFace uses lru_cache or singletons internally usually)
    DeepFace.build_model("VGG-Face")
    logger.info("DeepFace model loaded successfully.")
except Exception as e:
    logger.error(f"Error loading DeepFace model: {e}")

@app.route('/api/detect-face', methods=['POST'])
def detect_face():
    if 'image' not in request.files:
        return jsonify({"error": "No image uploaded"}), 400
    
    file = request.files['image']
    filename = f"captured_{uuid.uuid4()}.jpg"
    path = os.path.join(CAPTURED_FOLDER, filename)
    file.save(path)
    
    try:
        # Verify a face exists using DeepFace
        # enforce_detection=True ensures we actually see a face
        # We use a faster detector for detection if possible, or same VGG
        # 'opencv' backend is fast for detection
        logger.info(f"Detecting face in {filename}...")
        
        # We just want to know if there is a face. extract_faces returns a list.
        # Use 'opencv' or 'ssd' or 'mtcnn'. 'opencv' is default and fast.
        faces = DeepFace.extract_faces(img_path=path, detector_backend='opencv', enforce_detection=True)
        
        if not faces:
             # Should be caught by enforce_detection=True (raises ValueErr)
             return jsonify([]), 200

        # Return the face ID (filename) as the identifier
        return jsonify([{"faceId": f"file:{filename}"}]), 200

    except ValueError:
        logger.warning("No face detected by DeepFace")
        return jsonify([]), 200
    except Exception as e:
        logger.error(f"Error in detect_face: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/verify-face', methods=['POST'])
def verify_face():
    data = request.json
    face_id1 = data.get('faceId1') # Registered (Reference)
    face_id2 = data.get('faceId2') # Captured (Probe)
    student_id = data.get('studentId')
    
    if not face_id1 or not face_id2:
        return jsonify({"error": "Missing face IDs"}), 400

    # Parse filenames from IDs (assuming format "file:filename.jpg")
    # Actually, for registered faces, face_id1 might be from the old system (face_uuid).
    # We need to handle that.
    # If the system sends "face_..." it might be old. 
    # BUT, the frontend sends what `detect_face` returns.
    # The `detect_face` above returns "file:filename".
    # The student record likely contains the "faceId" from registration.
    
    # helper to resolve path
    def resolve_path(face_id):
        if face_id.startswith("file:"):
            fname = face_id.split(":", 1)[1]
            # Check both folders
            p1 = os.path.join(CAPTURED_FOLDER, fname)
            if os.path.exists(p1): return p1
            p2 = os.path.join(REGISTERED_FOLDER, fname)
            if os.path.exists(p2): return p2
        # Fallback for old system or if logic differs
        # Maybe it's just a filename
        p3 = os.path.join(CAPTURED_FOLDER, face_id)
        if os.path.exists(p3): return p3
        return None

    path1 = resolve_path(face_id1)
    path2 = resolve_path(face_id2)
    
    if not path1 or not path2:
        logger.error(f"Could not find images for {face_id1} or {face_id2}")
        return jsonify({"isIdentical": False, "message": "Images not found"}), 404

    try:
        logger.info(f"Verifying {path1} vs {path2}")
        result = DeepFace.verify(
            img1_path=path1, 
            img2_path=path2, 
            model_name="VGG-Face", 
            detector_backend="opencv",
            distance_metric="cosine",
            enforce_detection=False # We already detected faces in detect_face
        )
        
        verified = result['verified']
        distance = result['distance']
        threshold = result['threshold']
        
        logger.info(f"DeepFace result: verified={verified}, distance={distance}, threshold={threshold}")
        
        # Log attendance if successful
        if verified:
            log_attendance(student_id, "present")
            return jsonify({
                "isIdentical": True,
                "confidence": 1.0 - distance, # approximation
                "message": "Student is present"
            })
        else:
             # log absent?
             return jsonify({
                 "isIdentical": False,
                 "confidence": 1.0 - distance,
                 "message": "Face mismatch - Student absent"
             })

    except Exception as e:
        logger.error(f"Verification error: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/register-student', methods=['POST'])
def register_student():
    # This is a new endpoint to handle saving the image permanently
    if 'image' not in request.files:
        return jsonify({"error": "No image"}), 400
    
    file = request.files['image']
    student_id = request.form.get('studentId')
    
    filename = f"registered_{student_id}_{uuid.uuid4()}.jpg"
    path = os.path.join(REGISTERED_FOLDER, filename)
    file.save(path)
    
    # Return the new face ID
    return jsonify({
        "success": True, 
        "faceId": f"file:{filename}",
        "message": "Student registered"
    })

def log_attendance(student_id, status):
    # Simple log handling
    try:
        with open(ATTENDANCE_LOG_PATH, 'r') as f:
            logs = json.load(f)
            
        today = datetime.date.today().isoformat()
        if today not in logs: logs[today] = []
        
        # Check if already logged?
        # For simplicity, just append
        logs[today].append({
            "student_id": student_id,
            "status": status,
            "time": datetime.datetime.now().isoformat()
        })
        
        with open(ATTENDANCE_LOG_PATH, 'w') as f:
            json.dump(logs, f, indent=2)
        with open(ATTENDANCE_LOG_PATH, 'w') as f:
            json.dump(logs, f, indent=2)
    except Exception as e:
        logger.error(f"Error logging attendance: {e}")

# --- MOCK DATA GENERATORS FOR COLLEGE PORTAL ---

def get_mock_timetable(student_id):
    # Static mock schedule
    return {
        "Monday": [
            {"time": "09:00 - 10:00", "subject": "Data Structures", "location": "Room 301"},
            {"time": "10:00 - 11:00", "subject": "Operating Systems", "location": "Lab A"},
            {"time": "11:15 - 12:15", "subject": "Mathematics IV", "location": "Room 204"}
        ],
        "Tuesday": [
            {"time": "09:00 - 11:00", "subject": "Web Development Lab", "location": "Lab B"},
            {"time": "11:15 - 12:15", "subject": "Database Systems", "location": "Room 305"}
        ],
        "Wednesday": [
            {"time": "09:00 - 10:00", "subject": "Data Structures", "location": "Room 301"},
            {"time": "10:00 - 11:00", "subject": "Operating Systems", "location": "Room 305"},
            {"time": "14:00 - 16:00", "subject": "Soft Skills", "location": "Seminar Hall"}
        ],
        "Thursday": [
            {"time": "09:00 - 10:00", "subject": "Mathematics IV", "location": "Room 204"},
            {"time": "10:00 - 11:00", "subject": "Database Systems", "location": "Room 305"},
            {"time": "14:00 - 17:00", "subject": "Major Project", "location": "Innovation Center"}
        ],
        "Friday": [
            {"time": "09:00 - 11:00", "subject": "Machine Learning", "location": "Room 401"},
            {"time": "11:15 - 12:15", "subject": "Cloud Computing", "location": "Room 402"}
        ]
    }

def get_mock_marks(student_id):
    return [
        {"semester": "Sem 5", "subject": "Data Structures", "marks": 85, "grade": "A", "credits": 4},
        {"semester": "Sem 5", "subject": "Operating Systems", "marks": 78, "grade": "B+", "credits": 4},
        {"semester": "Sem 5", "subject": "Database Systems", "marks": 92, "grade": "O", "credits": 3},
        {"semester": "Sem 4", "subject": "Algorithms", "marks": 88, "grade": "A+", "credits": 4},
        {"semester": "Sem 4", "subject": "Computer Networks", "marks": 75, "grade": "B", "credits": 3}
    ]

def get_mock_fees(student_id):
    return [
        {"id": "F101", "description": "Semester 5 Tuition Fee", "amount": 45000, "dueDate": "2025-08-15", "status": "Paid", "paymentDate": "2025-08-10"},
        {"id": "F102", "description": "Exam Fee (Dec 2025)", "amount": 1500, "dueDate": "2025-11-20", "status": "Pending", "paymentDate": None},
        {"id": "F103", "description": "Hostel Fee (Sem 5)", "amount": 25000, "dueDate": "2025-09-01", "status": "Overdue", "paymentDate": None}
    ]

def get_mock_library(student_id):
    return [
        {"id": "B001", "confirmDate": "2025-09-10", "returnDate": "2025-09-24", "title": "Introduction to Algorithms", "status": "Borrowed"},
        {"id": "B002", "confirmDate": "2025-08-01", "returnDate": "2025-08-15", "title": "Clean Code", "status": "Returned"}
    ]

# --- NEW API ENDPOINTS ---

@app.route('/api/student/<student_id>/details', methods=['GET'])
def get_student_details(student_id):
    # In a real app, query DB. For now mock.
    return jsonify({
        "id": student_id,
        "program": "B.Tech Computer Science",
        "batch": "2023-2027",
        "semester": 5,
        "cgpa": 8.5,
        "attendance_percentage": 87.5
    })

@app.route('/api/student/<student_id>/timetable', methods=['GET'])
def get_student_timetable(student_id):
    return jsonify(get_mock_timetable(student_id))

@app.route('/api/student/<student_id>/marks', methods=['GET'])
def get_student_marks(student_id):
    return jsonify(get_mock_marks(student_id))

@app.route('/api/student/<student_id>/fees', methods=['GET'])
def get_student_fees(student_id):
    return jsonify(get_mock_fees(student_id))

@app.route('/api/student/<student_id>/library', methods=['GET'])
def get_student_library(student_id):
    return jsonify(get_mock_library(student_id))

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)