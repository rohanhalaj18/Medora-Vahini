/**
 * patient_pdf.js — Medora Health Report PDF Generator (Premium Edition)
 * Generates a multi-page, beautifully formatted health report PDF.
 * Uses jsPDF (CDN) + AI /summarize endpoint.
 */

const AI_SERVICE_URL = "http://localhost:8000";
let _pdfPatientData = null;

function cachePdfData(data) {
  _pdfPatientData = data;
}

/* ══════════════════════════════════════════════════════════════════
   ENTRY POINT
══════════════════════════════════════════════════════════════════ */
async function downloadHealthReport() {
  const btn     = document.getElementById("download-report-btn");
  const label   = document.getElementById("pdf-btn-label");
  const spinner = document.getElementById("pdf-spinner");

  if (!btn) return;
  btn.disabled = true;
  if (label) label.textContent = "Generating PDF…";
  if (spinner) spinner.style.display = "inline-block";
  showToast("Contacting MedoraBot AI — please wait…");

  try {
    const data = _pdfPatientData;
    if (!data) throw new Error("Patient data not loaded. Please refresh and try again.");

    const patient  = data.patient  || {};
    const symptoms = Array.isArray(data.symptoms) ? data.symptoms : [];
    const referrals= Array.isArray(data.referrals) ? data.referrals : [];
    const reports  = Array.isArray(data.reports)  ? data.reports  : [];

    /* 1 ▸ Fetch AI Summary */
    let aiText = "AI summary is currently unavailable.";
    try {
      const r = await fetch(`${AI_SERVICE_URL}/summarize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patient, symptoms, referrals, reports })
      });
      const j = await r.json();
      aiText = j.summary || aiText;
    } catch (e) { console.warn("AI unavailable:", e); }

    /* 2 ▸ Build PDF */
    buildPDF(patient, symptoms, referrals, reports, aiText);

    showToast("Health Report downloaded!");
    showPreviewToast(patient.name);

  } catch (err) {
    console.error(err);
    showToast("PDF failed: " + err.message, true);
  } finally {
    if (btn)    btn.disabled = false;
    if (label)  label.textContent = "Download Health Report";
    if (spinner) spinner.style.display = "none";
  }
}

/* ══════════════════════════════════════════════════════════════════
   PDF BUILDER
══════════════════════════════════════════════════════════════════ */
function buildPDF(patient, symptoms, referrals, reports, aiText) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "mm", format: "a4" });

  /* ── Constants ── */
  const PW = 210, PH = 297;
  const LM = 20, RM = 20, TM = 20;
  const CW = PW - LM - RM;

  /* ── Palette ── */
  const C = {
    amber:     [239, 155,   0],
    amberLight:[246, 171,  15],
    amberPale: [255, 248, 225],
    amberBorder:[238,210, 130],
    cream:     [252, 249, 240],
    white:     [255, 255, 255],
    dark:      [ 30,  25,  20],
    mid:       [ 85,  75,  65],
    muted:     [140, 130, 120],
    line:      [230, 220, 200],
    green:     [ 22, 163, 74],
    greenPale: [220, 252, 231],
    blue:      [ 59, 130, 246],
    bluePale:  [219, 234, 254],
    purple:    [109,  40, 217],
    purplePale:[237, 233, 254],
    orange:    [234, 88,  12],
    orangePale:[255, 237, 213],
    red:       [220,  38,  38],
    redPale:   [254, 226, 226],
  };

  let y = TM;
  let pageNum = 0;

  /* ════════════════════════════════════════════════
     HELPERS
  ════════════════════════════════════════════════ */
  function newPage() {
    if (pageNum > 0) { drawFooter(); doc.addPage(); }
    pageNum++;
    y = TM;
  }

  function ensurePage(need = 20) {
    if (y + need > PH - 22) newPage();
  }

  function drawFooter() {
    // Thin amber line
    doc.setDrawColor(...C.amberBorder);
    doc.setLineWidth(0.4);
    doc.line(LM, PH - 16, PW - RM, PH - 16);

    doc.setFontSize(7.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...C.muted);
    doc.text(
      "Medora Health Report  ·  Confidential  ·  For personal reference only",
      LM, PH - 10
    );
    doc.text(`Page ${pageNum}`, PW - RM, PH - 10, { align: "right" });

    const now = new Date().toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" });
    doc.text(`Generated: ${now}`, PW / 2, PH - 10, { align: "center" });
  }

  /* Section header – full-width banner */
  function sectionBanner(title) {
    ensurePage(18);
    const bh = 10;

    doc.setFillColor(...C.amber);
    doc.rect(LM, y, CW, bh, "F");

    // Subtle left accent bar
    doc.setFillColor(...C.amberLight);
    doc.rect(LM, y, 4, bh, "F");

    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...C.white);
    doc.text(title.toUpperCase(), LM + 8, y + 6.8);
    y += bh + 5;
  }

  /* Small sub-label */
  function label(txt, x, yy, size = 7.5, color = C.muted) {
    doc.setFontSize(size);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...color);
    doc.text(txt.toUpperCase(), x, yy);
  }

  /* Value text */
  function value(txt, x, yy, size = 9, color = C.dark, style = "normal", maxW = 80) {
    doc.setFontSize(size);
    doc.setFont("helvetica", style);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(String(txt || "—"), maxW);
    doc.text(lines, x, yy);
    return lines.length;
  }

  /* Pill / badge */
  function pill(txt, x, yy, bgColor, txtColor = C.white, w = 30, h = 7) {
    doc.setFillColor(...bgColor);
    doc.roundedRect(x, yy - 5, w, h, 2, 2, "F");
    doc.setFontSize(7.5);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...txtColor);
    doc.text(txt, x + w / 2, yy, { align: "center" });
  }

  /* Thin divider line */
  function divider(offset = 3) {
    y += offset;
    doc.setDrawColor(...C.line);
    doc.setLineWidth(0.25);
    doc.line(LM, y, PW - RM, y);
    y += offset;
  }

  /* Info row: label left + value right */
  function infoRow(k, v, indent = 0, maxW = CW - 50) {
    ensurePage(8);
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...C.muted);
    doc.text(k, LM + indent, y);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(...C.dark);
    const lines = doc.splitTextToSize(String(v || "—"), maxW);
    doc.text(lines, LM + indent + 42, y);
    y += Math.max(lines.length * 5.2, 6.5);
  }

  /* Wrapped body paragraph */
  function para(txt, indent = 0, color = C.dark, size = 8.5, leading = 5.5) {
    ensurePage(10);
    const lines = doc.splitTextToSize(txt, CW - indent);
    doc.setFontSize(size);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...color);
    lines.forEach(ln => {
      ensurePage(leading + 2);
      doc.text(ln, LM + indent, y);
      y += leading;
    });
  }

  /* Bullet point */
  function bullet(txt, indent = 4) {
    ensurePage(7);
    doc.setFillColor(...C.amber);
    doc.circle(LM + indent + 1.5, y - 1.8, 1.3, "F");

    doc.setFontSize(8.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...C.dark);
    const lines = doc.splitTextToSize(txt, CW - indent - 8);
    lines.forEach((ln, i) => {
      ensurePage(6);
      doc.text(ln, LM + indent + 5, i === 0 ? y : y);
      y += 5.5;
    });
  }

  /* ════════════════════════════════════════════════
     PAGE 1 — COVER / PATIENT PROFILE
  ════════════════════════════════════════════════ */
  newPage();

  /* Header band */
  doc.setFillColor(...C.amber);
  doc.rect(0, 0, PW, 50, "F");
  doc.setFillColor(...C.amberLight);
  doc.rect(0, 0, PW, 8, "F");     // top highlight
  // bottom shadow strip — use a semi-transparent amber overlay instead
  doc.setFillColor(220, 170, 0);
  doc.rect(0, 42, PW, 8, "F");

  // Logo hexagon (simulated with a circle)
  doc.setFillColor(...C.white);
  doc.circle(LM + 13, 26, 13, "F");
  doc.setFillColor(...C.amber);
  doc.circle(LM + 13, 26, 10, "F");
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...C.white);
  doc.text("AR", LM + 13, 30, { align: "center" });

  // Title block
  doc.setFontSize(24);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...C.white);
  doc.text("MEDORA", LM + 34, 22);
  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(255, 240, 200);
  doc.text("Personal Health Report", LM + 34, 31);
  doc.setFontSize(8.5);
  doc.text("Powered by MedoraBot AI  ·  Confidential Medical Document", LM + 34, 39);

  // Top-right: report date + page tag
  doc.setFontSize(8);
  doc.setTextColor(255, 240, 200);
  const genDate = new Date().toLocaleDateString("en-IN", { weekday:"long", day:"numeric", month:"long", year:"numeric" });
  doc.text(genDate, PW - RM, 22, { align: "right" });
  pill("HEALTH REPORT", PW - RM - 38, 35, C.white, C.amber, 38, 8);

  y = 60;

  /* ─── Patient Identity Card ─── */
  // Two-column card: left=info, right=stats. Vitals full-width at bottom.
  const CARD_LEFT_W = CW - 50;   // info column width
  const CARD_RIGHT_W = 46;       // stats column width
  const cardH = 78;              // taller to fit vitals row cleanly

  // Card background
  doc.setFillColor(255, 253, 245);
  doc.roundedRect(LM, y, CW, cardH, 5, 5, "F");
  doc.setDrawColor(...C.amberBorder);
  doc.setLineWidth(0.7);
  doc.roundedRect(LM, y, CW, cardH, 5, 5, "S");

  // Left amber accent bar
  doc.setFillColor(...C.amber);
  doc.roundedRect(LM, y, 5, cardH, 3, 3, "F");

  // Right stats column background
  const scX = LM + CW - CARD_RIGHT_W;
  doc.setFillColor(...C.amber);
  doc.roundedRect(scX, y, CARD_RIGHT_W, cardH, 0, 0, "F");
  // round right corners manually
  doc.roundedRect(scX, y, CARD_RIGHT_W, cardH, 5, 5, "F");
  // flatten left side
  doc.rect(scX, y, 6, cardH, "F");

  // Vertical divider between left and stats
  doc.setDrawColor(...C.amberBorder);
  doc.setLineWidth(0.3);
  doc.line(scX, y + 4, scX, y + cardH - 4);

  // ── Stats: Visits / Referrals / Reports ──
  const stats = [
    { n: symptoms.length,  lbl: "Visits" },
    { n: referrals.length, lbl: "Referrals" },
    { n: reports.length,   lbl: "Reports" },
  ];
  const statSlotH = cardH / stats.length;
  stats.forEach((s, si) => {
    const sy2 = y + si * statSlotH;
    // Divider between stat rows (not before first)
    if (si > 0) {
      doc.setDrawColor(255, 210, 100);
      doc.setLineWidth(0.3);
      doc.line(scX + 4, sy2, scX + CARD_RIGHT_W - 4, sy2);
    }
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...C.white);
    doc.text(String(s.n), scX + CARD_RIGHT_W / 2, sy2 + statSlotH * 0.52, { align: "center" });
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(255, 235, 175);
    doc.text(s.lbl.toUpperCase(), scX + CARD_RIGHT_W / 2, sy2 + statSlotH * 0.78, { align: "center" });
  });

  // ── Avatar ──
  doc.setFillColor(...C.amber);
  doc.circle(LM + 24, y + 22, 13, "F");
  doc.setFontSize(20);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...C.white);
  const init = (patient.name || "P").charAt(0).toUpperCase();
  doc.text(init, LM + 24, y + 27, { align: "center" });

  // ── Name & contact info ──
  const nx = LM + 44;
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...C.dark);
  doc.text(patient.name || "Unknown Patient", nx, y + 13);

  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...C.mid);
  doc.text(`Patient ID:  ${patient.patient_id || "N/A"}`, nx, y + 21);
  doc.text(patient.email || patient.phone || "No contact on record", nx, y + 28);

  // ── Horizontal divider before vitals ──
  doc.setDrawColor(...C.amberBorder);
  doc.setLineWidth(0.3);
  doc.line(LM + 8, y + 36, scX - 4, y + 36);

  // ── Vital badges full-width row (below divider, inside card) ──
  const badges = [
    { k: "Blood Group", v: patient.blood_group || "N/A" },
    { k: "Age",         v: patient.age         ? `${patient.age} yrs` : "N/A" },
    { k: "Gender",      v: patient.gender       || "N/A" },
  ];
  const badgeW = (CARD_LEFT_W - 16) / badges.length;
  let bx = LM + 8;
  badges.forEach(b => {
    doc.setFillColor(...C.amberPale);
    doc.roundedRect(bx, y + 40, badgeW - 4, 28, 3, 3, "F");
    doc.setDrawColor(...C.amberBorder);
    doc.setLineWidth(0.3);
    doc.roundedRect(bx, y + 40, badgeW - 4, 28, 3, 3, "S");

    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...C.muted);
    doc.text(b.k.toUpperCase(), bx + (badgeW - 4) / 2, y + 49, { align: "center" });

    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...C.amber);
    doc.text(b.v, bx + (badgeW - 4) / 2, y + 63, { align: "center" });

    bx += badgeW;
  });

  y += cardH + 8;


  /* ─── Address block ─── */
  if (patient.address) {
    doc.setFillColor(...C.cream);
    doc.roundedRect(LM, y, CW, 14, 3, 3, "F");
    doc.setFontSize(7.5);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...C.muted);
    doc.text("ADDRESS", LM + 5, y + 6);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...C.dark);
    doc.text(patient.address, LM + 32, y + 6);
    y += 20;
  }

  /* ─── Summary Stats Table ─── */
  const nextCheckup = symptoms.length
    ? (() => { const d = new Date(symptoms[0].visit_date); d.setDate(d.getDate() + 45); return d.toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" }); })()
    : "—";
  const lastVisit = symptoms.length
    ? new Date(symptoms[symptoms.length - 1].visit_date || Date.now()).toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" })
    : "—";
  const lastDoctor = symptoms.length ? (symptoms[symptoms.length - 1].doctor_name || "—") : "—";

  const tableData = [
    ["Total Consultations", symptoms.length, "Last Visit Date", lastVisit],
    ["Active Referrals",    referrals.filter(r => r.status !== "completed").length, "Last Attending Doctor", lastDoctor],
    ["Uploaded Reports",   reports.length, "Next Suggested Checkup", nextCheckup],
  ];

  const cellW = CW / 4;
  doc.setFillColor(...C.cream);
  doc.roundedRect(LM, y, CW, tableData.length * 13 + 2, 4, 4, "F");
  doc.setDrawColor(...C.line);
  doc.setLineWidth(0.3);
  doc.roundedRect(LM, y, CW, tableData.length * 13 + 2, 4, 4, "S");

  tableData.forEach((row, ri) => {
    const ry = y + 4 + ri * 13;
    [0, 1, 2, 3].forEach(ci => {
      const cx = LM + ci * cellW + 4;
      if (ci % 2 === 0) {
        doc.setFontSize(7.5); doc.setFont("helvetica", "bold"); doc.setTextColor(...C.muted);
        doc.text(String(row[ci]).toUpperCase(), cx, ry + 5);
      } else {
        doc.setFontSize(9.5); doc.setFont("helvetica", "bold"); doc.setTextColor(...C.amber);
        doc.text(String(row[ci]), cx, ry + 9);
      }
    });
    if (ri < tableData.length - 1) {
      doc.setDrawColor(...C.line); doc.setLineWidth(0.2);
      doc.line(LM + 4, ry + 13, LM + CW - 4, ry + 13);
    }
  });

  y += tableData.length * 13 + 10;

  /* ════════════════════════════════════════════════
     PAGE 2 — AI HEALTH SUMMARY
  ════════════════════════════════════════════════ */
  newPage();

  /* Decorative top rule */
  doc.setDrawColor(...C.amber);
  doc.setLineWidth(1.5);
  doc.line(LM, y, LM + 40, y);
  doc.setLineWidth(0.3);
  doc.line(LM + 42, y, PW - RM, y);
  y += 6;

  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...C.dark);
  doc.text("AI Health Summary", LM, y);
  y += 5;
  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...C.muted);
  doc.text("Generated by MedoraBot using Gemini AI  ·  Always consult your doctor for clinical decisions.", LM, y);
  y += 8;

  const aiBlocks = parseAIText(aiText);

  aiBlocks.forEach(block => {
    if (block.type === "section") {
      ensurePage(16);
      y += 4;
      // Section label with left colored bar
      doc.setFillColor(...C.amberPale);
      doc.roundedRect(LM, y, CW, 9, 2, 2, "F");
      doc.setFillColor(...C.amber);
      doc.rect(LM, y, 3, 9, "F");
      doc.setFontSize(9.5);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...C.amber);
      doc.text(block.text, LM + 7, y + 6.3);
      y += 13;
    } else if (block.type === "bullet") {
      bullet(block.text, 6);
    } else if (block.type === "para") {
      para(block.text, 4);
      y += 1;
    }
  });

  y += 4;

  /* ════════════════════════════════════════════════
     CONSULTATION HISTORY — Timeline Style
  ════════════════════════════════════════════════ */
  newPage();

  // Section title
  doc.setDrawColor(...C.amber);
  doc.setLineWidth(1.5);
  doc.line(LM, y, LM + 40, y);
  doc.setLineWidth(0.3);
  doc.line(LM + 42, y, PW - RM, y);
  y += 6;
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...C.dark);
  doc.text("Consultation History", LM, y);
  y += 4;
  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...C.muted);
  doc.text(`${symptoms.length} visit${symptoms.length !== 1 ? "s" : ""} recorded in chronological order (most recent first)`, LM, y);
  y += 10;

  if (symptoms.length === 0) {
    doc.setFontSize(9);
    doc.setTextColor(...C.muted);
    doc.setFont("helvetica", "italic");
    doc.text("No consultation records available.", LM, y);
    y += 10;
  } else {
    const sorted = symptoms.slice().reverse(); // most recent first

    sorted.forEach((rec, idx) => {
      const visitNum  = symptoms.length - idx;
      const symsLabel = Array.isArray(rec.symptoms)
        ? rec.symptoms.join(", ")
        : (rec.symptoms || "General Checkup");
      const dateStr = rec.visit_date
        ? new Date(rec.visit_date).toLocaleDateString("en-IN", { weekday:"long", day:"numeric", month:"long", year:"numeric" })
        : "Date not recorded";
      const dateShort = rec.visit_date
        ? new Date(rec.visit_date).toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" })
        : "N/A";

      // Estimate card height
      const symsLines = doc.splitTextToSize(symsLabel, CW - 24).length;
      const notesLines = rec.notes ? doc.splitTextToSize(rec.notes, CW - 30).length : 0;
      const rxLines    = rec.prescription ? doc.splitTextToSize(`Rx: ${rec.prescription}`, CW - 30).length : 0;
      const cardH = Math.max(72, 56 + notesLines * 5.2 + rxLines * 5.2 + 4);

      ensurePage(cardH + 12);

      /* ── Timeline dot + line ── */
      const dotX = LM + 5.5;
      const dotY = y + 7;
      doc.setFillColor(...C.amber);
      doc.circle(dotX, dotY, 4, "F");
      doc.setFillColor(...C.white);
      doc.circle(dotX, dotY, 2, "F");
      // Timeline vertical line (if not last)
      if (idx < sorted.length - 1) {
        doc.setDrawColor(...C.amberBorder);
        doc.setLineWidth(0.8);
        doc.line(dotX, dotY + 4, dotX, y + cardH + 12);
      }

      /* ── Card ── */
      const cx = LM + 14;
      const cw = CW - 14;

      doc.setFillColor(255, 253, 245);
      doc.roundedRect(cx, y, cw, cardH, 4, 4, "F");
      doc.setDrawColor(...C.amberBorder);
      doc.setLineWidth(0.5);
      doc.roundedRect(cx, y, cw, cardH, 4, 4, "S");

      /* ─ Card header band ─ */
      doc.setFillColor(...C.amber);
      doc.roundedRect(cx, y, cw, 14, 4, 4, "F");
      doc.rect(cx, y + 7, cw, 7, "F"); // flatten bottom corners

      // Visit badge
      doc.setFillColor(...C.white);
      doc.roundedRect(cx + 3, y + 2, 22, 10, 2, 2, "F");
      doc.setFontSize(7.5);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...C.amber);
      doc.text(`VISIT ${visitNum}`, cx + 14, y + 8.5, { align: "center" });

      // Date in header
      doc.setFontSize(8);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...C.white);
      doc.text(dateStr, cx + 30, y + 9);

      // Status badge
      const statusMap = {
        verified: { c: C.green, bg: C.white },
        completed:{ c: C.green, bg: C.white },
        pending:  { c: C.orange,bg: C.white },
      };
      const refForVisit = referrals[idx];
      const stLabel = refForVisit ? String(refForVisit.status || "VERIFIED").toUpperCase() : "VERIFIED";
      const stClr   = statusMap[stLabel.toLowerCase()] || { c: C.green, bg: C.white };
      doc.setFillColor(...stClr.bg);
      doc.roundedRect(cx + cw - 32, y + 2.5, 29, 9, 2, 2, "F");
      doc.setFontSize(7);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...stClr.c);
      doc.text(stLabel, cx + cw - 17.5, y + 8.5, { align: "center" });

      /* ─ Symptoms line ─ */
      let cy = y + 18;
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...C.dark);
      const symsW = doc.splitTextToSize(symsLabel, cw - 10);
      doc.text(symsW, cx + 5, cy);
      cy += symsW.length * 6 + 2;

      /* ─ Doctor info block ─ */
      doc.setFillColor(...C.cream);
      doc.roundedRect(cx + 4, cy, cw - 8, 20, 3, 3, "F");

      // Doctor icon circle
      doc.setFillColor(...C.amberPale);
      doc.circle(cx + 12, cy + 10, 6, "F");
      doc.setFontSize(9);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...C.amber);
      doc.text("Dr", cx + 12, cy + 12.5, { align: "center" });

      const dx = cx + 22;
      doc.setFontSize(9.5);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...C.dark);
      doc.text(rec.doctor_name || "Attending Doctor", dx, cy + 7);
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...C.mid);
      doc.text(`Consulted on: ${dateShort}`, dx, cy + 13.5);
      if (rec.doctor_specialization) {
        doc.text(`Specialization: ${rec.doctor_specialization}`, dx, cy + 19.5);
        cy += 7;
      }
      cy += 26;

      /* ─ Vitals row ─ */
      const vitals = [
        { k: "Blood Pressure", v: rec.blood_pressure || "N/A" },
        { k: "Temperature",    v: rec.temperature ? `${rec.temperature} °F` : "N/A" },
        { k: "Weight",         v: rec.weight       ? `${rec.weight} kg`     : "N/A" },
      ];
      const vw = (cw - 8) / vitals.length;
      doc.setDrawColor(...C.line);
      doc.setLineWidth(0.3);
      doc.roundedRect(cx + 4, cy, cw - 8, 14, 2, 2, "S");

      vitals.forEach((v2, vi) => {
        const vx = cx + 4 + vi * vw;
        doc.setFontSize(7);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(...C.muted);
        doc.text(v2.k.toUpperCase(), vx + vw / 2, cy + 5, { align: "center" });
        doc.setFontSize(9.5);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(...(v2.v !== "N/A" ? C.amber : C.muted));
        doc.text(v2.v, vx + vw / 2, cy + 12, { align: "center" });
        if (vi < vitals.length - 1) {
          doc.setDrawColor(...C.line);
          doc.line(vx + vw, cy + 2, vx + vw, cy + 12);
        }
      });
      cy += 18;

      /* ─ Prescription ─ */
      const rx = rec.prescription || (rec.notes && rec.notes.length < 80 ? rec.notes : null) || "No prescription recorded";
      doc.setFontSize(7.5);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...C.muted);
      doc.text("PRESCRIPTION / MEDICATION", cx + 4, cy + 1);
      cy += 5;
      doc.setFillColor(...C.amberPale);
      const rxL = doc.splitTextToSize(rx, cw - 14);
      doc.roundedRect(cx + 4, cy, cw - 8, rxL.length * 5 + 6, 2, 2, "F");
      doc.setFontSize(9);
      doc.setFont("helvetica", "italic");
      doc.setTextColor(...C.dark);
      doc.text(rxL, cx + 8, cy + 5.5);
      cy += rxL.length * 5 + 10;

      /* ─ Doctor's Notes ─ */
      if (rec.notes && rec.notes !== rx) {
        doc.setFontSize(7.5);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(...C.muted);
        doc.text("DOCTOR'S NOTES", cx + 4, cy + 1);
        cy += 5;
        doc.setFontSize(8.5);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(...C.mid);
        const noteL = doc.splitTextToSize(rec.notes, cw - 14);
        doc.text(noteL, cx + 8, cy);
        cy += noteL.length * 5 + 4;
      }

      y += cardH + 14;
    });
  }

  /* ════════════════════════════════════════════════
     REFERRALS PAGE
  ════════════════════════════════════════════════ */
  newPage();

  doc.setDrawColor(...C.amber);
  doc.setLineWidth(1.5);
  doc.line(LM, y, LM + 40, y);
  doc.setLineWidth(0.3);
  doc.line(LM + 42, y, PW - RM, y);
  y += 6;
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...C.dark);
  doc.text("Referrals", LM, y);
  y += 5;
  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...C.muted);
  doc.text(`${referrals.length} referral${referrals.length !== 1 ? "s" : ""} on record`, LM, y);
  y += 10;

  if (referrals.length === 0) {
    doc.setFontSize(9);
    doc.setTextColor(...C.muted);
    doc.setFont("helvetica", "italic");
    doc.text("No referrals issued.", LM, y);
    y += 10;
  } else {
    referrals.forEach((ref, ri) => {
      ensurePage(38);

      const statusStyles = {
        completed: { bg: C.greenPale,  border: C.green,  txt: C.green  },
        accepted:  { bg: C.bluePale,   border: C.blue,   txt: C.blue   },
        pending:   { bg: C.orangePale, border: C.orange, txt: C.orange },
        verified:  { bg: C.bluePale,   border: C.blue,   txt: C.blue   },
      };
      const ss = statusStyles[String(ref.status || "").toLowerCase()] || statusStyles.pending;

      const rh = 42;
      doc.setFillColor(...C.cream);
      doc.roundedRect(LM, y, CW, rh, 4, 4, "F");
      doc.setDrawColor(...C.line);
      doc.setLineWidth(0.4);
      doc.roundedRect(LM, y, CW, rh, 4, 4, "S");

      // Left colored accent bar
      doc.setFillColor(...ss.txt);
      doc.roundedRect(LM, y, 5, rh, 3, 3, "F");

      // Number
      doc.setFillColor(255, 253, 245);
      doc.circle(LM + 18, y + 12, 8, "F");
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...C.amber);
      doc.text(String(ri + 1), LM + 18, y + 15.5, { align: "center" });

      const rx2 = LM + 30;

      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...C.dark);
      doc.text(ref.specialist || "Specialist Referral", rx2, y + 10);

      doc.setFontSize(8.5);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...C.mid);
      doc.text(`Hospital / Facility: ${ref.target_hospital || "Not specified"}`, rx2, y + 17);

      if (ref.notes) {
        const refNL = doc.splitTextToSize(`Notes: ${ref.notes}`, CW - 36);
        doc.text(refNL, rx2, y + 24);
      }

      const dateRef = ref.createdAt
        ? new Date(ref.createdAt).toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" })
        : "N/A";
      doc.setFontSize(8);
      doc.setTextColor(...C.muted);
      doc.text(`Date: ${dateRef}`, rx2, y + 37);

      // Status badge
      doc.setFillColor(...ss.bg);
      doc.roundedRect(PW - RM - 36, y + 6, 36, 10, 3, 3, "F");
      doc.setDrawColor(...ss.border);
      doc.setLineWidth(0.4);
      doc.roundedRect(PW - RM - 36, y + 6, 36, 10, 3, 3, "S");
      doc.setFontSize(8);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...ss.txt);
      doc.text(String(ref.status || "PENDING").toUpperCase(), PW - RM - 18, y + 13, { align: "center" });

      y += rh + 7;
    });
  }

  /* ════════════════════════════════════════════════
     MEDICAL REPORTS
  ════════════════════════════════════════════════ */
  if (reports.length > 0) {
    y += 4;
    doc.setDrawColor(...C.amber);
    doc.setLineWidth(1.5);
    doc.line(LM, y, LM + 40, y);
    doc.setLineWidth(0.3);
    doc.line(LM + 42, y, PW - RM, y);
    y += 6;
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...C.dark);
    doc.text("Medical Reports & Documents", LM, y);
    y += 10;

    reports.forEach((rep, ri) => {
      ensurePage(24);
      const rH = 22;

      doc.setFillColor(255, 253, 245);
      doc.roundedRect(LM, y, CW, rH, 3, 3, "F");
      doc.setDrawColor(...C.line);
      doc.setLineWidth(0.3);
      doc.roundedRect(LM, y, CW, rH, 3, 3, "S");

      // Icon circle
      doc.setFillColor(...C.amberPale);
      doc.circle(LM + 10, y + 11, 6, "F");
      doc.setFontSize(8);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...C.amber);
      doc.text("R", LM + 10, y + 13.5, { align: "center" });

      doc.setFontSize(9.5);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...C.dark);
      doc.text(rep.report_type || `Report ${ri + 1}`, LM + 19, y + 9);

      doc.setFontSize(8.5);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...C.mid);
      const repNote = doc.splitTextToSize(rep.notes || "No additional notes.", CW - 48);
      doc.text(repNote, LM + 19, y + 16);

      const repDate = rep.createdAt
        ? new Date(rep.createdAt).toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" })
        : "N/A";
      doc.setFontSize(7.5);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...C.muted);
      doc.text(repDate, PW - RM, y + 9, { align: "right" });

      y += rH + 5;
    });
  }

  /* ════════════════════════════════════════════════
     DISCLAIMER
  ════════════════════════════════════════════════ */
  ensurePage(30);
  y += 6;
  doc.setFillColor(255, 248, 230);
  doc.roundedRect(LM, y, CW, 22, 4, 4, "F");
  doc.setDrawColor(...C.amberBorder);
  doc.setLineWidth(0.6);
  doc.roundedRect(LM, y, CW, 22, 4, 4, "S");
  doc.setFillColor(...C.amber);
  doc.roundedRect(LM, y, 5, 22, 3, 3, "F");

  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...C.amber);
  doc.text("DISCLAIMER", LM + 9, y + 8);
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...C.mid);
  const disc = "This report is auto-generated by the Medora platform and MedoraBot AI. It is intended for personal reference only and does not constitute medical advice, diagnosis, or treatment. Always consult a qualified healthcare professional.";
  const dL = doc.splitTextToSize(disc, CW - 16);
  doc.text(dL, LM + 9, y + 14.5);
  y += 28;

  drawFooter();

  /* ── Save ── */
  const safe = (patient.name || "patient").toLowerCase().replace(/\s+/g, "_");
  doc.save(`medora_report_${safe}_${new Date().toISOString().slice(0,10)}.pdf`);
}

/* ══════════════════════════════════════════════════════════════════
   AI TEXT PARSER
══════════════════════════════════════════════════════════════════ */
function parseAIText(raw) {
  if (!raw) return [{ type: "para", text: "No AI summary available." }];

  const blocks = [];
  const lines = raw.split("\n");

  lines.forEach(line => {
    const t = line.trim().replace(/\*\*/g, "").replace(/\*/g, "").replace(/^#+\s*/, "");
    if (!t) { return; }

    // Section headings detection
    if (/^(1\.|2\.|3\.|4\.|HEALTH SUMMARY|KEY OBSERVATIONS|AI SUGGESTIONS|RISK ASSESSMENT|SUMMARY|OBSERVATIONS|SUGGESTIONS|ASSESSMENT)/i.test(t)) {
      // Strip numbering
      const cleaned = t.replace(/^\d+\.\s*/, "").trim();
      blocks.push({ type: "section", text: cleaned });
    } else if (/^[-•▪*]\s/.test(t)) {
      blocks.push({ type: "bullet", text: t.replace(/^[-•▪*]\s*/, "") });
    } else {
      blocks.push({ type: "para", text: t });
    }
  });

  return blocks;
}

/* ══════════════════════════════════════════════════════════════════
   UI HELPERS
══════════════════════════════════════════════════════════════════ */
function showPreviewToast(patientName) {
  let toast = document.querySelector(".pdf-preview-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "pdf-preview-toast";
    document.body.appendChild(toast);
  }
  toast.innerHTML = `
    <div class="pdf-preview-toast-title"><i class="ri-file-pdf-2-line"></i> Health Report Ready</div>
    <div class="pdf-preview-toast-body">
      Complete health report for <strong>${patientName || "patient"}</strong> with AI analysis,
      full consultation timeline, doctor details, referrals &amp; reports has been saved to Downloads.
    </div>`;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 6000);
}
