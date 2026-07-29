const STORAGE_KEY   = "ordem_casos_v1";
const CHECKS_KEY    = "ordem_checks_v1";

/* ------------------------------------------------------------------
   1. CASOS DE EXEMPLO
   ------------------------------------------------------------------ */
const MISSIONS_DEFAULT = [
  {
    id: "CASE_001",
    codename: "FAZENDEIRO_DESAPARECIDO",
    classification: "SIGILOSO / NÍVEL B",
    priority: "ALTA",
    status: "ARQUIVADO",
    date: "2032.01.19",
    threat: "ALTA",
    location: "VALINHOS, SP — ROÇA DE SÃO MIGUEL",
    agents: ["EQUIPE DE OPERAÇÕES BIGODES"],
    briefing: "Relatos de uma viúva denuncia uma presença paranormal nas redondezas, informando que um fazendeiro fantasma anda perâmbulando pelos confins daquela área. Indícios e a descrição batem com uma criatura paranormal de conhecimento, entretanto após longa ausência durante todos estes anos podem ter aumentado o risco de que esta criatura possa ser valiosa ao caso 016 (ROSS).",
    objectives: [
      "Mapear a situação, anotar possíveis informações sobre localização e situação da membrana",
      "Descobrir o padrão de escolha da entidade",
      "Afastar a presença maligna da área, ou confiscá-la à Anarchy",
      "Estudar possíveis conexões com o caso 016",
    ],
    notes: ""
  },

  {
    id: "CASE_002",
    codename: "CHORO DE CRIANÇA",
    classification: "SIGILOSO / NÍVEL 9",
    priority: "ALTA",
    status: "ATIVO",
    date: "2032.01.18",
    threat: "ALTA",
    location: "LIMEIRA, SP — ABRIGO QUEIROZ",
    agents: ["EQUIPE DE OPERAÇÕES BIGODES"],
    briefing: "Relatos vindos de sobreviventes constam que, nas redondezas do centro de Limeira, alguma criança sempre fica para trás. Instrutores do abrigo adquiriram o costume de deixar para trás um saco de mantimentos pois de alguma maneira escutam a voz de uma criança ecoando ao fecharem as portas de suas casas. Isso soa como um chamado para a Ordem.",
    objectives: [
      "Mapear a situação, anotar possíveis informações sobre localização e situação da membrana",
      "Descobrir se há alguma entidade",
      "Buscar possível ligação com Cecília",
      "Devolver informações à agência mais próxima",
    ],
    notes: ""
  },
];

/* ------------------------------------------------------------------
   2. ESTADO
   ------------------------------------------------------------------ */
let missions = loadMissions();
let checks   = loadChecks();
let activeFilter = "all";
let searchTerm   = "";
let currentMissionId = null;

function loadMissions(){
  try{
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (Array.isArray(saved) && saved.length) return saved;
  }catch(e){ /* ignore corrupted storage */ }
  return MISSIONS_DEFAULT.slice();
}
function saveMissions(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(missions));
}
function loadChecks(){
  try{ return JSON.parse(localStorage.getItem(CHECKS_KEY) || "{}"); }
  catch(e){ return {}; }
}
function saveChecks(){
  localStorage.setItem(CHECKS_KEY, JSON.stringify(checks));
}

/* ------------------------------------------------------------------
   3. RENDER — BOARD
   ------------------------------------------------------------------ */
const boardEl     = document.getElementById("board");
const emptyStateEl = document.getElementById("emptyState");

const STATUS_COLOR = {
  "ATIVO":        "var(--green)",
  "CONCLUÍDO":    "var(--tan)",
  "COMPROMETIDO": "var(--red)",
  "ARQUIVADO":    "var(--muted)"
};

function renderBoard(){
  const term = searchTerm.trim().toLowerCase();

  const filtered = missions.filter(m => {
    const matchesStatus = activeFilter === "all" || m.status === activeFilter;
    const haystack = [m.codename, m.id, m.location, ...(m.agents||[])].join(" ").toLowerCase();
    const matchesSearch = !term || haystack.includes(term);
    return matchesStatus && matchesSearch;
  });

  boardEl.innerHTML = "";
  emptyStateEl.hidden = filtered.length !== 0;

  filtered.forEach(m => {
    const card = document.createElement("article");
    card.className = "folder";
    card.style.setProperty("--status-color", STATUS_COLOR[m.status] || "var(--tan)");
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `Abrir arquivo ${m.codename}`);

    card.innerHTML = `
      <div class="folder-top">
        <span class="folder-id">${escapeHtml(m.id)}</span>
        <span class="folder-status">${escapeHtml(m.status)}</span>
      </div>
      <h3 class="folder-name">${escapeHtml(m.codename.replace(/_/g," "))}</h3>
      <p class="folder-brief">${escapeHtml(m.briefing || "")}</p>
      <div class="folder-meta">
        <span>${escapeHtml((m.agents||[]).length)} agente(s)</span>
        <span class="threat-tag">${escapeHtml(m.threat || "")}</span>
      </div>
    `;

    card.addEventListener("click", () => openDossier(m.id));
    card.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " "){ e.preventDefault(); openDossier(m.id); }
    });

    boardEl.appendChild(card);
  });
}

function escapeHtml(str){
  return String(str ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[c]));
}

/* ------------------------------------------------------------------
   4. TOOLBAR — filtros e busca
   ------------------------------------------------------------------ */
document.getElementById("statusTabs").addEventListener("click", e => {
  const btn = e.target.closest(".tab");
  if (!btn) return;
  document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
  btn.classList.add("active");
  activeFilter = btn.dataset.status;
  renderBoard();
});

