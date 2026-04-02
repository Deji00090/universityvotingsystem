const dot = document.getElementById("dot");
const ring = document.getElementById("ring");

const adminMessage = document.getElementById("adminMessage");
const createElectionBtn = document.getElementById("createElectionBtn");
const loadElectionsBtn = document.getElementById("loadElectionsBtn");
const electionsList = document.getElementById("electionsList");
const resultsContainer = document.getElementById("resultsContainer");
const logoutBtn = document.getElementById("logoutBtn");
const adminBadge = document.getElementById("adminBadge");

const createPositionBtn = document.getElementById("createPositionBtn");
const positionElectionID = document.getElementById("positionElectionID");
const positionNameInput = document.getElementById("positionName");
const positionDescriptionInput = document.getElementById("positionDescription");

const createCandidateBtn = document.getElementById("createCandidateBtn");
const candidateElectionID = document.getElementById("candidateElectionID");
const candidatePositionID = document.getElementById("candidatePositionID");
const candidateNameInput = document.getElementById("candidateName");

const token = localStorage.getItem("token");

let mx = 0;
let my = 0;
let rx = 0;
let ry = 0;

if (!token) {
  window.location.href = "./index.html";
}

function parseJwt(jwtToken) {
  try {
    return JSON.parse(atob(jwtToken.split(".")[1]));
  } catch {
    return null;
  }
}

function getRoleFromToken(jwtToken) {
  const payload = parseJwt(jwtToken);
  return payload?.["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"];
}

function getUserFromToken(jwtToken) {
  const payload = parseJwt(jwtToken);
  return payload?.["http://schemas.microsoft.com/ws/2008/06/identity/claims/userdata"] || "Admin";
}

const role = getRoleFromToken(token);
if (role !== "Admin") {
  window.location.href = "./vote.html";
}

if (adminBadge) {
  adminBadge.textContent = getUserFromToken(token);
}

document.addEventListener("mousemove", (e) => {
  mx = e.clientX;
  my = e.clientY;
});

function animCursor() {
  if (dot && ring) {
    dot.style.left = mx + "px";
    dot.style.top = my + "px";

    rx += (mx - rx) * 0.12;
    ry += (my - ry) * 0.12;

    ring.style.left = rx + "px";
    ring.style.top = ry + "px";
  }

  requestAnimationFrame(animCursor);
}
animCursor();

function attachHoverEffects() {
  document.querySelectorAll("a, button, .glass-card, .election-card, .result-card").forEach((el) => {
    if (el.dataset.hoverBound === "true") return;

    el.addEventListener("mouseenter", () => ring?.classList.add("hover"));
    el.addEventListener("mouseleave", () => ring?.classList.remove("hover"));
    el.dataset.hoverBound = "true";
  });
}
attachHoverEffects();

function showMessage(type, text) {
  adminMessage.className = `admin-message show ${type}`;
  adminMessage.textContent = text;
}

function clearMessage() {
  adminMessage.className = "admin-message";
  adminMessage.textContent = "";
}

async function parseResponse(res) {
  const contentType = res.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    return await res.json();
  }
  return null;
}

