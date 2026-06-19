import os
from dotenv import load_dotenv
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

from fastapi import FastAPI, Depends, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
from sqlalchemy.orm import Session

from backend.database import init_db, get_db, Student, Faculty, Attendance, Marks, SemesterResult, Timetable, Assignment, Exam, Notification, Placement, Event, Fee, HallTicket
from backend.agents import CampusGenieAgents

# Initialize DB on Startup
init_db()

app = FastAPI(title="CampusGenie API", version="1.0.0")

# Enable CORS for frontend connectivity
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic Schemas
class LoginRequest(BaseModel):
    username: str
    password: str

class ChatRequest(BaseModel):
    query: str
    roll_number: str

class AttendanceUpdateRequest(BaseModel):
    roll_number: str
    subject: str
    attendance_percentage: float

class AssignmentCreateRequest(BaseModel):
    subject: str
    due_date: str
    department: str

class StudentCreateRequest(BaseModel):
    roll_number: str
    name: str
    department: str
    year: int
    semester: int
    section: str
    cgpa: float
    email: str

class FacultyCreateRequest(BaseModel):
    faculty_id: str
    name: str
    department: str
    subject: str

# Endpoints

@app.post("/api/auth/login")
def login(req: LoginRequest, db: Session = Depends(get_db)):
    username = req.username.strip()
    
    # 1. Check Admin
    if username.lower() == "admin":
        return {
            "role": "admin",
            "id": "admin",
            "name": "Administrator",
            "department": "All"
        }
    
    # 2. Check Student Roll
    student = db.query(Student).filter(Student.roll_number == username).first()
    if student:
        return {
            "role": "student",
            "id": student.roll_number,
            "name": student.name,
            "department": student.department
        }
        
    # 3. Check Faculty ID
    faculty = db.query(Faculty).filter(Faculty.faculty_id == username).first()
    if faculty:
        return {
            "role": "faculty",
            "id": faculty.faculty_id,
            "name": faculty.name,
            "department": faculty.department,
            "subject": faculty.subject
        }
        
    raise HTTPException(status_code=401, detail="Invalid Roll Number, Faculty ID, or Admin credentials.")

@app.get("/api/student/dashboard-data")
def get_student_dashboard(roll_number: str, db: Session = Depends(get_db)):
    student = db.query(Student).filter(Student.roll_number == roll_number).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found.")
        
    attendance = db.query(Attendance).filter(Attendance.student_id == student.id).all()
    marks = db.query(Marks).filter(Marks.student_id == student.id).all()
    results = db.query(SemesterResult).filter(SemesterResult.student_id == student.id).order_by(SemesterResult.semester).all()
    timetable = db.query(Timetable).all() # Filtered in frontend or backend
    assignments = db.query(Assignment).filter(Assignment.student_id == student.id).all()
    exams = db.query(Exam).all()
    notifications = db.query(Notification).order_by(Notification.date.desc()).all()
    placements = db.query(Placement).all()
    events = db.query(Event).all()
    fee = db.query(Fee).filter(Fee.student_id == student.id).first()
    hall_ticket = db.query(HallTicket).filter(HallTicket.student_id == student.id).first()

    return {
        "profile": {
            "name": student.name,
            "roll_number": student.roll_number,
            "department": student.department,
            "year": student.year,
            "semester": student.semester,
            "section": student.section,
            "cgpa": student.cgpa,
            "email": student.email
        },
        "attendance": [{"subject": a.subject, "percentage": a.attendance_percentage} for a in attendance],
        "marks": [{"subject": m.subject, "internal": m.internal_marks, "external": m.external_marks, "total": m.total_marks} for m in marks],
        "semester_results": [{"semester": r.semester, "sgpa": r.sgpa} for r in results],
        "timetable": [{"day": t.day, "period": t.period, "subject": t.subject, "faculty": t.faculty_name, "room": t.room} for t in timetable],
        "assignments": [{"id": a.id, "subject": a.subject, "due_date": a.due_date, "status": a.status} for a in assignments],
        "exams": [{"subject": e.subject, "date": e.exam_date, "time": e.exam_time, "hall": e.hall} for e in exams],
        "notifications": [{"title": n.title, "description": n.description, "priority": n.priority, "date": n.date} for n in notifications],
        "placements": [{"company": p.company, "role": p.role, "cgpa_required": p.cgpa_required, "deadline": p.deadline} for p in placements],
        "events": [{"name": e.event_name, "venue": e.venue, "date": e.date} for e in events],
        "fee": {"tuition_fee": fee.tuition_fee, "payment_status": fee.payment_status} if fee else None,
        "hall_ticket": {"number": hall_ticket.hall_ticket_number, "center": hall_ticket.exam_center} if hall_ticket else None
    }

