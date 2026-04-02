const dot = document.getElementById("dot");
const ring = document.getElementById("ring");
let mx = 0, my = 0, rx = 0, ry = 0;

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

const token = localStorage.getItem("token");
const voterMessage = document.getElementById("voterMessage");
const electionsList = document.getElementById("electionsList");
const positionsContainer = document.getElementById("positionsContainer");
const resultsContainer = document.getElementById("resultsContainer");
const selectedElectionBox = document.getElementById("selectedElectionBox");
const refreshElectionsBtn = document.getElementById("refreshElectionsBtn");
const logoutBtn = document.getElementById("logoutBtn");
const userBadge = document.getElementById("userBadge");
const votedPositions = new Set();

let currentElectionId = null;
let currentElectionName = null;
let currentElectionIsActive = null;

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

function getMatricFromToken(jwtToken) {
  const payload = parseJwt(jwtToken);
  return payload?.["http://schemas.microsoft.com/ws/2008/06/identity/claims/userdata"] || "Voter";
}

if (!token) {
  window.location.href = "./index.html";
} else {
  const role = getRoleFromToken(token);
  if (role === "Admin") {
    window.location.href = "./admin.html";
  }
}

if (userBadge) {
  userBadge.textContent = getMatricFromToken(token);
}

function showMessage(type, text) {
  if (!voterMessage) return;
  voterMessage.className = `message show ${type}`;
  voterMessage.textContent = text;
}

