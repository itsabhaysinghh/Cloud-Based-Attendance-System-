# Cloud-Based Student Attendance System

A full-stack attendance project that uses face embeddings to register students, compare a captured face against a registered face, and record attendance when the comparison matches.

## Architecture

```text
React + TypeScript frontend
          |
          | HTTP / JSON / image upload
          v
Flask REST API
          |
          +--> DeepFace / FaceNet embeddings
          +--> OpenCV image handling
          +--> In-memory embedding cache
          +--> JSON files for students, faces, and attendance
```

## Features in the current backend

- Detect a face in an uploaded image
- Register a student using a student ID and face image
- Generate and cache a FaceNet embedding
- Compare registered and captured embeddings using cosine distance
- Record a timestamp when a match is accepted
- Retrieve attendance records
- Expose a health-check endpoint
- Reset locally stored face and attendance data

The backend currently uses the **FaceNet** model with the OpenCV detector and a cosine-distance threshold configured in `backend/app.py`.

## Technology

| Layer | Stack |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS |
| Backend | Python, Flask, Flask-CORS |
| Face processing | DeepFace, FaceNet, OpenCV, NumPy |
| Storage | JSON files and local image directories |
| Deployment support | Gunicorn, Render configuration |

## Repository structure

```text
Cloud-Based-Attendance-System-/
├── backend/
│   ├── app.py
│   ├── requirements.txt
│   ├── face_db.json          # created/used at runtime
│   ├── student_db.json      # created/used at runtime
│   └── attendance_log.json  # created/used at runtime
├── frontend/
│   ├── src/
│   ├── package.json
│   └── vite.config.ts
└── render.yaml
```

## Run locally

### 1. Start the backend

```bash
cd backend
python -m venv .venv
```

Activate the environment and install dependencies:

```bash
# Windows PowerShell
.venv\Scripts\Activate.ps1

# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
python app.py
```

The Flask API starts on port `5000`.

### 2. Start the frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Use the local URL printed by Vite. The frontend must be configured to call the Flask API.

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/detect-face` | Accept an image and return a detected-face reference |
| POST | `/api/register-student` | Register a student ID and face image |
| POST | `/api/verify-face` | Compare two face references and record attendance on a match |
| GET | `/api/attendance` | Return the attendance log |
| GET | `/api/health` | Return API/model/cache status |
| POST | `/api/reset-data` | Delete registered/captured face files and reset JSON data |

## Important limitations and responsible use

- The current implementation stores face images, embeddings, and attendance in local files. It is a prototype storage approach, not a multi-user production database.
- Face matching can produce false matches or false rejections. The configured threshold needs validation with representative data before real use.
- The current API includes a reset endpoint and should not be exposed publicly without authentication and authorization.
- Face images and embeddings are sensitive biometric data. Obtain informed consent, restrict access, define a retention policy, and secure storage and transport before using real student data.
- This project is a demonstration and should not be used as the sole basis for consequential attendance or disciplinary decisions.

---

<p align="center"><i>Exploring computer vision for streamlined attendance workflows.</i></p>