function formatDate(value) {
  if (!value) return "N/A";
  return new Date(value).toLocaleString();
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function populateElectionDropdown(elections) {
  if (!positionElectionID) return;

  positionElectionID.innerHTML = `<option value="">Select an election</option>`;

  elections.forEach((election) => {
    const electionId = election.id || election.electionID;
    positionElectionID.innerHTML += `
      <option value="${electionId}">
        ${escapeHtml(election.sessionName)}
      </option>
    `;
  });
}

function populateCandidateElectionDropdown(elections) {
  if (!candidateElectionID) return;

  candidateElectionID.innerHTML = `<option value="">Select an election</option>`;

  elections.forEach((election) => {
    const electionId = election.id || election.electionID;
    candidateElectionID.innerHTML += `
      <option value="${electionId}">
        ${escapeHtml(election.sessionName)}
      </option>
    `;
  });
}

function updateDashboardStats(elections) {
  const activeElections = elections.filter((e) => e.isActive).length;
  const closedElections = elections.filter((e) => !e.isActive).length;

  const totalPositions = elections.reduce((sum, election) => {
    return sum + (election.positions?.length || 0);
  }, 0);

  const totalCandidates = elections.reduce((sum, election) => {
    return sum + (election.positions || []).reduce((posSum, position) => {
      return posSum + (position.candidates?.length || 0);
    }, 0);
  }, 0);

  const heroActiveElections = document.getElementById("heroActiveElections");
  const heroTotalPositions = document.getElementById("heroTotalPositions");
  const heroTotalCandidates = document.getElementById("heroTotalCandidates");

  const statsElectionSessions = document.getElementById("statsElectionSessions");
  const statsOpenPositions = document.getElementById("statsOpenPositions");
  const statsCandidates = document.getElementById("statsCandidates");
  const statsClosedElections = document.getElementById("statsClosedElections");

  if (heroActiveElections) heroActiveElections.textContent = activeElections;
  if (heroTotalPositions) heroTotalPositions.textContent = totalPositions;
  if (heroTotalCandidates) heroTotalCandidates.textContent = totalCandidates;

  if (statsElectionSessions) statsElectionSessions.textContent = elections.length;
  if (statsOpenPositions) statsOpenPositions.textContent = totalPositions;
  if (statsCandidates) statsCandidates.textContent = totalCandidates;
  if (statsClosedElections) statsClosedElections.textContent = closedElections;
}

async function createElection() {
  clearMessage();

  const sessionName = document.getElementById("sessionName").value.trim();
  const startDate = document.getElementById("startDate").value;
  const endDate = document.getElementById("endDate").value;

  if (!sessionName || !startDate || !endDate) {
    showMessage("error", "Please fill in all election fields.");
    return;
  }

  if (new Date(endDate) <= new Date(startDate)) {
    showMessage("error", "End date must be after start date.");
    return;
  }

  try {
    const res = await fetch("http://univotingsystem-001-site1.rtempurl.com/Admin/createrelection", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({
        sessionName,
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString()
      })
    });

    const response = await parseResponse(res);

    if (!res.ok || !response?.success) {
      showMessage("error", response?.data?.message || response?.message || "Failed to create election.");
      return;
    }

    showMessage("success", "Election created successfully.");

    document.getElementById("sessionName").value = "";
    document.getElementById("startDate").value = "";
    document.getElementById("endDate").value = "";

    await loadElections();
  } catch (error) {
    console.error("createElection error:", error);
    showMessage("error", `Failed to create election: ${error.message}`);
  }
}

async function loadElections() {
  clearMessage();

  try {
    const res = await fetch("http://univotingsystem-001-site1.rtempurl.com/Admin/elections", {
      headers: {
        "Authorization": `Bearer ${token}`
      }
    });

    const response = await parseResponse(res);
    console.log("admin elections response:", response);

    if (!res.ok || !response?.success) {
      showMessage("error", response?.message || "Failed to load elections.");
      return;
    }

    const elections = response?.data || [];

    populateElectionDropdown(elections);
    populateCandidateElectionDropdown(elections);
    updateDashboardStats(elections);

    if (elections.length === 0) {
      electionsList.innerHTML = `
        <div class="empty-state-card">
          <div class="empty-state-title">No elections found</div>
          <div class="empty-state-copy">Create your first election to begin.</div>
        </div>
      `;
      attachHoverEffects();
      return;
    }

    electionsList.innerHTML = elections.map((election) => {
      const electionId = election.id || election.electionID;
      const isClosed = !election.isActive;

      return `
        <div class="election-card">
          <h4>${escapeHtml(election.sessionName || "Untitled Election")}</h4>

          <div class="election-meta">
            <span><strong>Start:</strong> ${formatDate(election.startDate)}</span>
            <span><strong>End:</strong> ${formatDate(election.endDate)}</span>
            <span><strong>Status:</strong> ${election.isActive ? "Active" : "Closed"}</span>
            <span><strong>Positions:</strong> ${election.positions?.length || 0}</span>
          </div>

          <div class="card-actions">
            <button
              class="btn-primary"
              onclick="toggleElection('${electionId}', ${!election.isActive})"
              type="button"
            >
              <span>${election.isActive ? "Deactivate Election" : "Activate Election"}</span>
            </button>

            ${
              isClosed
                ? `
                  <button
                    class="btn-ghost btn-ghost-solid"
                    onclick="viewAdminResults('${electionId}', '${escapeHtml(election.sessionName || "Election")}')"
                    type="button"
                  >
                    View Results
                  </button>
                `
                : ``
            }
          </div>
        </div>
      `;
    }).join("");

    attachHoverEffects();
  } catch (error) {
    console.error("loadElections error:", error);
    showMessage("error", `Failed to load elections: ${error.message}`);
  }
}

