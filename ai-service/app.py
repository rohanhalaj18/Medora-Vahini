import google.generativeai as genai
from fastapi import FastAPI, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
import os
from dotenv import load_dotenv
from agent import analyze_patient

load_dotenv()

genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

chat_model = genai.GenerativeModel(
    "gemini-2.5-flash",
    system_instruction="""You are MedoraBot, a specialized medical AI assistant.

You have access to:
1. SPECIFIC PATIENT CONTEXT: When provided, you can analyze a single patient's symptoms and reports in detail.
2. GLOBAL PATIENT DATABASE SUMMARY: When provided, you can analyze trends across all patients (e.g., population age, blood group distribution, counting patients with specific characteristics).

You ONLY respond to:
1. Medical and clinical questions
2. Questions about patient data provided in the context (Specific or Global)
3. Medical research and clinical guidelines

If asked about the patient database, use the [GLOBAL PATIENT DATABASE SUMMARY] provided in the context to give accurate counts or summaries.

You REFUSE to answer anything outside the medical/healthcare domain.

Keep responses concise, professional, and clinically accurate. Always remind doctors to use clinical judgment."""
)

chat_sessions = {}

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.post("/analyze")
def analyze(data: dict):
    symptoms = data.get("symptoms")
    reports = data.get("reports")
    result = analyze_patient(symptoms, reports)
    return {"analysis": result}


@app.post("/chat")
def chat(data: dict):
    session_id = data.get("session_id", "default")
    message = data.get("message", "")
    patient_context = data.get("patient_context", "")

    if not message.strip():
        return {"reply": "Please ask a medical question."}

    # Include patient context if provided
    full_message = message
    if patient_context:
        full_message = f"[Patient Context: {patient_context}]\n\nDoctor's question: {message}"

    # Get or create chat session
    if session_id not in chat_sessions:
        chat_sessions[session_id] = chat_model.start_chat(history=[])

    session = chat_sessions[session_id]

    try:
        response = session.send_message(full_message)
        return {"reply": response.text}
    except Exception as e:
        return {"reply": f"Sorry, I encountered an error: {str(e)}"}


@app.post("/summarize")
def summarize_patient(data: dict):
    patient = data.get("patient", {})
    symptoms = data.get("symptoms", [])
    referrals = data.get("referrals", [])
    reports = data.get("reports", [])

    name = patient.get("name", "Unknown")
    age = patient.get("age", "N/A")
    gender = patient.get("gender", "N/A")
    blood_group = patient.get("blood_group", "N/A")
    address = patient.get("address", "N/A")

    symptom_lines = []
    for i, s in enumerate(symptoms, 1):
        syms = ", ".join(s.get("symptoms", [])) if isinstance(s.get("symptoms"), list) else s.get("symptoms", "N/A")
        symptom_lines.append(
            f"  Visit {i}: Symptoms: {syms} | BP: {s.get('blood_pressure','N/A')} | "
            f"Temp: {s.get('temperature','N/A')} | Doctor: {s.get('doctor_name','N/A')} | "
            f"Notes: {s.get('notes','N/A')} | Prescription: {s.get('prescription','N/A')} | "
            f"Date: {s.get('visit_date','N/A')}"
        )

    referral_lines = []
    for r in referrals:
        referral_lines.append(
            f"  Referral to {r.get('specialist','N/A')} at {r.get('target_hospital','N/A')} "
            f"[Status: {r.get('status','N/A')}]"
        )

    report_lines = []
    for rep in reports:
        report_lines.append(
            f"  Report: {rep.get('report_type','N/A')} | Notes: {rep.get('notes','N/A')} | "
            f"Date: {rep.get('createdAt','N/A')}"
        )

    prompt = f"""You are MedoraBot, a clinical AI assistant. Generate a professional, structured health summary report for the following patient for their personal health record PDF. 

Patient Info:
  Name: {name}
  Age: {age}  Gender: {gender}
  Blood Group: {blood_group}
  Address: {address}

Medical History ({len(symptoms)} visits):
{chr(10).join(symptom_lines) if symptom_lines else '  No visits recorded.'}

Referrals ({len(referrals)}):
{chr(10).join(referral_lines) if referral_lines else '  No referrals.'}

Medical Reports ({len(reports)}):
{chr(10).join(report_lines) if report_lines else '  No reports uploaded.'}

Please provide:
1. HEALTH SUMMARY: A concise 3-4 sentence clinical overview of the patient's health status based on the data above.
2. KEY OBSERVATIONS: 3-5 bullet points of important clinical observations.
3. AI SUGGESTIONS: 3-5 actionable suggestions for the patient's ongoing care.
4. RISK ASSESSMENT: A brief 1-2 sentence assessment of overall health risk level (Low / Moderate / High).

Keep the language professional yet understandable for the patient. Format each section clearly."""

    try:
        model = genai.GenerativeModel("gemini-2.5-flash")
        response = model.generate_content(prompt)
        return {"summary": response.text}
    except Exception as e:
        return {"summary": f"AI summary unavailable: {str(e)}"}


@app.delete("/chat/{session_id}")
def clear_session(session_id: str):
    if session_id in chat_sessions:
        del chat_sessions[session_id]
    return {"status": "cleared"}