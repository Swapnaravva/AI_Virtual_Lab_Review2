/* =====================================================================
   Student Authentication, Auto-Resume Progress & LMS Dashboard
   ===================================================================== */
(function () {
  const TOKEN_KEY = "simuweb_auth_token";
  let authToken = localStorage.getItem(TOKEN_KEY) || null;
  let currentStudent = null;
  let dashboardData = null;
  let activeCourseFilter = "branch";
  let saveTimer = null;
  let badgeTimer = null;

  function authHeaders(extra = {}) {
    const h = { ...extra };
    if (authToken) h["Authorization"] = `Bearer ${authToken}`;
    return h;
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function formatRelativeTime(iso) {
    if (!iso) return "";
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return "";
    const diffSec = Math.max(0, Math.floor((Date.now() - dt.getTime()) / 1000));
    if (diffSec < 60) return "just now";
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return `${Math.floor(diffSec / 86400)}d ago`;
  }

  function initials(name) {
    if (!name) return "ST";
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("");
  }

  function setSyncBadge(text, state = "saved") {
    const badge = document.getElementById("syncBadge");
    if (!badge) return;
    if (!currentStudent) {
      badge.classList.add("hidden");
      return;
    }
    badge.classList.remove("hidden", "saving", "error");
    if (state === "saving") badge.classList.add("saving");
    if (state === "error") badge.classList.add("error");
    badge.textContent = text;
    if (state === "saved") {
      clearTimeout(badgeTimer);
      badgeTimer = setTimeout(() => {
        badge.textContent = "● Saved";
      }, 1800);
    }
  }

  function renderAuthNav() {
    const area = document.getElementById("authNavArea");
    const wbDashBtn = document.getElementById("wbDashboardBtn");
    const syncBadge = document.getElementById("syncBadge");
    if (!area) return;

    if (currentStudent) {
      const first = currentStudent.full_name.trim().split(/\s+/)[0];
      area.innerHTML = `
        <button type="button" class="student-pill" id="navStudentChip" title="Open Student Dashboard">
          <span class="student-avatar">${escapeHtml(initials(currentStudent.full_name))}</span>
          <span class="student-pill-name">${escapeHtml(first)}</span>
        </button>
        <button type="button" class="btn-auth-logout" id="navLogoutBtn" title="Sign out">Logout</button>
      `;
      document.getElementById("navStudentChip").addEventListener("click", () => {
        if (typeof window.navigateTo === "function") window.navigateTo("dashboard");
      });
      document.getElementById("navLogoutBtn").addEventListener("click", logout);
      if (wbDashBtn) wbDashBtn.classList.remove("hidden");
      if (syncBadge) syncBadge.classList.remove("hidden");
    } else {
      area.innerHTML = `<button type="button" id="openAuthBtn" class="btn-auth-nav">Sign In</button>`;
      document.getElementById("openAuthBtn").addEventListener("click", () => openAuthModal("login"));
      if (wbDashBtn) wbDashBtn.classList.add("hidden");
      if (syncBadge) syncBadge.classList.add("hidden");
    }
  }

  function openAuthModal(tab = "login") {
    const modal = document.getElementById("authModal");
    if (!modal) return;
    modal.classList.remove("hidden");
    switchAuthTab(tab);
    setAuthError("");
  }

  function closeAuthModal() {
    const modal = document.getElementById("authModal");
    if (modal) modal.classList.add("hidden");
    setAuthError("");
  }

  function setAuthError(msg) {
    const box = document.getElementById("authErrorBox");
    if (!box) return;
    if (!msg) {
      box.classList.add("hidden");
      box.textContent = "";
    } else {
      box.classList.remove("hidden");
      box.textContent = msg;
    }
  }

  function switchAuthTab(tab) {
    document.querySelectorAll(".auth-tab").forEach((b) => {
      b.classList.toggle("active", b.dataset.authTab === tab);
    });
    const loginForm = document.getElementById("loginForm");
    const regForm = document.getElementById("registerForm");
    const title = document.getElementById("authModalTitle");
    if (tab === "register") {
      loginForm.classList.add("hidden");
      regForm.classList.remove("hidden");
      if (title) title.innerHTML = "Create <em>Student</em> Account";
    } else {
      regForm.classList.add("hidden");
      loginForm.classList.remove("hidden");
      if (title) title.innerHTML = "Sign in to <em>Virtual Lab</em>";
    }
    setAuthError("");
  }

  async function handleLoginSubmit(e) {
    e.preventDefault();
    const btn = document.getElementById("loginSubmitBtn");
    const identifier = document.getElementById("loginIdentifier").value.trim();
    const password = document.getElementById("loginPassword").value;
    setAuthError("");
    btn.disabled = true;
    try {
      const res = await fetch(apiUrl("/api/auth/login"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.detail || "Could not sign in.");
        return;
      }
      authToken = data.token;
      currentStudent = data.student;
      localStorage.setItem(TOKEN_KEY, authToken);
      renderAuthNav();
      closeAuthModal();
      document.getElementById("loginForm").reset();
      if (typeof window.navigateTo === "function") window.navigateTo("dashboard");
    } catch {
      setAuthError("Could not reach the server. Is FastAPI running?");
    } finally {
      btn.disabled = false;
    }
  }

  async function handleRegisterSubmit(e) {
    e.preventDefault();
    const btn = document.getElementById("regSubmitBtn");
    const payload = {
      full_name: document.getElementById("regName").value.trim(),
      roll_number: document.getElementById("regRoll").value.trim() || null,
      branch: document.getElementById("regBranch").value,
      year: parseInt(document.getElementById("regYear").value, 10),
      email: document.getElementById("regEmail").value.trim(),
      password: document.getElementById("regPassword").value,
    };
    setAuthError("");
    btn.disabled = true;
    try {
      const res = await fetch(apiUrl("/api/auth/register"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.detail || "Could not create account.");
        return;
      }
      authToken = data.token;
      currentStudent = data.student;
      localStorage.setItem(TOKEN_KEY, authToken);
      renderAuthNav();
      closeAuthModal();
      document.getElementById("registerForm").reset();
      if (typeof window.navigateTo === "function") window.navigateTo("dashboard");
    } catch {
      setAuthError("Could not reach the server. Is FastAPI running?");
    } finally {
      btn.disabled = false;
    }
  }

  async function logout() {
    try {
      if (authToken) {
        await fetch(apiUrl("/api/auth/logout"), {
          method: "POST",
          headers: authHeaders(),
        });
      }
    } catch {}
    authToken = null;
    currentStudent = null;
    dashboardData = null;
    localStorage.removeItem(TOKEN_KEY);
    renderAuthNav();
    if (window.activePage === "dashboard") {
      renderDashboardView();
    }
  }

  async function restoreSession() {
    if (!authToken) {
      renderAuthNav();
      return;
    }
    try {
      const res = await fetch(apiUrl("/api/auth/me"), { headers: authHeaders() });
      if (!res.ok) {
        authToken = null;
        currentStudent = null;
        localStorage.removeItem(TOKEN_KEY);
      } else {
        currentStudent = await res.json();
      }
    } catch {}
    renderAuthNav();
  }

  function scheduleSaveProgress(payload, immediate = false) {
    if (!currentStudent || !authToken || !payload?.lab_slug || !payload?.experiment_id) return;
    clearTimeout(saveTimer);
    setSyncBadge("● Saving...", "saving");
    const exec = async () => {
      try {
        const res = await fetch(apiUrl("/api/progress/save"), {
          method: "POST",
          headers: authHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("save failed");
        const data = await res.json();
        setSyncBadge(data.status === "completed" ? "✓ Completed" : "● Saved", "saved");
      } catch {
        setSyncBadge("● Offline", "error");
      }
    };
    if (immediate) exec();
    else saveTimer = setTimeout(exec, 450);
  }

  async function getSavedProgress(labSlug, expId) {
    if (!currentStudent || !authToken || !labSlug || !expId) return null;
    try {
      const q = new URLSearchParams({ lab_slug: labSlug, experiment_id: expId });
      const res = await fetch(apiUrl(`/api/progress/experiment?${q.toString()}`), {
        headers: authHeaders(),
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data.found ? data : null;
    } catch {
      return null;
    }
  }

  function launchSavedExperiment(labSlug, expId) {
    if (typeof window.openLabBySlug === "function") {
      window.openLabBySlug(labSlug, expId);
    }
  }

  function renderCoursesList() {
    const wrap = document.getElementById("dashCoursesList");
    if (!wrap || !dashboardData) return;

    const courses = (dashboardData.courses || []).filter((c) => {
      if (activeCourseFilter === "branch") return c.is_branch_match;
      if (activeCourseFilter === "active") return c.status === "in_progress";
      if (activeCourseFilter === "done") return c.status === "completed";
      return true;
    });

    wrap.innerHTML = "";
    if (courses.length === 0) {
      wrap.innerHTML = `<div class="lms-empty">No labs in this view yet. Try switching to <strong>All Labs</strong> to start your first experiment!</div>`;
      return;
    }

    courses.forEach((c) => {
      const row = document.createElement("div");
      row.className = "lms-course-row";
      const badgeClass = c.status === "completed" ? "done" : (c.status === "in_progress" ? "prog" : "new");
      const badgeText = c.status === "completed" ? "Completed" : (c.status === "in_progress" ? "In Progress" : "Not Started");
      const btnText = c.status === "in_progress" ? "Resume →" : (c.status === "completed" ? "Review →" : "Start →");

      row.innerHTML = `
        <div class="lms-course-main">
          <div class="lms-course-top">
            <strong class="lms-course-title">${escapeHtml(c.title)}</strong>
            <span class="lms-status-pill ${badgeClass}">${badgeText}</span>
          </div>
          <div class="lms-course-meta">Year ${c.year} · Sem ${escapeHtml(c.semester)} · ${escapeHtml(c.discipline)} · ${c.done}/${c.total} completed</div>
          <div class="lms-bar-track"><div class="lms-bar-fill ${badgeClass}" style="width:${c.pct}%"></div></div>
        </div>
        <button type="button" class="btn-lms-launch">${btnText}</button>
      `;
      row.querySelector("button").addEventListener("click", () => launchSavedExperiment(c.slug, c.last_exp_id));
      wrap.appendChild(row);
    });
  }

  async function renderDashboardView() {
    const gate = document.getElementById("dashboardGuestGate");
    const content = document.getElementById("dashboardContent");
    if (!gate || !content) return;

    if (!currentStudent || !authToken) {
      gate.classList.remove("hidden");
      content.classList.add("hidden");
      return;
    }

    gate.classList.add("hidden");
    content.classList.remove("hidden");

    try {
      const res = await fetch(apiUrl("/api/dashboard"), { headers: authHeaders() });
      if (res.status === 401) {
        await logout();
        return;
      }
      dashboardData = await res.json();
    } catch {
      return;
    }

    const s = dashboardData.student;
    const st = dashboardData.stats;
    const first = s.full_name.trim().split(/\s+/)[0];
    document.getElementById("dashWelcomeTitle").innerHTML = `Welcome back, <em>${escapeHtml(first)}</em>`;
    const rollText = s.roll_number ? ` · ${escapeHtml(s.roll_number)}` : "";
    document.getElementById("dashMetaLine").textContent = `${s.branch} · Year ${s.year} · Semester ${s.semester}${rollText}`;

    // KPIs
    document.getElementById("kpiCompleted").textContent = st.completed_experiments;
    document.getElementById("kpiCompletedSub").textContent = `across your labs`;
    document.getElementById("kpiInProgress").textContent = st.in_progress_experiments;
    document.getElementById("kpiPct").textContent = `${st.completion_pct}%`;
    document.getElementById("kpiPctBar").style.width = `${Math.min(100, st.completion_pct)}%`;
    document.getElementById("kpiStreak").textContent = `${st.streak_days} ${st.streak_days === 1 ? "day" : "days"}`;
    document.getElementById("kpiChatsSub").textContent = `${st.total_ai_chats} AI tutor questions`;

    // Continue Learning banner
    const contCard = document.getElementById("dashContinueCard");
    const ci = dashboardData.continue_item;
    if (ci) {
      contCard.classList.remove("hidden");
      const label = ci.status === "completed" ? "Latest Completed" : "Continue Where You Left Off";
      const btnText = ci.status === "completed" ? "Reopen Experiment →" : "Resume Experiment →";
      contCard.innerHTML = `
        <div class="lms-cont-left">
          <span class="lms-cont-kicker">${label} · ${escapeHtml(formatRelativeTime(ci.updated_at))}</span>
          <h3>${escapeHtml(ci.lab_title)}</h3>
          <p>${escapeHtml(ci.experiment_title)} · Step ${Math.min(ci.current_step, ci.total_steps)} of ${ci.total_steps}</p>
          <div class="lms-bar-track lg"><div class="lms-bar-fill prog" style="width:${ci.step_pct}%"></div></div>
        </div>
        <button type="button" class="btn-neo-primary lg" id="resumeLatestBtn">${btnText}</button>
      `;
      document.getElementById("resumeLatestBtn").addEventListener("click", () => {
        launchSavedExperiment(ci.lab_slug, ci.experiment_id);
      });
    } else {
      contCard.classList.add("hidden");
    }

    // Year-wise bars
    const yWrap = document.getElementById("dashYearBars");
    yWrap.innerHTML = "";
    (dashboardData.by_year || []).forEach((y) => {
      const item = document.createElement("div");
      item.className = "lms-year-item";
      item.innerHTML = `
        <div class="lms-year-top">
          <strong>Year ${y.year}</strong>
          <span>${y.done}/${y.total} (${y.pct}%)</span>
        </div>
        <div class="lms-bar-track"><div class="lms-bar-fill prog" style="width:${y.pct}%"></div></div>
      `;
      yWrap.appendChild(item);
    });

    // Recent Activity
    const aWrap = document.getElementById("dashActivityList");
    aWrap.innerHTML = "";
    const acts = dashboardData.recent_activity || [];
    if (acts.length === 0) {
      aWrap.innerHTML = `<div class="lms-empty sm">Open any lab and adjust a slider or run code — your activity will appear here automatically.</div>`;
    } else {
      acts.forEach((a) => {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "lms-activity-item";
        const dotCls = a.status === "completed" ? "done" : "prog";
        el.innerHTML = `
          <span class="act-dot ${dotCls}"></span>
          <div class="act-body">
            <strong>${escapeHtml(a.experiment_title)}</strong>
            <span>${escapeHtml(a.lab_title)} · ${escapeHtml(formatRelativeTime(a.updated_at))}</span>
          </div>
        `;
        el.addEventListener("click", () => launchSavedExperiment(a.lab_slug, a.experiment_id));
        aWrap.appendChild(el);
      });
    }

    renderCoursesList();
  }

  function bindUi() {
    document.getElementById("openAuthBtn")?.addEventListener("click", () => openAuthModal("login"));
    document.getElementById("dashSignInBtn")?.addEventListener("click", () => openAuthModal("login"));
    document.getElementById("dashRegisterBtn")?.addEventListener("click", () => openAuthModal("register"));
    document.getElementById("closeAuthModalBtn")?.addEventListener("click", closeAuthModal);
    document.getElementById("authModalBackdrop")?.addEventListener("click", closeAuthModal);
    document.getElementById("loginForm")?.addEventListener("submit", handleLoginSubmit);
    document.getElementById("registerForm")?.addEventListener("submit", handleRegisterSubmit);
    document.getElementById("dashRefreshBtn")?.addEventListener("click", renderDashboardView);
    document.getElementById("wbDashboardBtn")?.addEventListener("click", () => {
      if (typeof window.navigateTo === "function") window.navigateTo("dashboard");
    });

    document.querySelectorAll(".auth-tab").forEach((btn) => {
      btn.addEventListener("click", () => switchAuthTab(btn.dataset.authTab));
    });

    document.querySelectorAll("#dashCourseFilters .lms-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#dashCourseFilters .lms-tab").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activeCourseFilter = btn.dataset.filter;
        renderCoursesList();
      });
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAuthModal();
    });
  }

  window.simuAuth = {
    getToken: () => authToken,
    getStudent: () => currentStudent,
    isLoggedIn: () => Boolean(currentStudent && authToken),
    authHeaders,
    openAuthModal,
    saveProgress: scheduleSaveProgress,
    getSavedProgress,
    renderDashboard: renderDashboardView,
    init: async () => {
      bindUi();
      await restoreSession();
    },
  };
})();
