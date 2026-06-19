import os
from sqlalchemy import create_engine, Column, Integer, String, Float, ForeignKey, Boolean
from sqlalchemy.orm import declarative_base, sessionmaker, relationship

DATABASE_URL = "sqlite:///campus_genie.db"

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Models Definition
class Student(Base):
    __tablename__ = "students"
    id = Column(Integer, primary_key=True, index=True)
    roll_number = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    department = Column(String, nullable=False) # e.g., CSE, ECE, EEE
    year = Column(Integer, nullable=False) # 1, 2, 3, 4
    semester = Column(Integer, nullable=False) # 1, 2
    section = Column(String, nullable=False) # A, B, C
    cgpa = Column(Float, nullable=False)
    email = Column(String, nullable=False)

    attendance = relationship("Attendance", back_populates="student", cascade="all, delete-orphan")
    marks = relationship("Marks", back_populates="student", cascade="all, delete-orphan")
    results = relationship("SemesterResult", back_populates="student", cascade="all, delete-orphan")
    assignments = relationship("Assignment", back_populates="student", cascade="all, delete-orphan")
    fees = relationship("Fee", back_populates="student", cascade="all, delete-orphan")
    hall_ticket = relationship("HallTicket", uselist=False, back_populates="student", cascade="all, delete-orphan")

class Faculty(Base):
    __tablename__ = "faculty"
    id = Column(Integer, primary_key=True, index=True)
    faculty_id = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    department = Column(String, nullable=False)
    subject = Column(String, nullable=False)

class Attendance(Base):
    __tablename__ = "attendance"
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    subject = Column(String, nullable=False)
    attendance_percentage = Column(Float, nullable=False)

    student = relationship("Student", back_populates="attendance")

class Marks(Base):
    __tablename__ = "marks"
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    subject = Column(String, nullable=False)
    internal_marks = Column(Float, nullable=False)
    external_marks = Column(Float, nullable=False)
    total_marks = Column(Float, nullable=False)

    student = relationship("Student", back_populates="marks")

class SemesterResult(Base):
    __tablename__ = "semester_results"
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    semester = Column(Integer, nullable=False)
    sgpa = Column(Float, nullable=False)

    student = relationship("Student", back_populates="results")

class Timetable(Base):
    __tablename__ = "timetable"
    id = Column(Integer, primary_key=True, index=True)
    day = Column(String, nullable=False) # Monday, Tuesday, etc.
    period = Column(Integer, nullable=False) # 1, 2, 3, 4, 5, 6
    subject = Column(String, nullable=False)
    faculty_name = Column(String, nullable=False)
    room = Column(String, nullable=False)

class Assignment(Base):
    __tablename__ = "assignments"
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    subject = Column(String, nullable=False)
    due_date = Column(String, nullable=False) # YYYY-MM-DD
    status = Column(String, nullable=False) # Pending, Completed

    student = relationship("Student", back_populates="assignments")

class Exam(Base):
    __tablename__ = "exams"
    id = Column(Integer, primary_key=True, index=True)
    subject = Column(String, nullable=False)
    exam_date = Column(String, nullable=False) # YYYY-MM-DD
    exam_time = Column(String, nullable=False)
    hall = Column(String, nullable=False)

class Notification(Base):
    __tablename__ = "notifications"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(String, nullable=False)
    priority = Column(String, nullable=False) # High, Medium, Low
    date = Column(String, nullable=False) # YYYY-MM-DD

class Placement(Base):
    __tablename__ = "placements"
    id = Column(Integer, primary_key=True, index=True)
    company = Column(String, nullable=False)
    role = Column(String, nullable=False)
    cgpa_required = Column(Float, nullable=False)
    deadline = Column(String, nullable=False) # YYYY-MM-DD

class Event(Base):
    __tablename__ = "events"
    id = Column(Integer, primary_key=True, index=True)
    event_name = Column(String, nullable=False)
    venue = Column(String, nullable=False)
    date = Column(String, nullable=False) # YYYY-MM-DD

class Fee(Base):
    __tablename__ = "fees"
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    tuition_fee = Column(Float, nullable=False)
    payment_status = Column(String, nullable=False) # Paid, Unpaid, Pending

    student = relationship("Student", back_populates="fees")

class HallTicket(Base):
    __tablename__ = "hall_tickets"
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False, unique=True)
    hall_ticket_number = Column(String, nullable=False, unique=True)
    exam_center = Column(String, nullable=False)

    student = relationship("Student", back_populates="hall_ticket")