@app.get("/api/student/success-score")
def get_student_score(roll_number: str, db: Session = Depends(get_db)):
    student = db.query(Student).filter(Student.roll_number == roll_number).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found.")
        
    engine = CampusGenieAgents(db)
    success = engine.calculate_success_score(student.id)
    risk = engine.get_academic_risk(student.id)
    
    return {
        "success": success,
        "risk": risk
    }

@app.get("/api/faculty/dashboard-data")
def get_faculty_dashboard(faculty_id: str, db: Session = Depends(get_db)):
    faculty = db.query(Faculty).filter(Faculty.faculty_id == faculty_id).first()
    if not faculty:
        raise HTTPException(status_code=404, detail="Faculty not found.")
        
    # Get students in the same department
    students = db.query(Student).filter(Student.department == faculty.department).all()
    
    # Get all assignments for these students
    student_ids = [s.id for s in students]
    assignments = db.query(Assignment).filter(Assignment.student_id.in_(student_ids)).all() if student_ids else []
    
    # Get attendance averages for department
    attendance = db.query(Attendance).filter(Attendance.student_id.in_(student_ids)).all() if student_ids else []
    
    student_list = []
    engine = CampusGenieAgents(db)
    for s in students:
        s_att = [a.attendance_percentage for a in attendance if a.student_id == s.id]
        avg_att = sum(s_att)/len(s_att) if s_att else 0
        risk = engine.get_academic_risk(s.id)
        student_list.append({
            "name": s.name,
            "roll_number": s.roll_number,
            "cgpa": s.cgpa,
            "average_attendance": round(avg_att, 2),
            "risk_status": risk["status"] if risk else "Low Risk",
            "warnings_count": len(risk["warnings"]) if risk else 0
        })

    return {
        "profile": {
            "name": faculty.name,
            "faculty_id": faculty.faculty_id,
            "department": faculty.department,
            "subject": faculty.subject
        },
        "students": student_list,
        "assignments": [
            {
                "id": a.id,
                "student_name": a.student.name,
                "student_roll": a.student.roll_number,
                "subject": a.subject,
                "due_date": a.due_date,
                "status": a.status
            }
            for a in assignments
        ]
    }

@app.post("/api/faculty/attendance")
def update_attendance(req: AttendanceUpdateRequest, db: Session = Depends(get_db)):
    student = db.query(Student).filter(Student.roll_number == req.roll_number).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found.")
        
    record = db.query(Attendance).filter(
        Attendance.student_id == student.id,
        Attendance.subject == req.subject
    ).first()
    
    if record:
        record.attendance_percentage = req.attendance_percentage
    else:
        record = Attendance(
            student_id=student.id,
            subject=req.subject,
            attendance_percentage=req.attendance_percentage
        )
        db.add(record)
        
    db.commit()
    return {"message": f"Attendance for {student.name} in {req.subject} updated to {req.attendance_percentage}%."}

@app.post("/api/faculty/assignment")
def create_assignment(req: AssignmentCreateRequest, db: Session = Depends(get_db)):
    # Assign this to all students in the department
    students = db.query(Student).filter(Student.department == req.department).all()
    if not students:
        raise HTTPException(status_code=404, detail="No students found in this department.")
        
    for s in students:
        assign = Assignment(
            student_id=s.id,
            subject=req.subject,
            due_date=req.due_date,
            status="Pending"
        )
        db.add(assign)
        
    db.commit()
    return {"message": f"Assignment in {req.subject} assigned to {len(students)} students in {req.department}."}