function clearMessage() {
  if (!voterMessage) return;
  voterMessage.className = "message";
  voterMessage.textContent = "";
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

function attachHoverEffects() {
  document
    .querySelectorAll("a, button, .election-card, .position-card, .result-card, .candidate-item")
    .forEach((el) => {
      if (el.dataset.hoverBound === "true") return;

      el.addEventListener("mouseenter", () => ring?.classList.add("hover"));
      el.addEventListener("mouseleave", () => ring?.classList.remove("hover"));
      el.dataset.hoverBound = "true";
    });
}

function normalizeToArray(data) {
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object") return [data];
  return [];
}

function updateStats(elections) {
  const activeElections = elections.filter((e) => e.isActive);
  const closedElections = elections.filter((e) => !e.isActive);

  const totalPositions = activeElections.reduce((sum, election) => {
    return sum + (election.positions?.length || 0);
  }, 0);

  const activeElectionCount = document.getElementById("activeElectionCount");
  const activePositionCount = document.getElementById("activePositionCount");
  const closedElectionCount = document.getElementById("closedElectionCount");
  const statsElectionCount = document.getElementById("statsElectionCount");
  const statsPositionsCount = document.getElementById("statsPositionsCount");
  const statsClosedCount = document.getElementById("statsClosedCount");

  if (activeElectionCount) activeElectionCount.textContent = activeElections.length;
  if (activePositionCount) activePositionCount.textContent = totalPositions;
  if (closedElectionCount) closedElectionCount.textContent = closedElections.length;
  if (statsElectionCount) statsElectionCount.textContent = activeElections.length;
  if (statsPositionsCount) statsPositionsCount.textContent = totalPositions;
  if (statsClosedCount) statsClosedCount.textContent = closedElections.length;
}

async function loadElections() {
  clearMessage();

  try {
    const res = await fetch("http://univotingsystem-001-site1.rtempurl.com/Voter/elections", {
      headers: {
        "Authorization": `Bearer ${token}`
      }
    });

    const response = await parseResponse(res);
    console.log("voter elections response:", response);

    if (!res.ok || !response?.success) {
      showMessage("error", response?.errors?.[0] || response?.message || "Failed to load elections.");
      electionsList.innerHTML = `
        <div class="empty-state-card">
          <div class="empty-state-title">Failed to load elections</div>
          <div class="empty-state-copy">Please try again.</div>
        </div>
      `;
      return;
    }

    const elections = normalizeToArray(response?.data);
    updateStats(elections);

    if (elections.length === 0) {
      electionsList.innerHTML = `
        <div class="empty-state-card">
          <div class="empty-state-title">No elections available</div>
          <div class="empty-state-copy">There are no elections available right now.</div>
        </div>
      `;
      attachHoverEffects();
      return;
    }

    electionsList.innerHTML = elections.map((election) => {
      const electionId = election.id || election.electionID || "";
      const safeName = escapeHtml(election.sessionName);
      const isClosed = !election.isActive;

      return `
        <div class="election-card ${isClosed ? "closed-election-card" : ""}">
          <h3>${safeName}</h3>
          <div class="meta-list">
            <span><strong>Start:</strong> ${formatDate(election.startDate)}</span>
            <span><strong>End:</strong> ${formatDate(election.endDate)}</span>
            <span><strong>Status:</strong> ${election.isActive ? "Active" : "Closed"}</span>
            <span><strong>Positions:</strong> ${election.positions?.length || 0}</span>
          </div>

          <div class="card-actions">
            <button
              class="btn-primary"
              onclick="openElection('${electionId}', '${safeName}')"
              type="button"
            >
              <span>${election.isActive ? "Open Election" : "View Closed Election"}</span>
            </button>

            ${
              isClosed
                ? `
                  <button
                    class="btn-ghost btn-ghost-solid"
                    onclick="viewResults('${electionId}', '${safeName}')"
                    type="button"
                  >
                    View Results
                  </button>
                `
                : `
                  <div class="results-locked-label">Results available after closure</div>
                `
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

async function openElection(electionId, electionName) {
  clearMessage();

  if (!electionId || electionId === "undefined" || electionId === "null") {
    showMessage("error", "Invalid election id.");
    return;
  }

  currentElectionId = electionId;
  currentElectionName = electionName;

  selectedElectionBox.style.display = "block";

  try {
    const res = await fetch(`http://univotingsystem-001-site1.rtempurl.com/Voter/election/${electionId}`, {
      headers: {
        "Authorization": `Bearer ${token}`
      }
    });

    const response = await parseResponse(res);
    console.log("single election response:", response);

    if (!res.ok || !response?.success) {
      showMessage("error", response?.errors?.[0] || response?.message || "Failed to load election.");
      positionsContainer.innerHTML = `
        <div class="empty-state-card">
          <div class="empty-state-title">Failed to load election</div>
          <div class="empty-state-copy">Please try again.</div>
        </div>
      `;
      return;
    }

    const election = response?.data;
    const positions = election?.positions || [];
    currentElectionIsActive = election?.isActive ?? false;

    selectedElectionBox.innerHTML = `
      Currently viewing:
      <strong>${escapeHtml(electionName)}</strong>
      ${currentElectionIsActive ? `<span class="election-status-inline active">OPEN FOR VOTING</span>` : `<span class="election-status-inline closed">CLOSED</span>`}
    `;

    if (positions.length === 0) {
      positionsContainer.innerHTML = `
        <div class="empty-state-card">
          <div class="empty-state-title">No positions found</div>
          <div class="empty-state-copy">This election does not have any positions yet.</div>
        </div>
      `;
      attachHoverEffects();
      return;
    }

    positionsContainer.innerHTML = positions.map((position) => {
      const hasVoted = votedPositions.has(position.id);
      const isClosed = !currentElectionIsActive;

      return `
        <div class="position-card ${hasVoted ? "position-voted" : ""}">
          <div class="position-header-row">
            <div>
              <h3>${escapeHtml(position.positionName)}</h3>
              <div class="subtle">${escapeHtml(position.positionDescription || "No description")}</div>
            </div>
            ${
              isClosed
                ? `<div class="voted-badge">CLOSED</div>`
                : hasVoted
                  ? `<div class="voted-badge">VOTED</div>`
                  : ``
            }
          </div>

          <div class="candidate-list">
            ${position.candidates.length > 0
              ? position.candidates.map((candidate) => `
                <div class="candidate-item ${hasVoted || isClosed ? "candidate-disabled" : ""}">
                  <div class="candidate-top">
                    <div>
                      <div class="candidate-name">${escapeHtml(candidate.candidateName)}</div>
                      <div class="subtle">Candidate</div>
                    </div>
                  </div>

                  <button
                    class="btn-primary full-btn"
                    onclick="castVote('${candidate.id}', '${position.id}', '${election.id}')"
                    type="button"
                    ${hasVoted || isClosed ? "disabled" : ""}
                  >
                    <span>${isClosed ? "Closed" : hasVoted ? "Voted" : "Vote"}</span>
                  </button>
                </div>
              `).join("")
              : `
                <div class="empty-state-card">
                  <div class="empty-state-title">No candidates available</div>
                  <div class="empty-state-copy">No candidates have been added for this position.</div>
                </div>
              `
            }
          </div>
        </div>
      `;
    }).join("");

    attachHoverEffects();
  } catch (error) {
    console.error("openElection error:", error);
    showMessage("error", `Failed to load election: ${error.message}`);
  }
}

async function castVote(candidateID, positionID, electionID) {
  clearMessage();

  if (currentElectionIsActive === false) {
    showMessage("error", "This election is no longer active.");
    return;
  }

  if (votedPositions.has(positionID)) {
    showMessage("error", "You have already voted for this position.");
    return;
  }

  try {
    const res = await fetch("http://univotingsystem-001-site1.rtempurl.com/Voter/VoteCast", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({
        candidateID,
        positionID,
        electionID
      })
    });

    const response = await parseResponse(res);
    console.log("cast vote response:", response);

    if (!res.ok || !response?.success) {
      const errorText =
        response?.errors?.[0] ||
        response?.data?.message ||
        response?.message ||
        "Failed to cast vote.";

      showMessage("error", errorText);
      return;
    }

    votedPositions.add(positionID);
    showMessage("success", "Vote recorded successfully.");
    await openElection(electionID, currentElectionName || "Election");
  } catch (error) {
    console.error("castVote error:", error);
    showMessage("error", `Failed to cast vote: ${error.message}`);
  }
}

async function viewResults(electionId, electionName) {
  clearMessage();

  if (!electionId || electionId === "undefined" || electionId === "null") {
    showMessage("error", "Invalid election id.");
    return;
  }

  try {
    const res = await fetch(`http://univotingsystem-001-site1.rtempurl.com/Voter/election/${electionId}/results`, {
      headers: {
        "Authorization": `Bearer ${token}`
      }
    });

    const response = await parseResponse(res);
    console.log("results response:", response);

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
          <div class="subtle result-total">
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

    attachHoverEffects();
  } catch (error) {
    console.error("viewResults error:", error);
    showMessage("error", `Failed to load results: ${error.message}`);
  }
}

if (refreshElectionsBtn) {
  refreshElectionsBtn.addEventListener("click", loadElections);
}

if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    localStorage.removeItem("token");
    window.location.href = "./index.html";
  });
}

loadElections();

window.openElection = openElection;
window.castVote = castVote;
window.viewResults = viewResults;

attachHoverEffects();