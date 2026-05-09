document.addEventListener("DOMContentLoaded", () => {
  requireAuth();
  loadPatients();

  // Update Doctor UI Identity dynamically
  const userStr = localStorage.getItem('user');
  if (userStr) {
    try {
      const user = JSON.parse(userStr);
      if (user && user.name) {
        const rawName = user.name;
        const displayName = rawName.toLowerCase().startsWith('dr.') ? rawName : `Dr. ${rawName}`;
        const infoEl = document.getElementById('user-info');
        if (infoEl) infoEl.textContent = displayName;
      }
    } catch(e) {}
  }
});

function openModal(id) {
  document.getElementById(id).classList.add("active");
}

function closeModal(id) {
  document.getElementById(id).classList.remove("active");
}

async function loadPatients() {
  try {
    const patients = await apiRequest("/patients");
    const list = document.getElementById("patients-list");
    list.innerHTML = "";

    if (!patients || patients.length === 0) {
      list.innerHTML =
        '<tr><td colspan="6" style="text-align: center; color: var(--text-muted);">No patients found.</td></tr>';
      return;
    }

    patients.forEach((p) => {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td style="padding: 12px 16px; border-bottom: 1px solid rgba(0,0,0,0.05); font-family: monospace; color: var(--primary); font-weight: 600;">
          <a href="patient_detail.html?id=${p.patient_id}" style="text-decoration: none; color: inherit;">${p.patient_id}</a>
        </td>
        <td style="padding: 12px 16px; border-bottom: 1px solid rgba(0,0,0,0.05); font-weight: 600; color:#181310;">${p.name}</td>
        <td style="padding: 12px 16px; border-bottom: 1px solid rgba(0,0,0,0.05); color: #7f7368;">${p.age} / ${p.gender}</td>
        <td style="padding: 12px 16px; border-bottom: 1px solid rgba(0,0,0,0.05);">
          <span style="background: rgba(238,152,0,0.15); color: #c67600; padding:4px 8px; border-radius:6px; font-size:12px; font-weight:700;">${p.blood_group || "N/A"}</span>
        </td>
        <td style="padding: 12px 16px; border-bottom: 1px solid rgba(0,0,0,0.05); color: #7f7368;">${p.phone}</td>
        <td style="padding: 12px 16px; border-bottom: 1px solid rgba(0,0,0,0.05); text-align: right;">
          <a href="patient_detail.html?id=${p.patient_id}" class="doctor-ghost-button" style="text-decoration:none; padding:6px 12px; font-size:12px; display:inline-flex; align-items:center; gap:4px; margin-right:4px;">
            <i class="ri-eye-line"></i> View
          </a>
          <button class="doctor-icon-button" style="border: 1px solid rgba(220,38,38,0.2); color: #dc2626; width:28px; height:28px;" onclick="deletePatient('${p.patient_id}')" title="Delete">
            <i class="ri-delete-bin-line"></i>
          </button>
        </td>
      `;
      list.appendChild(row);
    });
  } catch (err) {}
}

async function addPatient(e) {
  e.preventDefault();
  const name = document.getElementById("p-name").value;
  const email = document.getElementById("p-email").value;
  const aadhaar = document.getElementById("p-aadhaar").value;
  const age = document.getElementById("p-age").value;
  const gender = document.getElementById("p-gender").value;
  const bg = document.getElementById("p-bg").value;
  const phone = document.getElementById("p-phone").value;
  const address = document.getElementById("p-address").value;

  try {
    const res = await apiRequest("/patients", "POST", {
      name,
      email,
      aadhaar,
      age,
      gender,
      blood_group: bg,
      phone,
      address,
    });

    showToast("Patient Registered Successfully");
    closeModal("addPatientModal");

    // Reset Form
    document.getElementById("p-name").value = "";
    document.getElementById("p-email").value = "";
    document.getElementById("p-aadhaar").value = "";

    // Display QR code mapped from the response payload
    document.getElementById("qr-code-img").src = res.qr;
    openModal("qrModal");

    loadPatients();
  } catch (err) {
    console.error(err);
  }
}

async function deletePatient(id) {
  if (!confirm("Are you sure you want to permanently delete this patient?"))
    return;
  try {
    await apiRequest(`/patients/${id}`, "DELETE");
    showToast("Patient deleted successfully");
    loadPatients();
  } catch (err) {
    console.error(err);
  }
}

function downloadDoctorQR() {
  const qrUrl = document.getElementById("qr-code-img").src;
  if (!qrUrl) return;

  const a = document.createElement("a");
  a.href = qrUrl;
  a.download = `Patient_QR.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function downloadDoctorQR() {
  const qrUrl = document.getElementById("qr-code-img").src;
  if (!qrUrl) return;

  const a = document.createElement("a");
  a.href = qrUrl;
  a.download = `Patient_QR.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