@app.get("/api/admin/dashboard-data")
def get_admin_dashboard(db: Session = Depends(get_db)):
    students = db.query(Student).all()
    faculties = db.query(Faculty).all()
    
    # Metrics
    total_students = len(students)
    total_faculty = len(faculties)
    
    # Calculate global average attendance
    all_attendance = db.query(Attendance).all()
    avg_attendance = sum(a.attendance_percentage for a in all_attendance) / len(all_attendance) if all_attendance else 0
    
    # Academic risk listing
    at_risk_students = []
    engine = CampusGenieAgents(db)
    for s in students:
        risk = engine.get_academic_risk(s.id)
        if risk and risk["is_at_risk"]:
            at_risk_students.append({
                "name": s.name,
                "roll_number": s.roll_number,
                "department": s.department,
                "warnings": risk["warnings"]
            })
            
    # Department distribution
    depts = {}
    for s in students:
        depts[s.department] = depts.get(s.department, 0) + 1

    return {
        "metrics": {
            "total_students": total_students,
            "total_faculty": total_faculty,
            "average_attendance": round(avg_attendance, 2),
            "at_risk_count": len(at_risk_students)
        },
        "at_risk_students": at_risk_students,
        "departments": [{"name": k, "count": v} for k, v in depts.items()],
        "students": [
            {
                "roll_number": s.roll_number,
                "name": s.name,
                "department": s.department,
                "year": s.year,
                "cgpa": s.cgpa
            }
            for s in students
        ],
        "faculty": [
            {
                "faculty_id": f.faculty_id,
                "name": f.name,
                "department": f.department,
                "subject": f.subject
            }
            for f in faculties
        ]
    }

@app.post("/api/admin/students")
def create_student(req: StudentCreateRequest, db: Session = Depends(get_db)):
    existing = db.query(Student).filter(Student.roll_number == req.roll_number).first()
    if existing:
        raise HTTPException(status_code=400, detail="Student with this Roll Number already exists.")
        
    s = Student(
        roll_number=req.roll_number,
        name=req.name,
        department=req.department,
        year=req.year,
        semester=req.semester,
        section=req.section,
        cgpa=req.cgpa,
        email=req.email
    )
    db.add(s)
    db.commit()
    
    # Initialize basic tuition fee and empty hall ticket for new students
    fee = Fee(student_id=s.id, tuition_fee=120000.0, payment_status="Pending")
    ht = HallTicket(student_id=s.id, hall_ticket_number=f"HT{req.roll_number}", exam_center="Campus Examination Hall")
    db.add(fee)
    db.add(ht)
    
    # Seed default attendance for some default subjects so they aren't blank
    db.add(Attendance(student_id=s.id, subject="Cryptography and Network Security", attendance_percentage=75.0))
    db.add(Attendance(student_id=s.id, subject="Machine Learning", attendance_percentage=75.0))
    
    db.commit()
    return {"message": f"Student {req.name} successfully created."}

@app.post("/api/admin/faculty")
def create_faculty(req: FacultyCreateRequest, db: Session = Depends(get_db)):
    existing = db.query(Faculty).filter(Faculty.faculty_id == req.faculty_id).first()
    if existing:
        raise HTTPException(status_code=400, detail="Faculty with this ID already exists.")
        
    f = Faculty(
        faculty_id=req.faculty_id,
        name=req.name,
        department=req.department,
        subject=req.subject
    )
    db.add(f)
    db.commit()
    return {"message": f"Faculty {req.name} successfully created."}

@app.post("/api/chat")
def chat(req: ChatRequest, x_gemini_key: Optional[str] = Header(None), db: Session = Depends(get_db)):
    engine = CampusGenieAgents(db)
    
    # Run agentic system with key from header if supplied, else env
    response = engine.run_agentic_flow(
        query=req.query,
        student_roll=req.roll_number,
        api_key=x_gemini_key
    )
    
    # Fetch route intent debug detail to show routing path in UI chat log!
    route = engine.route_query(req.query, api_key=x_gemini_key)
    
    return {
        "response": response,
        "route": route
    }