# Create tables
def init_db():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # Check if database is already seeded
        if db.query(Student).count() == 0:
            print("Seeding database...")
            
            # Seed Students
            s1 = Student(roll_number="21031A0501", name="Aditya Vardhan", department="CSE", year=4, semester=2, section="A", cgpa=8.45, email="aditya.v@campusgenie.edu")
            s2 = Student(roll_number="21031A0502", name="Bhavana Rao", department="CSE", year=4, semester=2, section="A", cgpa=9.12, email="bhavana.r@campusgenie.edu")
            s3 = Student(roll_number="22031A0401", name="Chaitanya Kumar", department="ECE", year=3, semester=2, section="B", cgpa=7.21, email="chaitanya.k@campusgenie.edu")
            s4 = Student(roll_number="23031A0201", name="Divya Reddy", department="EEE", year=2, semester=2, section="C", cgpa=6.85, email="divya.r@campusgenie.edu")
            
            db.add_all([s1, s2, s3, s4])
            db.commit() # Commit to get IDs

            # Seed Faculty
            f1 = Faculty(faculty_id="F101", name="Dr. K. Srinivas", department="CSE", subject="Cryptography and Network Security")
            f2 = Faculty(faculty_id="F102", name="Dr. P. Anitha", department="CSE", subject="Machine Learning")
            f3 = Faculty(faculty_id="F103", name="Mr. M. Ramesh", department="ECE", subject="Digital Signal Processing")
            f4 = Faculty(faculty_id="F104", name="Dr. S. Radhika", department="EEE", subject="Power Systems")

            db.add_all([f1, f2, f3, f4])

            # Seed Attendance
            db.add_all([
                # Aditya Vardhan (ID: 1)
                Attendance(student_id=s1.id, subject="Cryptography and Network Security", attendance_percentage=84.0),
                Attendance(student_id=s1.id, subject="Machine Learning", attendance_percentage=78.0),
                Attendance(student_id=s1.id, subject="Software Architecture", attendance_percentage=88.0),
                Attendance(student_id=s1.id, subject="Cyber Security Lab", attendance_percentage=92.0),
                
                # Bhavana Rao (ID: 2)
                Attendance(student_id=s2.id, subject="Cryptography and Network Security", attendance_percentage=95.0),
                Attendance(student_id=s2.id, subject="Machine Learning", attendance_percentage=92.0),
                Attendance(student_id=s2.id, subject="Software Architecture", attendance_percentage=94.0),
                Attendance(student_id=s2.id, subject="Cyber Security Lab", attendance_percentage=98.0),
                
                # Chaitanya Kumar (ID: 3)
                Attendance(student_id=s3.id, subject="Digital Signal Processing", attendance_percentage=71.5),
                Attendance(student_id=s3.id, subject="Microcontrollers", attendance_percentage=64.0),
                Attendance(student_id=s3.id, subject="Embedded Systems", attendance_percentage=76.0),
                
                # Divya Reddy (ID: 4)
                Attendance(student_id=s4.id, subject="Power Systems", attendance_percentage=68.0),
                Attendance(student_id=s4.id, subject="Control Systems", attendance_percentage=58.0),
                Attendance(student_id=s4.id, subject="Electrical Machines", attendance_percentage=72.0),
            ])

            # Seed Marks
            db.add_all([
                # Aditya Vardhan (ID: 1)
                Marks(student_id=s1.id, subject="Cryptography and Network Security", internal_marks=22, external_marks=52, total_marks=74),
                Marks(student_id=s1.id, subject="Machine Learning", internal_marks=18, external_marks=48, total_marks=66),
                Marks(student_id=s1.id, subject="Software Architecture", internal_marks=24, external_marks=61, total_marks=85),
                
                # Bhavana Rao (ID: 2)
                Marks(student_id=s2.id, subject="Cryptography and Network Security", internal_marks=25, external_marks=68, total_marks=93),
                Marks(student_id=s2.id, subject="Machine Learning", internal_marks=24, external_marks=65, total_marks=89),
                Marks(student_id=s2.id, subject="Software Architecture", internal_marks=25, external_marks=67, total_marks=92),
                
                # Chaitanya Kumar (ID: 3)
                Marks(student_id=s3.id, subject="Digital Signal Processing", internal_marks=14, external_marks=32, total_marks=46),
                Marks(student_id=s3.id, subject="Microcontrollers", internal_marks=12, external_marks=30, total_marks=42),
                Marks(student_id=s3.id, subject="Embedded Systems", internal_marks=19, external_marks=45, total_marks=64),
                
                # Divya Reddy (ID: 4)
                Marks(student_id=s4.id, subject="Power Systems", internal_marks=11, external_marks=28, total_marks=39),
                Marks(student_id=s4.id, subject="Control Systems", internal_marks=9, external_marks=24, total_marks=33),
                Marks(student_id=s4.id, subject="Electrical Machines", internal_marks=16, external_marks=35, total_marks=51),
            ])

            # Seed SemesterResults
            db.add_all([
                # Aditya
                SemesterResult(student_id=s1.id, semester=1, sgpa=8.2),
                SemesterResult(student_id=s1.id, semester=2, sgpa=8.3),
                SemesterResult(student_id=s1.id, semester=3, sgpa=8.5),
                SemesterResult(student_id=s1.id, semester=4, sgpa=8.4),
                SemesterResult(student_id=s1.id, semester=5, sgpa=8.6),
                SemesterResult(student_id=s1.id, semester=6, sgpa=8.5),
                SemesterResult(student_id=s1.id, semester=7, sgpa=8.35),
                
                # Bhavana
                SemesterResult(student_id=s2.id, semester=1, sgpa=9.0),
                SemesterResult(student_id=s2.id, semester=2, sgpa=9.1),
                SemesterResult(student_id=s2.id, semester=3, sgpa=9.2),
                SemesterResult(student_id=s2.id, semester=4, sgpa=8.9),
                SemesterResult(student_id=s2.id, semester=5, sgpa=9.3),
                SemesterResult(student_id=s2.id, semester=6, sgpa=9.2),
                SemesterResult(student_id=s2.id, semester=7, sgpa=9.15),
                
                # Chaitanya
                SemesterResult(student_id=s3.id, semester=1, sgpa=7.0),
                SemesterResult(student_id=s3.id, semester=2, sgpa=7.1),
                SemesterResult(student_id=s3.id, semester=3, sgpa=7.3),
                SemesterResult(student_id=s3.id, semester=4, sgpa=7.2),
                SemesterResult(student_id=s3.id, semester=5, sgpa=7.25),
                
                # Divya
                SemesterResult(student_id=s4.id, semester=1, sgpa=6.9),
                SemesterResult(student_id=s4.id, semester=2, sgpa=6.8),
                SemesterResult(student_id=s4.id, semester=3, sgpa=6.85),
            ])

            # Seed Timetable (Weekly periods)
            days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
            subjects = [
                ("Cryptography and Network Security", "Dr. K. Srinivas", "LH-301"),
                ("Machine Learning", "Dr. P. Anitha", "LH-301"),
                ("Software Architecture", "Dr. K. Srinivas", "LH-302"),
                ("Cyber Security Lab", "Dr. K. Srinivas", "Lab-4"),
                ("Aptitude & Reasoning", "Mr. V. Kiran", "Seminar Hall-1"),
                ("Technical Seminar", "Dr. P. Anitha", "LH-301")
            ]
            for d in days:
                db.add(Timetable(day=d, period=1, subject=subjects[0][0], faculty_name=subjects[0][1], room=subjects[0][2]))
                db.add(Timetable(day=d, period=2, subject=subjects[1][0], faculty_name=subjects[1][1], room=subjects[1][2]))
                db.add(Timetable(day=d, period=3, subject=subjects[2][0], faculty_name=subjects[2][1], room=subjects[2][2]))
                db.add(Timetable(day=d, period=4, subject="Lunch Break", faculty_name="-", room="-"))
                db.add(Timetable(day=d, period=5, subject=subjects[3][0], faculty_name=subjects[3][1], room=subjects[3][2]))
                db.add(Timetable(day=d, period=6, subject=subjects[4][0] if d in ["Monday", "Wednesday"] else subjects[5][0], faculty_name=subjects[4][1] if d in ["Monday", "Wednesday"] else subjects[5][1], room=subjects[4][2] if d in ["Monday", "Wednesday"] else subjects[5][2]))

            # Seed Assignments
            db.add_all([
                # Aditya Vardhan (ID: 1)
                Assignment(student_id=s1.id, subject="Machine Learning", due_date="2026-06-22", status="Pending"),
                Assignment(student_id=s1.id, subject="Cryptography and Network Security", due_date="2026-06-20", status="Pending"),
                Assignment(student_id=s1.id, subject="Software Architecture", due_date="2026-06-15", status="Completed"),
                
                # Bhavana Rao (ID: 2)
                Assignment(student_id=s2.id, subject="Machine Learning", due_date="2026-06-22", status="Completed"),
                Assignment(student_id=s2.id, subject="Cryptography and Network Security", due_date="2026-06-20", status="Pending"),
                Assignment(student_id=s2.id, subject="Software Architecture", due_date="2026-06-15", status="Completed"),

                # Chaitanya Kumar (ID: 3)
                Assignment(student_id=s3.id, subject="Digital Signal Processing", due_date="2026-06-21", status="Pending"),
                Assignment(student_id=s3.id, subject="Microcontrollers", due_date="2026-06-24", status="Pending"),

                # Divya Reddy (ID: 4)
                Assignment(student_id=s4.id, subject="Power Systems", due_date="2026-06-22", status="Pending"),
                Assignment(student_id=s4.id, subject="Control Systems", due_date="2026-06-19", status="Pending"),
            ])

            # Seed Exams
            db.add_all([
                Exam(subject="Cryptography and Network Security", exam_date="2026-06-25", exam_time="10:00 AM - 01:00 PM", hall="Block-A 402"),
                Exam(subject="Machine Learning", exam_date="2026-06-27", exam_time="10:00 AM - 01:00 PM", hall="Block-A 402"),
                Exam(subject="Software Architecture", exam_date="2026-06-29", exam_time="10:00 AM - 01:00 PM", hall="Block-A 402"),
            ])

            # Seed Notifications
            db.add_all([
                Notification(title="Campus Recruitment Drive - Google", description="Google is visiting for off-campus placements. CTC: 24 LPA. Eligibility: CGPA >= 8.5, Department: CSE/ECE.", priority="High", date="2026-06-15"),
                Notification(title="Mid-Term Examinations Schedule", description="Schedule for final mid-term examinations has been posted. Please collect hall tickets from the department office.", priority="High", date="2026-06-16"),
                Notification(title="Annual Sports Meet 2026", description="Sports registrations are open for the annual meet starting next month. Contact sports coordinator.", priority="Medium", date="2026-06-14"),
                Notification(title="Seminar on AI for Earth", description="Guest lecture by Dr. Alan on AI and Climate Science at Seminar Hall 1, 2:00 PM.", priority="Low", date="2026-06-17"),
            ])

            # Seed Placements
            db.add_all([
                Placement(company="Google", role="Software Engineer", cgpa_required=8.5, deadline="2026-06-25"),
                Placement(company="Microsoft", role="Software Engineer Intern", cgpa_required=8.0, deadline="2026-06-22"),
                Placement(company="TCS", role="Systems Engineer", cgpa_required=6.5, deadline="2026-06-30"),
                Placement(company="Accenture", role="Associate Software Engineer", cgpa_required=6.0, deadline="2026-07-02"),
            ])

            # Seed Events
            db.add_all([
                Event(event_name="TechnoFest 2026", venue="Main Auditorium", date="2026-06-24"),
                Event(event_name="Alumni Meet 2026", venue="Seminar Hall 2", date="2026-06-28"),
                Event(event_name="Hackathon - CodeRed", venue="CSE Seminar Hall", date="2026-06-30"),
            ])

            # Seed Fees
            db.add_all([
                Fee(student_id=s1.id, tuition_fee=120000.0, payment_status="Paid"),
                Fee(student_id=s2.id, tuition_fee=120000.0, payment_status="Paid"),
                Fee(student_id=s3.id, tuition_fee=120000.0, payment_status="Pending"),
                Fee(student_id=s4.id, tuition_fee=120000.0, payment_status="Unpaid"),
            ])

            # Seed Hall Tickets
            db.add_all([
                HallTicket(student_id=s1.id, hall_ticket_number="HT21031A0501", exam_center="Malla Reddy Engineering College (MREC)"),
                HallTicket(student_id=s2.id, hall_ticket_number="HT21031A0502", exam_center="Malla Reddy Engineering College (MREC)"),
                HallTicket(student_id=s3.id, hall_ticket_number="HT22031A0401", exam_center="St. Martin's Engineering College"),
                HallTicket(student_id=s4.id, hall_ticket_number="HT23031A0201", exam_center="JNTUH Campus College"),
            ])

            db.commit()
            print("Database seeded successfully.")
    except Exception as e:
        print("Error during database seed:", e)
        db.rollback()
    finally:
        db.close()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