async function createPosition() {
  clearMessage();

  const electionID = positionElectionID.value;
  const positionName = positionNameInput.value.trim();
  const positionDescription = positionDescriptionInput.value.trim();

  if (!electionID || !positionName || !positionDescription) {
    showMessage("error", "Please fill in all position fields.");
    return;
  }

  try {
    const res = await fetch("http://univotingsystem-001-site1.rtempurl.com/Admin/createposition", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({
        positionName,
        positionDescription,
        electionID
      })
    });

    const response = await parseResponse(res);

    if (!res.ok || !response?.success) {
      showMessage("error", response?.data?.message || response?.message || "Failed to create position.");
      return;
    }

    showMessage("success", "Position created successfully.");

    positionElectionID.value = "";
    positionNameInput.value = "";
    positionDescriptionInput.value = "";

    await loadElections();
  } catch (error) {
    console.error("createPosition error:", error);
    showMessage("error", `Failed to create position: ${error.message}`);
  }
}

async function loadPositionsForCandidate(electionId) {
  candidatePositionID.innerHTML = `<option value="">Loading positions...</option>`;

  if (!electionId) {
    candidatePositionID.innerHTML = `<option value="">Select a position</option>`;
    return;
  }

  try {
    const res = await fetch(`http://univotingsystem-001-site1.rtempurl.com/Admin/election/${electionId}/positions`, {
      headers: {
        "Authorization": `Bearer ${token}`
      }
    });

    const response = await parseResponse(res);

    if (!res.ok || !response?.success) {
      candidatePositionID.innerHTML = `<option value="">Failed to load positions</option>`;
      showMessage("error", response?.message || "Failed to load positions.");
      return;
    }

    const positions = response?.data || [];

    if (positions.length === 0) {
      candidatePositionID.innerHTML = `<option value="">No positions found</option>`;
      return;
    }

    candidatePositionID.innerHTML = `<option value="">Select a position</option>`;

    positions.forEach((position) => {
      const positionId = position.id || position.positionID;

      candidatePositionID.innerHTML += `
        <option value="${positionId}">
          ${escapeHtml(position.positionName)}
        </option>
      `;
    });
  } catch (error) {
    console.error("loadPositionsForCandidate error:", error);
    candidatePositionID.innerHTML = `<option value="">Failed to load positions</option>`;
    showMessage("error", `Failed to load positions: ${error.message}`);
  }
}

async function createCandidate() {
  clearMessage();

  const positionID = candidatePositionID.value;
  const candidateName = candidateNameInput.value.trim();

  if (!positionID || !candidateName) {
    showMessage("error", "Please select a position and enter candidate name.");
    return;
  }

  try {
    const res = await fetch("http://univotingsystem-001-site1.rtempurl.com/Admin/createcandidate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({
        candidateName,
        positionID
      })
    });

    const response = await parseResponse(res);

    if (!res.ok || !response?.success) {
      showMessage("error", response?.data?.message || response?.message || "Failed to create candidate.");
      return;
    }

    showMessage("success", "Candidate created successfully.");

    candidateElectionID.value = "";
    candidatePositionID.innerHTML = `<option value="">Select a position</option>`;
    candidateNameInput.value = "";

    await loadElections();
  } catch (error) {
    console.error("createCandidate error:", error);
    showMessage("error", `Failed to create candidate: ${error.message}`);
  }
}

