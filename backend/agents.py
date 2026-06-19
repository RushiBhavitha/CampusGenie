import os
import json
import re
import google.generativeai as genai
from sqlalchemy.orm import Session
from backend.database import (
    Student, Attendance, Marks, SemesterResult, 
    Timetable, Assignment, Exam, Notification, 
    Placement, Event, Fee, HallTicket
)

class CampusGenieAgents:
    def __init__(self, db: Session):
        self.db = db

    def get_student_by_roll(self, roll_number: str):
        return self.db.query(Student).filter(Student.roll_number == roll_number).first()

    # Academic Analytics - Predictive Engine Calculations
    def calculate_success_score(self, student_id: int):
        student = self.db.query(Student).filter(Student.id == student_id).first()
        if not student:
            return None
            
        # 1. Attendance Score (30%)
        attendance_records = self.db.query(Attendance).filter(Attendance.student_id == student.id).all()
        if attendance_records:
            avg_attendance = sum(a.attendance_percentage for a in attendance_records) / len(attendance_records)
            # Normalize to 0-100 score
            attendance_score = avg_attendance
        else:
            attendance_score = 75.0
            avg_attendance = 75.0

        # 2. Performance Score (40%) - SGPA/CGPA base
        # CGPA is on 10 point scale. Map 10 -> 100
        performance_score = student.cgpa * 10

        # 3. Engagement Score (15%) - Assignment completions
        assignments = self.db.query(Assignment).filter(Assignment.student_id == student.id).all()
        if assignments:
            completed = sum(1 for a in assignments if a.status.lower() == "completed")
            engagement_score = (completed / len(assignments)) * 100
        else:
            engagement_score = 80.0 # Default baseline

        # 4. Placement Score (15%)
        placement_score = self.calculate_placement_score(student)

        # Weighted aggregate Index
        success_index = (
            (attendance_score * 0.30) + 
            (performance_score * 0.40) + 
            (engagement_score * 0.15) + 
            (placement_score * 0.15)
        )

        return {
            "success_index": round(success_index, 2),
            "attendance_score": round(attendance_score, 2),
            "performance_score": round(performance_score, 2),
            "engagement_score": round(engagement_score, 2),
            "placement_score": round(placement_score, 2),
            "cgpa": student.cgpa,
            "avg_attendance": round(avg_attendance, 2)
        }

    def calculate_placement_score(self, student: Student):
        # Starts from base (CGPA * 10)
        base = student.cgpa * 10
        
        # Add points based on completed assignments
        assignments = self.db.query(Assignment).filter(Assignment.student_id == student.id).all()
        if assignments:
            completed_ratio = sum(1 for a in assignments if a.status.lower() == "completed") / len(assignments)
            base += (completed_ratio * 5)
            
        # Cap at 100
        return min(round(base, 2), 100.0)

    def get_academic_risk(self, student_id: int):
        student = self.db.query(Student).filter(Student.id == student_id).first()
        if not student:
            return None

        risk_warnings = []
        is_at_risk = False

        # Check Attendance Risk (Shortage if < 75%)
        attendance_records = self.db.query(Attendance).filter(Attendance.student_id == student.id).all()
        for r in attendance_records:
            if r.attendance_percentage < 75.0:
                is_at_risk = True
                risk_warnings.append(
                    f"Attendance shortage in {r.subject}: {r.attendance_percentage}% (Required: 75%)"
                )

        # Check Marks/Fail Risk (Total marks < 40 or Internal marks < 15)
        marks_records = self.db.query(Marks).filter(Marks.student_id == student.id).all()
        for m in marks_records:
            if m.total_marks < 40:
                is_at_risk = True
                risk_warnings.append(
                    f"Academic fail risk in {m.subject}: Total marks are {m.total_marks}/100 (Required: 40)"
                )
            elif m.internal_marks < 15:
                # Warning for low internals, makes it harder to pass overall
                risk_warnings.append(
                    f"Low internals in {m.subject}: {m.internal_marks}/25. Need a strong external exam score to pass."
                )

        # Check SGPA trend (if dropping)
        results = self.db.query(SemesterResult).filter(SemesterResult.student_id == student.id).order_by(SemesterResult.semester).all()
        if len(results) >= 2:
            last_sgpa = results[-1].sgpa
            prev_sgpa = results[-2].sgpa
            if last_sgpa < prev_sgpa - 0.5:
                risk_warnings.append(
                    f"SGPA dropped significantly in Sem {results[-1].semester} ({last_sgpa}) compared to Sem {results[-2].semester} ({prev_sgpa})"
                )

        status = "High Risk" if is_at_risk and len(risk_warnings) > 1 else ("Medium Risk" if len(risk_warnings) > 0 else "Low Risk")
        
        return {
            "status": status,
            "is_at_risk": is_at_risk or len(risk_warnings) > 0,
            "warnings": risk_warnings
        }

    # Intent Router (Coordinator Agent)
    def route_query(self, query: str, api_key: str = None) -> dict:
        """
        Uses Gemini API if available, otherwise runs a local keyword-based heuristic fallback.
        Returns JSON mapping indicating the target agents and entities.
        """
        fallback_intents = {
            "attendance": ["attendance", "present", "absent", "classes missed"],
            "marks": ["marks", "score", "grade", "results", "internal", "external", "passed", "failed"],
            "timetable": ["timetable", "schedule", "classes", "periods", "tomorrow", "today", "monday", "tuesday", "wednesday", "thursday", "friday"],
            "assignment": ["assignment", "homework", "due", "pending", "submission"],
            "exam": ["exam", "hall ticket", "center", "seat", "test", "midterm"],
            "placement": ["placement", "job", "recruitment", "eligible", "company", "google", "microsoft", "tcs"],
            "event": ["event", "fest", "hackathon", "celebration", "gathering"],
            "fee": ["fee", "dues", "tuition", "payment", "paid"],
            "analytics": ["predict", "risk", "success", "index", "weak subject", "performance insight", "suggest skills"]
        }

        # Attempt Gemini Routing
        cleaned_key = api_key or os.environ.get("GEMINI_API_KEY")
        if cleaned_key and len(cleaned_key) > 5:
            try:
                genai.configure(api_key=cleaned_key)
                # Quick intent classification prompt
                prompt = f"""
                You are the Coordinator Agent for a college ERP system called CampusGenie.
                Categorize the user's natural language academic query into one of these intents:
                - "attendance" (queries about attendance percentage, classes)
                - "marks" (queries about grades, internal, external or exam marks, SGPA, CGPA)
                - "timetable" (queries about class schedules, day timetable, periods)
                - "assignment" (queries about pending, completed, or upcoming assignments)
                - "exam" (queries about exam dates, halls, and hall ticket details)
                - "placement" (queries about company placements, job roles, eligibility)
                - "event" (queries about upcoming college fests, events)
                - "fee" (queries about tuition fees, payment status)
                - "analytics" (queries about predictions, success scores, risk, skill suggestions)
                - "general" (general chatting, greetings, or help request)

                User query: "{query}"

                Respond ONLY with a JSON object in this format:
                {{
                  "intent": "intent_name",
                  "confidence": 0.95,
                  "entity": "subject name or company name or day if mentioned, or null"
                }}
                """
                model = genai.GenerativeModel("gemini-1.5-flash")
                response = model.generate_content(prompt)
                match = re.search(r"\{.*\}", response.text.replace("\n", ""), re.DOTALL)
                if match:
                    return json.loads(match.group(0))
            except Exception as e:
                print(f"Gemini routing error: {e}. Falling back to heuristic.")

        # Heuristic/Keyword Fallback Router
        query_lower = query.lower()
        matched_intent = "general"
        matched_entity = None

        # Check for subjects in query
        common_subjects = ["cryptography", "network security", "machine learning", "software architecture", "digital signal", "microcontrollers", "embedded", "power systems", "control systems"]
        for sub in common_subjects:
            if sub in query_lower:
                matched_entity = sub
                break

        # Check for companies
        companies = ["google", "microsoft", "tcs", "accenture"]
        for c in companies:
            if c in query_lower:
                matched_entity = c
                break

        # Check for days
        days = ["monday", "tuesday", "wednesday", "thursday", "friday"]
        for d in days:
            if d in query_lower:
                matched_entity = d.capitalize()
                break

        for intent, keywords in fallback_intents.items():
            if any(k in query_lower for k in keywords):
                matched_intent = intent
                break

        return {
            "intent": matched_intent,
            "confidence": 1.0,
            "entity": matched_entity
        }

    # Specialized Agent Logic
    def handle_attendance_agent(self, student: Student, entity: str = None) -> str:
        records = self.db.query(Attendance).filter(Attendance.student_id == student.id).all()
        if not records:
            return "No attendance records found."

        if entity:
            match = next((r for r in records if entity.lower() in r.subject.lower()), None)
            if match:
                warning = "⚠️ Attendance warning: Below 75% threshold!" if match.attendance_percentage < 75.0 else "✅ Good standing."
                return f"Your attendance in **{match.subject}** is **{match.attendance_percentage}%**. {warning}"
            
        # Summary
        resp = f"Here is your subject-wise attendance for **{student.name}** (Semester {student.semester}):\n\n"
        for r in records:
            status_icon = "⚠️" if r.attendance_percentage < 75.0 else "✅"
            resp += f"- {status_icon} **{r.subject}**: {r.attendance_percentage}%\n"
        
        avg_att = sum(r.attendance_percentage for r in records) / len(records)
        resp += f"\n**Overall Average Attendance:** {round(avg_att, 2)}%"
        if avg_att < 75.0:
            resp += "\n\n🚨 *Warning: Your average attendance is below the 75% requirement. You might be condoned from writing examinations.*"
        return resp

    def handle_marks_agent(self, student: Student, entity: str = None) -> str:
        records = self.db.query(Marks).filter(Marks.student_id == student.id).all()
        if not records:
            return "No academic marks found."

        if entity:
            match = next((m for m in records if entity.lower() in m.subject.lower()), None)
            if match:
                risk = "🚨 *Fail Risk: Marks below 40!*" if match.total_marks < 40 else "🎉 Passed."
                return f"**{match.subject}** Marks:\n- Internals: {match.internal_marks}/25\n- Externals: {match.external_marks}/75\n- **Total Marks: {match.total_marks}/100**\nStatus: {risk}"

        resp = f"Here are your marks for **{student.name}**:\n\n"
        for m in records:
            status_icon = "❌" if m.total_marks < 40 else ("⚠️" if m.internal_marks < 15 else "✅")
            resp += f"- {status_icon} **{m.subject}**: Internal {m.internal_marks} | External {m.external_marks} | **Total {m.total_marks}**\n"
        
        resp += f"\nYour current cumulative **CGPA is {student.cgpa}**."
        return resp

    def handle_timetable_agent(self, student: Student, entity: str = None) -> str:
        # If day is specified, filter by it, else default to Monday (or general)
        day_filter = entity if entity in ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] else "Monday"
        records = self.db.query(Timetable).filter(Timetable.day == day_filter).order_by(Timetable.period).all()
        
        if not records:
            return f"No classes scheduled for {day_filter}."

        resp = f"Timetable schedule for **{day_filter}** ({student.department} Department):\n\n"
        for r in records:
            if r.subject == "Lunch Break":
                resp += f"- **Period {r.period} (Lunch Break)**\n"
            else:
                resp += f"- **Period {r.period}**: {r.subject} | Faculty: {r.faculty_name} | Room: {r.room}\n"
        return resp

    def handle_assignment_agent(self, student: Student, entity: str = None) -> str:
        records = self.db.query(Assignment).filter(Assignment.student_id == student.id).all()
        if not records:
            return "No assignments found."

        pending = [r for r in records if r.status.lower() == "pending"]
        completed = [r for r in records if r.status.lower() == "completed"]

        resp = f"Assignment status for **{student.name}**:\n\n"
        
        if pending:
            resp += "📋 **Pending Assignments:**\n"
            for p in pending:
                resp += f"- **{p.subject}**: Due on *{p.due_date}*\n"
        else:
            resp += "✅ No pending assignments!\n"

        if completed:
            resp += "\n✔️ **Completed Assignments:**\n"
            for c in completed:
                resp += f"- **{c.subject}** (Submitted)\n"

        return resp

    def handle_exam_agent(self, student: Student) -> str:
        exams = self.db.query(Exam).all()
        ticket = self.db.query(HallTicket).filter(HallTicket.student_id == student.id).first()

        if not exams:
            return "No exam schedules available."

        resp = "📅 **Upcoming Semester Examinations Schedule:**\n\n"
        for e in exams:
            resp += f"- **{e.subject}**: {e.exam_date} at {e.exam_time} | Hall: {e.hall}\n"

        if ticket:
            resp += f"\n🎟️ **Hall Ticket Information:**\n"
            resp += f"- **Hall Ticket Number:** `{ticket.hall_ticket_number}`\n"
            resp += f"- **Exam Center:** {ticket.exam_center}\n"
        else:
            resp += "\n⚠️ *Hall ticket not generated yet. Please contact the administrator.*"

        return resp

    def handle_placement_agent(self, student: Student, entity: str = None) -> str:
        placements = self.db.query(Placement).all()
        if not placements:
            return "No placement opportunities posted."

        if entity:
            match = next((p for p in placements if entity.lower() in p.company.lower()), None)
            if match:
                eligible = student.cgpa >= match.cgpa_required
                status = "✅ Eligible" if eligible else "❌ Not Eligible (CGPA too low)"
                return f"**Placement Details - {match.company}**:\n- Role: {match.role}\n- Required CGPA: {match.cgpa_required}\n- Your CGPA: {student.cgpa}\n- Status: **{status}**\n- Application Deadline: {match.deadline}"

        resp = "💼 **Active Campus Placements & Your Eligibility:**\n\n"
        for p in placements:
            eligible = student.cgpa >= p.cgpa_required
            status_icon = "✅ Eligible" if eligible else f"❌ Ineligible (Requires {p.cgpa_required} CGPA)"
            resp += f"- **{p.company}** - {p.role} | CGPA Required: {p.cgpa_required} | Deadline: {p.deadline} | **{status_icon}**\n"
        return resp

    def handle_event_agent(self) -> str:
        events = self.db.query(Event).all()
        if not events:
            return "No upcoming campus events."

        resp = "🎉 **Upcoming Campus Events:**\n\n"
        for e in events:
            resp += f"- **{e.event_name}** | Venue: {e.venue} | Date: {e.date}\n"
        return resp

    def handle_fee_agent(self, student: Student) -> str:
        fee = self.db.query(Fee).filter(Fee.student_id == student.id).first()
        if not fee:
            return "No fee records found."

        status_msg = {
            "paid": "✅ Fully Paid. No dues remaining.",
            "pending": "⚠️ Payment Pending. Please clear the dues soon to avoid library block.",
            "unpaid": "🚨 Unpaid. Please pay the fees immediately to collect your hall ticket."
        }

        return f"💳 **Tuition Fee Status for {student.name}**:\n- Total Annual Tuition Fee: **₹{fee.tuition_fee:,.2f}**\n- Payment Status: **{fee.payment_status.upper()}**\n\nDetails: {status_msg.get(fee.payment_status.lower(), fee.payment_status)}"

    def handle_analytics_agent(self, student: Student) -> str:
        success = self.calculate_success_score(student.id)
        risk = self.get_academic_risk(student.id)

        resp = f"📊 **Academic Performance & Predictive Analysis for {student.name}**:\n\n"
        resp += f"🏆 **Student Success Index:** **{success['success_index']}/100**\n"
        resp += f"- Attendance Rating: {success['attendance_score']}/100\n"
        resp += f"- Performance Rating (CGPA): {success['performance_score']}/100\n"
        resp += f"- Academic Engagement (Assignments): {success['engagement_score']}/100\n"
        resp += f"- Placement Score: {success['placement_score']}/100\n\n"

        resp += f"⚠️ **Risk Assessment Status:** **{risk['status']}**\n"
        if risk['warnings']:
            for w in risk['warnings']:
                resp += f"- {w}\n"
        else:
            resp += "- No academic risks detected. Keep up the good work!\n"

        # Skill recommendations based on department
        dept_skills = {
            "CSE": ["Python", "Machine Learning (Supervised/Unsupervised)", "Cloud Computing (AWS/GCP)", "Data Structures & Algorithms"],
            "ECE": ["Verilog/VHDL coding", "Internet of Things (IoT)", "Embedded C Programming", "Signal Processing Lab Certifications"],
            "EEE": ["MATLAB Simulation Tool", "Power Electronics Design", "Control Systems Automation", "LabVIEW Certifications"]
        }

        skills = dept_skills.get(student.department, ["Communication Skills", "Problem Solving", "Web Development basics"])
        resp += f"\n💡 **Recommended Skills & Certifications ({student.department}):**\n"
        for s in skills:
            resp += f"- {s}\n"

        return resp

    # Core Orchestration (Coordinator Response Loop)
    def run_agentic_flow(self, query: str, student_roll: str, api_key: str = None) -> str:
        student = self.get_student_by_roll(student_roll)
        if not student:
            return f"Error: Student with roll number {student_roll} not found in database."

        # Step 1: Coordinate Intent
        route = self.route_query(query, api_key)
        intent = route.get("intent", "general")
        entity = route.get("entity")

        # Step 2: Route to Specialized Agent
        if intent == "attendance":
            agent_response = self.handle_attendance_agent(student, entity)
        elif intent == "marks":
            agent_response = self.handle_marks_agent(student, entity)
        elif intent == "timetable":
            agent_response = self.handle_timetable_agent(student, entity)
        elif intent == "assignment":
            agent_response = self.handle_assignment_agent(student, entity)
        elif intent == "exam":
            agent_response = self.handle_exam_agent(student)
        elif intent == "placement":
            agent_response = self.handle_placement_agent(student, entity)
        elif intent == "event":
            agent_response = self.handle_event_agent()
        elif intent == "fee":
            agent_response = self.handle_fee_agent(student)
        elif intent == "analytics":
            agent_response = self.handle_analytics_agent(student)
        else:
            # General Chat fallback using Gemini directly
            cleaned_key = api_key or os.environ.get("GEMINI_API_KEY")
            if cleaned_key and len(cleaned_key) > 5:
                try:
                    genai.configure(api_key=cleaned_key)
                    model = genai.GenerativeModel("gemini-1.5-flash")
                    prompt = f"""
                    You are CampusGenie, an AI assistant for a student ERP portal.
                    The logged in student is {student.name} (Roll: {student.roll_number}, Dept: {student.department}, CGPA: {student.cgpa}).
                    Answer their general query nicely, concisely, and keep it contextually relevant to college.
                    
                    User query: "{query}"
                    """
                    resp = model.generate_content(prompt)
                    return resp.text
                except Exception as e:
                    print(f"Gemini fallback chat error: {e}")

            # Strict text fallback
            return f"Hello {student.name}! I am CampusGenie. I can help you check your attendance, marks, timetables, assignments, exams, fees, and run academic analytics. Type something like 'What is my attendance?' or 'Predict my academic risk'."

        # Step 3: Synthesize output with Gemini if API key is active to make it sound conversational,
        # otherwise return direct agent response.
        cleaned_key = api_key or os.environ.get("GEMINI_API_KEY")
        if cleaned_key and len(cleaned_key) > 5:
            try:
                genai.configure(api_key=cleaned_key)
                model = genai.GenerativeModel("gemini-1.5-flash")
                synthesis_prompt = f"""
                You are CampusGenie, the Smart Campus Management AI Assistant.
                A student named {student.name} asked: "{query}"
                The specialized agent retrieved this raw database answer:
                ---
                {agent_response}
                ---
                Format this retrieved raw response into a beautiful, warm, conversational natural language answer.
                Preserve all raw values, dates, percentages, and warnings exactly. Use markdown (bolding, lists) to format it beautifully.
                Keep it concise and helpful.
                """
                resp = model.generate_content(synthesis_prompt)
                return resp.text
            except Exception as e:
                print(f"Gemini synthesis error: {e}")

        # Returns raw agent data if no Gemini key or error
        return agent_response
