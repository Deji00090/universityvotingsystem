    // CURSOR
    const dot = document.getElementById('dot');
    const ring = document.getElementById('ring');
    let mx = 0, my = 0, rx = 0, ry = 0;
    document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; });
    function animCursor() {
      dot.style.left = mx + 'px'; dot.style.top = my + 'px';
      rx += (mx - rx) * 0.12; ry += (my - ry) * 0.12;
      ring.style.left = rx + 'px'; ring.style.top = ry + 'px';
      requestAnimationFrame(animCursor);
    }
    animCursor();
    document.querySelectorAll('a, button, .step, .feature-item, .candidate').forEach(el => {
      el.addEventListener('mouseenter', () => ring.classList.add('hover'));
      el.addEventListener('mouseleave', () => ring.classList.remove('hover'));
    });

    // MODAL
    const modal = document.getElementById('modal');
    document.getElementById('loginBtn').addEventListener('click', e => { e.preventDefault(); modal.classList.add('open'); });
    document.getElementById('voteBtn').addEventListener('click', e => { e.preventDefault(); modal.classList.add('open'); });
    document.getElementById('voteBtn2').addEventListener('click', e => { e.preventDefault(); modal.classList.add('open'); });
    document.getElementById('closeModal').addEventListener('click', () => modal.classList.remove('open'));
    modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('open'); });

    // INTERSECTION OBSERVER - reveals
    const reveals = document.querySelectorAll('.reveal');
    const observer = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
    }, { threshold: 0.1 });
    reveals.forEach(r => observer.observe(r));

    // COUNT-UP STATS
    function countUp(el, target, duration = 1800, suffix = '') {
      let start = 0, startTime = null;
      const step = (timestamp) => {
        if (!startTime) startTime = timestamp;
        const progress = Math.min((timestamp - startTime) / duration, 1);
        const val = Math.floor(progress * target);
        el.textContent = val.toLocaleString();
        if (progress < 1) requestAnimationFrame(step);
        else el.textContent = target.toLocaleString();
      };
      requestAnimationFrame(step);
    }

    const statsObserver = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
        countUp(document.getElementById('s1'), 18500);
        countUp(document.getElementById('s2'), 7, 800);
        countUp(document.getElementById('s3'), 74, 1500);
        countUp(document.getElementById('s4'), 34, 1200);
        statsObserver.disconnect();
      }
    }, { threshold: 0.5 });
    statsObserver.observe(document.querySelector('.stats-strip'));

    // LIVE VOTE COUNTER TICKER
    let voteCount = 4721;
    setInterval(() => {
      if (Math.random() > 0.5) {
        voteCount += Math.floor(Math.random() * 3) + 1;
        const el = document.getElementById('voteCounter');
        if (el) el.textContent = voteCount.toLocaleString();
      }
    }, 2000);

    // RESULTS BARS
    const candidates = [
      { name: 'Fatima Al-Hassan', pct: 5, color: 'linear-gradient(90deg,var(--gold),var(--gold-light))' },
      { name: 'Tunde Adeyemi', pct: 5, color: 'linear-gradient(90deg,#3a6fd8,#7fa0e0)' },
      { name: 'Chinwe Eze', pct: 5, color: 'linear-gradient(90deg,#e84855,#f08090)' },
      { name: 'Kojo Darko', pct: 5, color: 'linear-gradient(90deg,#6a4fd8,#a070f0)' },
    ];
    const rmBars = document.getElementById('rmBars');
    candidates.forEach(c => {
      rmBars.innerHTML += `
        <div class="rm-bar-row">
          <div class="rm-bar-top"><span class="rm-name">${c.name}</span><span class="rm-pct">${c.pct}%</span></div>
          <div class="rm-track"><div class="rm-fill" data-width="${c.pct}" style="width:0%;background:${c.color}"></div></div>
        </div>`;
    });
    const barObserver = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
        document.querySelectorAll('.rm-fill').forEach(b => {
          b.style.width = b.dataset.width + '%';
        });
        barObserver.disconnect();
      }
    }, { threshold: 0.3 });
    barObserver.observe(rmBars);



const loginSubmit = document.getElementById("loginSubmit");
const registerSubmit = document.getElementById("registerSubmit");
const matricInput = document.getElementById("matricNo");
const passwordInput = document.getElementById("password");
const modalEl = document.getElementById("modal");
const authMessage = document.getElementById("authMessage");

function showMessage(type, text) {
  authMessage.className = `auth-message show ${type}`;
  authMessage.textContent = text;
}

function clearMessage() {
  authMessage.className = "auth-message";
  authMessage.textContent = "";
}

async function parseResponse(res) {
  const contentType = res.headers.get("content-type");

  if (contentType && contentType.includes("application/json")) {
    return await res.json();
  }

  return null;
}

async function loginUser() {
  clearMessage();

  const matricNumber = matricInput.value.trim();
  const password = passwordInput.value.trim();

  if (!matricNumber || !password) {
    showMessage("error", "Please enter your matric number and password.");
    return;
  }

  try {
    const res = await fetch("http://univotingsystem-001-site1.rtempurl.com/Auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        matricNumber,
        password
      })
    });

    const data = await parseResponse(res);
    console.log("login response:", data);

    if (!res.ok || !data?.success) {
      showMessage("error", data?.data?.message || "Login failed.");
      return;
    }

    const token = data?.data?.token;

    if (!token) {
      showMessage("error", "Login succeeded but no token was returned.");
      return;
    }

    localStorage.setItem("token", token);

    const payload = parseJwt(token);
    const role = payload?.["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"];

    showMessage("success", data?.data?.message || "Login successful. Redirecting...");

    setTimeout(() => {
      modalEl.classList.remove("open");

      if (role === "Admin") {
        window.location.href = "./admin.html";
      } else {
        window.location.href = "./vote.html";
      }
    }, 900);

  } catch (error) {
    console.error(error);
    showMessage("error", "Unable to connect to the server.");
  }
}

async function registerUser() {
  clearMessage();

  const matricNumber = matricInput.value.trim();
  const password = passwordInput.value.trim();

  if (!matricNumber || !password) {
    showMessage("error", "Please enter your matric number and password.");
    return;
  }

  try {
    const res = await fetch("http://univotingsystem-001-site1.rtempurl.com/Auth/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        matricNumber,
        password
      })
    });

    const data = await parseResponse(res);

    if (!res.ok) {
  const msg = data?.message?.toLowerCase();

  if (msg?.includes("exist")) {
    showMessage("error", "This matric number is already registered. Please log in.");
  } else {
    showMessage("error", data?.message || "Registration failed.");
  }
  return;
}

    passwordInput.value = "";
    showMessage("success", "Registration successful. Please log in with your matric number and password.");
  } catch (error) {
    console.error(error);
    showMessage("error", "Unable to connect to the server.");
  }
}

if (loginSubmit) {
  loginSubmit.addEventListener("click", async (e) => {
    e.preventDefault();
    await loginUser();
  });
}

if (registerSubmit) {
  registerSubmit.addEventListener("click", async (e) => {
    e.preventDefault();
    await registerUser();
  });
}

if (matricInput) {
  matricInput.addEventListener("input", clearMessage);
}

if (passwordInput) {
  passwordInput.addEventListener("input", clearMessage);
}

function parseJwt(token) {
  try {
    return JSON.parse(atob(token.split('.')[1]));
  } catch {
    return null;
  }
}

const payload = parseJwt(token);

if (payload?.["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] === "Admin") {
  window.location.href = "./admin.html";
} else {
  window.location.href = "./vote.html";
}