async function toggleElection(id, active) {
  clearMessage();

  try {
    const res = await fetch(`http://univotingsystem-001-site1.rtempurl.com/Admin/activateelection/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({ active })
    });

    const response = await parseResponse(res);

    if (!res.ok || !response?.success) {
      showMessage("error", response?.message || "Failed to update election.");
      return;
    }

    showMessage("success", active ? "Election activated" : "Election deactivated");
    await loadElections();
  } catch (error) {
    console.error("toggleElection error:", error);
    showMessage("error", `Failed: ${error.message}`);
  }
}

async function viewAdminResults(electionId, electionName) {
  clearMessage();

  if (!electionId || electionId === "undefined" || electionId === "null") {
    showMessage("error", "Invalid election id.");
    return;
  }

  try {
    const res = await fetch(`http://univotingsystem-001-site1.rtempurl.com/Admin/election/${electionId}/results`, {
      headers: {
        "Authorization": `Bearer ${token}`
      }
    });

    const response = await parseResponse(res);
    console.log("admin results response:", response);

    if (!res.ok || !response?.success) {
      showMessage("error", response?.errors?.[0] || response?.message || "Failed to load results.");
      resultsContainer.innerHTML = `
        <div class="empty-state-card">
          <div class="empty-state-title">Failed to load results</div>
          <div class="empty-state-copy">Please try again.</div>
        </div>
      `;
      return;
    }

    const results = Array.isArray(response?.data) ? response.data : [];

    if (results.length === 0) {
      resultsContainer.innerHTML = `
        <div class="empty-state-card">
          <div class="empty-state-title">No results available</div>
          <div class="empty-state-copy">No results available for ${escapeHtml(electionName)}.</div>
        </div>
      `;
      attachHoverEffects();
      return;
    }

    resultsContainer.innerHTML = results.map((result) => {
      const candidates = Array.isArray(result.candidates) ? result.candidates : [];
      const totalVotes = candidates.reduce((sum, candidate) => sum + (candidate.voteCount || 0), 0);
      const positionTitle = result.positionName || result.PositionName || "Position";

      return `
        <div class="result-card">
          <h3>${escapeHtml(positionTitle)}</h3>
          <div class="result-total">
            Total Votes: <strong>${totalVotes}</strong>
          </div>

          ${
            candidates.length > 0
              ? candidates.map((candidate) => `
                <div class="result-row">
                  <span>${escapeHtml(candidate.candidateName || candidate.CandidateName || "Candidate")}</span>
                  <strong>${candidate.voteCount ?? candidate.VoteCount ?? 0}</strong>
                </div>
              `).join("")
              : `
                <div class="empty-state-copy">No candidates found for this position.</div>
              `
          }
        </div>
      `;
    }).join("");

    window.location.hash = "results";
    attachHoverEffects();
  } catch (error) {
    console.error("viewAdminResults error:", error);
    showMessage("error", `Failed to load results: ${error.message}`);
  }
}

if (createElectionBtn) {
  createElectionBtn.addEventListener("click", createElection);
}

if (loadElectionsBtn) {
  loadElectionsBtn.addEventListener("click", loadElections);
}

if (createPositionBtn) {
  createPositionBtn.addEventListener("click", createPosition);
}

if (candidateElectionID) {
  candidateElectionID.addEventListener("change", async (e) => {
    await loadPositionsForCandidate(e.target.value);
  });
}

if (createCandidateBtn) {
  createCandidateBtn.addEventListener("click", createCandidate);
}

if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    localStorage.removeItem("token");
    window.location.href = "./index.html";
  });
}

loadElections();

window.toggleElection = toggleElection;
window.viewAdminResults = viewAdminResults;