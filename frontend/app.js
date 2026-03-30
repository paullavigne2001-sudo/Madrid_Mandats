const API_BASE = "http://127.0.0.1:8000";

const fileInput = document.getElementById("fileInput");
const uploadBtn = document.getElementById("uploadBtn");
const uploadStatus = document.getElementById("uploadStatus");
const jobsDiv = document.getElementById("jobs");
const viewer = document.getElementById("viewer");
const accountFilter = document.getElementById("accountFilter");
const visionFilter = document.getElementById("visionFilter");
const summaryDiv = document.getElementById("summary");
const accountTable = document.getElementById("accountTable");
const detailTable = document.getElementById("detailTable");
const downloadLink = document.getElementById("downloadLink");

let currentData = null;

async function fetchJobs() {
  const res = await fetch(`${API_BASE}/jobs`);
  const jobs = await res.json();
  renderJobs(jobs);
}

function renderJobs(jobs) {
  jobsDiv.innerHTML = "";
  if (!jobs.length) {
    jobsDiv.innerHTML = "<div class='muted'>Aucun contrôle pour le moment.</div>";
    return;
  }

  jobs.forEach(job => {
    const row = document.createElement("div");
    row.className = "job-row";
    row.innerHTML = `
      <div>
        <strong>${job.id}</strong><br>
        <span>${job.filename}</span><br>
        <span class="muted">${job.created_at}</span>
      </div>
      <div class="job-actions">
        <button data-open="${job.id}">Ouvrir</button>
        <a href="${API_BASE}/jobs/${job.id}/download" target="_blank">Télécharger</a>
        <button data-delete="${job.id}">Supprimer</button>
      </div>
    `;
    jobsDiv.appendChild(row);
  });

  jobsDiv.querySelectorAll("[data-open]").forEach(btn => {
    btn.addEventListener("click", () => loadJob(btn.dataset.open));
  });

  jobsDiv.querySelectorAll("[data-delete]").forEach(btn => {
    btn.addEventListener("click", async () => {
      await fetch(`${API_BASE}/jobs/${btn.dataset.delete}`, { method: "DELETE" });
      if (currentData && currentData.job_id === btn.dataset.delete) {
        viewer.hidden = true;
        currentData = null;
      }
      fetchJobs();
    });
  });
}

async function uploadFile() {
  const file = fileInput.files[0];
  if (!file) {
    uploadStatus.textContent = "Sélectionne un fichier.";
    return;
  }

  uploadStatus.textContent = "Contrôle en cours...";
  const form = new FormData();
  form.append("file", file);

  const res = await fetch(`${API_BASE}/jobs`, {
    method: "POST",
    body: form
  });

  if (!res.ok) {
    uploadStatus.textContent = "Erreur lors du traitement.";
    return;
  }

  const data = await res.json();
  uploadStatus.textContent = "Contrôle terminé.";
  await fetchJobs();
  await loadJob(data.id);
}

function renderAccountTable(rows) {
  accountTable.innerHTML = "";
  if (!rows.length) return;

  const header = "<tr><th>Compte</th><th>Total MADRID</th><th>Total MANDATS</th><th>Écart</th><th>Contrôle final</th></tr>";
  const body = rows.map(r => `
    <tr>
      <td>${r.compte}</td>
      <td>${r.total_madrid}</td>
      <td>${r.total_mandats}</td>
      <td class="${r.ecart_global >= 0 ? "positive" : "negative"}">${r.ecart_global}</td>
      <td>${r.controle_final}</td>
    </tr>
  `).join("");
  accountTable.innerHTML = header + body;
}

function renderDetailTable(rows) {
  detailTable.innerHTML = "";
  if (!rows.length) return;

  const header = "<tr><th>Priorité</th><th>Vision</th><th>Compte</th><th>Type</th><th>Impact</th><th>Clé</th><th>Réf fiche</th><th>Constat</th><th>Action</th><th>Détail</th></tr>";
  const body = rows.map(r => `
    <tr>
      <td>${r.priorite ?? ""}</td>
      <td>${r.vision ?? ""}</td>
      <td>${r.compte ?? ""}</td>
      <td>${r.type ?? ""}</td>
      <td class="${Number(r.impact || 0) >= 0 ? "positive" : "negative"}">${r.impact ?? ""}</td>
      <td>${r.cle ?? ""}</td>
      <td>${r.ref_fiche ?? ""}</td>
      <td>${r.constat ?? ""}</td>
      <td>${r.action ?? ""}</td>
      <td>${r.detail ?? ""}</td>
    </tr>
  `).join("");
  detailTable.innerHTML = header + body;
}

function applyFilters() {
  if (!currentData) return;

  const account = accountFilter.value;
  const vision = visionFilter.value;

  let details = currentData.anomalies || [];
  if (account) details = details.filter(x => x.compte === account);
  if (vision) details = details.filter(x => x.vision === vision);

  renderDetailTable(details);
}

async function loadJob(jobId) {
  const res = await fetch(`${API_BASE}/jobs/${jobId}`);
  const data = await res.json();
  currentData = data;
  viewer.hidden = false;

  summaryDiv.innerHTML = `
    <div><strong>Fichier :</strong> ${data.filename}</div>
    <div><strong>Contrôle :</strong> ${data.id}</div>
  `;

  const comptes = ["", ...(data.synthese_comptes || []).map(x => x.compte)];
  accountFilter.innerHTML = comptes.map(c => `<option value="${c}">${c || "Tous"}</option>`).join("");

  renderAccountTable(data.synthese_comptes || []);
  renderDetailTable(data.anomalies || []);
  downloadLink.href = `${API_BASE}/jobs/${jobId}/download`;
}

uploadBtn.addEventListener("click", uploadFile);
accountFilter.addEventListener("change", applyFilters);
visionFilter.addEventListener("change", applyFilters);

fetchJobs();