import sys
import os

# Add parent directory to path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.database import SessionLocal, Student, init_db
from backend.agents import CampusGenieAgents

def test_system():
    print("Initializing Database...")
    init_db()
    
    db = SessionLocal()
    try:
        # Check student count
        students = db.query(Student).all()
        print(f"Total students found in DB: {len(students)}")
        for s in students:
            print(f"- {s.name} ({s.roll_number}) in {s.department} | CGPA: {s.cgpa}")

        # Check agent logic
        print("\nTesting CampusGenieAgents routing and response (Rule-based Fallback)...")
        agents = CampusGenieAgents(db)
        
        # Test Query 1
        q1 = "What is my attendance?"
        r1 = agents.run_agentic_flow(q1, "21031A0501")
        print(f"\nQuery: {q1}\nResponse:\n{r1}")

        # Test Query 2
        q2 = "Am I eligible for Google?"
        r2 = agents.run_agentic_flow(q2, "21031A0501")
        print(f"\nQuery: {q2}\nResponse:\n{r2}")

        # Test Query 3
        q3 = "Show my success index and risks"
        r3 = agents.run_agentic_flow(q3, "23031A0201")
        print(f"\nQuery: {q3}\nResponse:\n{r3}")

        print("\nVerification: SUCCESS!")
    except Exception as e:
        print(f"\nVerification: FAILED with error: {e}")
        sys.exit(1)
    finally:
        db.close()

if __name__ == "__main__":
    test_system()