document.getElementById("searchInput").addEventListener("input", e => {
  searchTerm = e.target.value;
  renderBoard();
});

/* ------------------------------------------------------------------
   5. DOSSIER MODAL
   ------------------------------------------------------------------ */
const modalBackdrop = document.getElementById("modalBackdrop");
const stampFlash     = document.getElementById("stampFlash");

function openDossier(id){
  const m = missions.find(x => x.id === id);
  if (!m) return;
  currentMissionId = id;

  document.getElementById("dClassification").textContent = (m.classification || "TOP SECRET").split("/")[0].trim();
  document.getElementById("dOrgLine").textContent = "ORDEM · DIVISÃO DE CASOS ESPECIAIS";
  document.getElementById("dStatusBadge").textContent = m.status;
  document.getElementById("dCodename").textContent = m.codename.replace(/_/g," ");
  document.getElementById("dId").textContent = m.id;
  document.getElementById("dClassFull").textContent = m.classification;
  document.getElementById("dPriority").textContent = m.priority;
  document.getElementById("dStatus").textContent = m.status;
  document.getElementById("dDate").textContent = m.date;
  document.getElementById("dThreat").textContent = m.threat;
  document.getElementById("dLocation").textContent = m.location || "NÃO INFORMADO";
  document.getElementById("dBriefing").textContent = m.briefing || "Sem briefing registrado.";
  document.getElementById("dNotes").textContent = m.notes && m.notes.trim() ? m.notes : "Nenhuma anotação.";
  document.getElementById("dPhotoStamp").textContent = m.status;

  const agentsList = document.getElementById("dAgents");
  agentsList.innerHTML = (m.agents && m.agents.length)
    ? m.agents.map(a => `<li>${escapeHtml(a)}</li>`).join("")
    : "<li>Nenhum agente designado</li>";

  const objList = document.getElementById("dObjectives");
  const missionChecks = checks[id] || {};
  objList.innerHTML = (m.objectives || []).map((obj, i) => {
    const done = !!missionChecks[i];
    return `
      <li class="${done ? "done" : ""}">
        <input type="checkbox" data-index="${i}" ${done ? "checked" : ""} aria-label="Marcar objetivo concluído">
        <span>${escapeHtml(obj)}</span>
      </li>`;
  }).join("") || "<li><span>Nenhum objetivo registrado.</span></li>";

  objList.querySelectorAll('input[type="checkbox"]').forEach(cb => {
    cb.addEventListener("change", () => {
      const idx = cb.dataset.index;
      if (!checks[id]) checks[id] = {};
      checks[id][idx] = cb.checked;
      saveChecks();
      cb.closest("li").classList.toggle("done", cb.checked);
    });
  });

  modalBackdrop.classList.add("open");
  document.body.style.overflow = "hidden";

  // stamp reveal animation
  stampFlash.classList.remove("play");
  void stampFlash.offsetWidth; // reflow to restart animation
  stampFlash.classList.add("play");
}

function closeDossier(){
  modalBackdrop.classList.remove("open");
  document.body.style.overflow = "";
  currentMissionId = null;
}

document.getElementById("closeDossier").addEventListener("click", closeDossier);
modalBackdrop.addEventListener("click", e => {
  if (e.target === modalBackdrop) closeDossier();
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape"){
    if (modalBackdrop.classList.contains("open")) closeDossier();
    if (formBackdrop.classList.contains("open")) closeForm();
  }
});

/* ------------------------------------------------------------------
   6. NOVO CASO — formulário
   ------------------------------------------------------------------ */
const formBackdrop = document.getElementById("formBackdrop");
const caseForm      = document.getElementById("caseForm");

document.getElementById("newCaseBtn").addEventListener("click", () => {
  caseForm.reset();
  formBackdrop.classList.add("open");
  document.body.style.overflow = "hidden";
});

function closeForm(){
  formBackdrop.classList.remove("open");
  document.body.style.overflow = "";
}
document.getElementById("closeForm").addEventListener("click", closeForm);
document.getElementById("cancelForm").addEventListener("click", closeForm);
formBackdrop.addEventListener("click", e => {
  if (e.target === formBackdrop) closeForm();
});

caseForm.addEventListener("submit", e => {
  e.preventDefault();
  const fd = new FormData(caseForm);

  const newMission = {
    id: (fd.get("id") || `CASE_${String(missions.length + 1).padStart(3,"0")}`).trim().toUpperCase().replace(/\s+/g,"_"),
    codename: (fd.get("codename") || "SEM_CODINOME").trim().toUpperCase().replace(/\s+/g,"_"),
    classification: fd.get("classification"),
    priority: fd.get("priority"),
    status: fd.get("status"),
    date: fd.get("date") || "—",
    threat: fd.get("threat"),
    location: fd.get("location") || "",
    agents: (fd.get("agents") || "").split(",").map(s => s.trim()).filter(Boolean),
    briefing: fd.get("briefing") || "",
    objectives: (fd.get("objectives") || "").split("\n").map(s => s.trim()).filter(Boolean),
    notes: fd.get("notes") || ""
  };

  // avoid duplicate ids
  if (missions.some(m => m.id === newMission.id)){
    newMission.id = `${newMission.id}_${Date.now().toString().slice(-4)}`;
  }

  missions.unshift(newMission);
  saveMissions();
  closeForm();
  renderBoard();
  openDossier(newMission.id);
});

/* ------------------------------------------------------------------
   7. INIT
   ------------------------------------------------------------------ */
renderBoard();
