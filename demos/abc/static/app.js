window.QueueApp = (() => {
  const state = {
    es: null,
    reconnectTimer: null,
    lastSpokenKey: "",
    _pendingEvent: null,
    voiceEnabled: localStorage.getItem("clinic_voice_enabled") === "true",
  };

  const qs = (s) => document.querySelector(s);
  const qsa = (s) => Array.from(document.querySelectorAll(s));

  const escapeHTML = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (m) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[m],
    );

  function getToken() {
    try {
      return localStorage.getItem("clinic_queue_token") || "";
    } catch (_) {
      return "";
    }
  }

  function getRole() {
    try {
      return localStorage.getItem("clinic_queue_role") || "";
    } catch (_) {
      return "";
    }
  }

  function clearSession() {
    try {
      localStorage.removeItem("clinic_queue_token");
      localStorage.removeItem("clinic_queue_role");
    } catch (_) {}
  }

  function authHeaders() {
    const t = getToken();
    return t ? { Authorization: `Bearer ${t}` } : {};
  }

  async function getJSON(url, options = {}) {
    const headers = {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    };

    let res;
    try {
      res = await fetch(url, { ...options, headers });
    } catch (_) {
      throw new Error("Network error — check connection.");
    }

    if (res.status === 401) {
      clearSession();

      const retryHeaders = { "Content-Type": "application/json" };
      let retryRes;

      try {
        retryRes = await fetch(url, { ...options, headers: retryHeaders });
      } catch (_) {
        throw new Error("Network error — check connection.");
      }

      const retryText = await retryRes.text();
      let retryData = {};
      try {
        retryData = retryText ? JSON.parse(retryText) : {};
      } catch (_) {}

      if (!retryRes.ok) {
        throw new Error(retryData.error || "Unauthorized");
      }

      return retryData;
    }

    const text = await res.text();
    let data = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch (_) {}

    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }

    return data;
  }

  function showAlert(id, type, msg) {
    const el = typeof id === "string" ? qs(id) : id;
    if (!el) return;
    el.className = `alert ${type || "info"}`;
    el.textContent = msg;
    el.classList.remove("hidden");
  }

  function hideAlert(id) {
    const el = typeof id === "string" ? qs(id) : id;
    if (el) el.classList.add("hidden");
  }

  function setText(selector, value) {
    const el = qs(selector);
    if (el) el.textContent = value;
  }

  function labelForService(s) {
    return (
      {
        consultation: "Consultation",
        treatment: "Treatment",
        animal_bite: "Animal Bite",
        pharmacy: "Pharmacy",
      }[s] ||
      s ||
      ""
    );
  }

  function formatDate(v) {
    if (!v) return "";
    const d = new Date(v);
    return Number.isNaN(d.getTime())
      ? v
      : d.toLocaleDateString([], {
          year: "numeric",
          month: "long",
          day: "numeric",
        });
  }

  function formatTime(v) {
    if (!v) return "";
    const d = new Date(v);
    return Number.isNaN(d.getTime())
      ? v
      : d.toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit",
        });
  }

  function closeEvents() {
    if (state.es) {
      state.es.close();
      state.es = null;
    }

    if (state.reconnectTimer) {
      clearTimeout(state.reconnectTimer);
      state.reconnectTimer = null;
    }
  }

  function connectEvents(cb) {
    closeEvents();

    const es = new EventSource("/events");
    state.es = es;

    es.addEventListener("state", (e) => {
      try {
        cb(JSON.parse(e.data));
      } catch (_) {}
    });

    es.onerror = () => {
      es.close();
      state.reconnectTimer = setTimeout(() => connectEvents(cb), 2000);
    };
  }

  function updateVoiceUI() {
    const checkbox = qs("#voiceToggle");
    const button = qs("#voiceToggleBtn");
    const status = qs("#voiceStatus");

    if (checkbox) checkbox.checked = state.voiceEnabled;
    if (button)
      button.textContent = state.voiceEnabled ? "Voice: ON" : "Voice: OFF";

    if (status) {
      status.textContent = state.voiceEnabled
        ? "Voice announcements enabled"
        : "Click the button once to enable voice";
    }
  }

  function announceTicket(ticketCode, action) {
    if (!("speechSynthesis" in window)) return;
    if (!ticketCode) return;

    const spelled = ticketCode.split("").join(", ");
    const phrase =
      action === "recall"
        ? `Attention. Recall. Ticket number ${spelled}. Please proceed to the counter.`
        : `Now serving ticket number ${spelled}. Please proceed to the counter.`;

    window.speechSynthesis.cancel();

    const u = new SpeechSynthesisUtterance(phrase);
    u.lang = "en-PH";
    u.rate = 0.92;
    u.pitch = 1.0;
    u.volume = 1.0;
    window.speechSynthesis.speak(u);
  }

  function maybeSpeak(event) {
    if (!event) return;

    const voiceToggle = qs("#voiceToggle");
    if (voiceToggle && !voiceToggle.checked) return;

    if (!("speechSynthesis" in window)) {
      showAlert(
        "#displayAlert",
        "error",
        "Voice announcement is not supported in this browser.",
      );
      return;
    }

    const key =
      event.seq != null
        ? `seq:${event.seq}`
        : `${event.action || ""}|${event.ticket_code || ""}|${event.label || ""}|${event.called_at || ""}|${event.message || ""}`;

    if (state.lastSpokenKey === key) return;
    state.lastSpokenKey = key;

    const repeat = Number(qs("#voiceRepeat")?.value || "2");
    const message =
      event.message ||
      (event.action === "recall"
        ? `Recall. ${String(event.ticket_code || "").replace(/-/g, " ")}. Please proceed to ${event.label || "the station"}.`
        : `${String(event.ticket_code || "").replace(/-/g, " ")}. Please proceed to ${event.label || "the station"}.`);

    window.speechSynthesis.cancel();

    for (let i = 0; i < repeat; i++) {
      const u = new SpeechSynthesisUtterance(message);
      u.rate = 0.95;
      u.pitch = 1;
      u.volume = 1;
      window.speechSynthesis.speak(u);
    }
  }

  function initKiosk() {
    let current = null;

    qsa(".service-button").forEach((btn) =>
      btn.addEventListener("click", async () => {
        hideAlert("#kioskAlert");

        try {
          const ticket = await getJSON("/api/tickets", {
            method: "POST",
            body: JSON.stringify({ service: btn.dataset.service }),
          });

          current = ticket;

          const panel = qs("#ticketPreview");
          if (panel) {
            panel.classList.remove("empty");
            panel.innerHTML = `
              <div class="ticket-label">Your queue number</div>
              <div class="ticket-code-large">${escapeHTML(ticket.ticket_code)}</div>
              <div class="ticket-service">${escapeHTML(labelForService(ticket.service))}</div>
              <div class="ticket-station-hint">Please wait until your number is called on the display</div>
            `;
          }

          if (qs("#printTicketBtn")) qs("#printTicketBtn").disabled = false;
          if (qs("#resetTicketBtn")) qs("#resetTicketBtn").disabled = false;

          showAlert(
            "#kioskAlert",
            "success",
            `Queue number created: ${ticket.ticket_code}`,
          );
        } catch (err) {
          showAlert("#kioskAlert", "error", err.message);
        }
      }),
    );

    qs("#printTicketBtn")?.addEventListener("click", () => {
      if (current) window.print();
    });

    qs("#resetTicketBtn")?.addEventListener("click", () => {
      current = null;

      const p = qs("#ticketPreview");
      if (p) {
        p.classList.add("empty");
        p.innerHTML = `
          <div class="ticket-label">Waiting for selection</div>
          <div class="ticket-code-large">---</div>
          <div class="ticket-service">Please choose a service first</div>
          <div class="ticket-station-hint">Watch the display screen for your number</div>
        `;
      }

      if (qs("#printTicketBtn")) qs("#printTicketBtn").disabled = true;
      if (qs("#resetTicketBtn")) qs("#resetTicketBtn").disabled = true;

      hideAlert("#kioskAlert");
    });
  }

  function renderWaitingQueue(summary = []) {
    const waitingWrap = qs("#waitingQueuePanel");
    if (!waitingWrap) return;

    if (!summary.length) {
      waitingWrap.innerHTML = `<div class="queue-empty">No waiting queue yet.</div>`;
      return;
    }

    waitingWrap.innerHTML = summary
      .map((item) => {
        const nextTags =
          item.next_up && item.next_up.length
            ? item.next_up
                .map(
                  (code) =>
                    `<span class="queue-tag">${escapeHTML(code)}</span>`,
                )
                .join("")
            : `<span class="queue-tag empty-tag">None</span>`;

        return `
          <div class="waiting-service-card">
            <div class="waiting-top">
              <div>
                <h3>${escapeHTML(item.label)}</h3>
                <p class="helper-text">Waiting patients</p>
              </div>
              <div class="waiting-count">${item.waiting_count || 0}</div>
            </div>
            <div class="waiting-next">
              <strong>Next in line:</strong>
              <div class="waiting-tags">${nextTags}</div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function serviceForStation(stationName, activeTicket) {
    if (activeTicket?.service) return labelForService(activeTicket.service);

    const key = String(stationName || "").toLowerCase();
    if (key.includes("consult")) return "Consultation";
    if (key.includes("treatment")) return "Treatment";
    if (key.includes("animal")) return "Animal Bite";
    if (key.includes("pharmacy")) return "Pharmacy";
    return "";
  }

  function renderStaffState(data) {
    const totals = data?.totals || {};

    setText("#totalToday", totals.created || 0);
    setText("#totalCreated", totals.created || 0);
    setText("#totalWaiting", totals.waiting || 0);
    setText("#totalServing", totals.active || 0);
    setText("#totalActive", totals.active || 0);
    setText("#totalCompleted", totals.completed || 0);

    setText("#statTotal", totals.created || 0);
    setText("#statWaiting", totals.waiting || 0);
    setText("#statServing", totals.active || 0);
    setText("#statDone", totals.completed || 0);

    renderWaitingQueue(data.summary || []);

    const wrap = qs("#staffCards");
    if (!wrap) return;

    wrap.innerHTML = (data.stations || [])
      .map((station) => {
        const active = station.ticket;
        const serviceLabel = serviceForStation(
          station.station || station.label,
          active,
        );

        return `
          <article class="glass station-card">
            <div class="station-head">
              <div>
                <h3>${escapeHTML(station.label || "")}</h3>
                <div class="station-sub">${escapeHTML(serviceLabel)}</div>
              </div>
            </div>

            ${
              active
                ? `
                  <div class="station-ticket">
                    <div class="code">${escapeHTML(active.ticket_code)}</div>
                    <div class="meta">Now serving • Called ${escapeHTML(formatTime(active.called_at) || "--")}</div>
                  </div>
                `
                : `
                  <div class="station-empty">No patient being served</div>
                `
            }

            <div class="queue-mini">
              <span>Live updates</span>
              <strong>${escapeHTML(data.today || "")}</strong>
            </div>

            <div class="station-actions">
              <button class="btn btn-primary" data-action="call-next" data-station="${escapeHTML(station.station || "")}">Call Next</button>
              <button class="btn btn-secondary" data-action="recall" data-station="${escapeHTML(station.station || "")}">Recall</button>
              <button class="btn btn-secondary" data-action="complete" data-station="${escapeHTML(station.station || "")}">Complete</button>
              <button class="btn btn-ghost" data-action="skip" data-station="${escapeHTML(station.station || "")}">Skip</button>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function initStaff() {
    const loginView = qs("#loginView");
    const staffView = qs("#staffView");
    const wrap = qs("#staffCards");

    async function loadAndRender() {
      const data = await getJSON("/api/state", { headers: authHeaders() });
      renderStaffState(data);
    }

    async function showStaff() {
      loginView?.classList.add("hidden");
      staffView?.classList.remove("hidden");

      const role = getRole();
      if (qs("#roleBadge")) {
        qs("#roleBadge").textContent = role ? role.toUpperCase() : "STAFF";
      }

      await loadAndRender();
      connectEvents(renderStaffState);
    }

    const token = getToken();
    if (token) {
      getJSON(`/api/staff/session?token=${encodeURIComponent(token)}`)
        .then((s) => {
          try {
            localStorage.setItem("clinic_queue_role", s.role);
          } catch (_) {}
          showStaff();
        })
        .catch(() => clearSession());
    }

    qs("#loginBtn")?.addEventListener("click", async () => {
      hideAlert("#loginAlert");

      try {
        const pin = qs("#pinInput")?.value.trim() || "";
        const r = await getJSON("/api/staff/login", {
          method: "POST",
          body: JSON.stringify({ pin }),
        });

        try {
          localStorage.setItem("clinic_queue_token", r.token);
          localStorage.setItem("clinic_queue_role", r.role);
        } catch (_) {}

        if (qs("#pinInput")) qs("#pinInput").value = "";
        await showStaff();
      } catch (err) {
        showAlert("#loginAlert", "error", err.message);
      }
    });

    qs("#pinInput")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") qs("#loginBtn")?.click();
    });

    const actionHandler = async (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;

      const action = btn.dataset.action;
      const station = btn.dataset.station;
      if (!action || !station) return;

      hideAlert("#staffAlert");
      btn.disabled = true;

      try {
        const result = await getJSON(`/api/stations/${action}`, {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({ station }),
        });

        const code = result.ticket_code || "";
        showAlert("#staffAlert", "success", `${code} updated successfully.`);

        if ((action === "call-next" || action === "recall") && code) {
          announceTicket(code, action);
        }
      } catch (err) {
        showAlert("#staffAlert", "error", err.message);
      } finally {
        btn.disabled = false;
      }
    };

    if (wrap) {
      wrap.addEventListener("click", actionHandler);
    } else {
      document.addEventListener("click", actionHandler);
    }

    qs("#logoutBtn")?.addEventListener("click", () => {
      closeEvents();
      clearSession();
      staffView?.classList.add("hidden");
      loginView?.classList.remove("hidden");
      showAlert("#loginAlert", "info", "Logged out.");
    });

    qs("#downloadReportBtn")?.addEventListener("click", () => {
      window.location.href = `/api/admin/report.csv?token=${encodeURIComponent(getToken())}`;
    });

    qs("#resetDayBtn")?.addEventListener("click", async () => {
      if (getRole() !== "admin") {
        showAlert("#staffAlert", "error", "Admin access required.");
        return;
      }

      if (!window.confirm("Reset today’s queue?")) return;

      try {
        await getJSON("/api/admin/reset-day", {
          method: "POST",
          headers: authHeaders(),
        });
        showAlert("#staffAlert", "success", "Queue reset completed.");
      } catch (err) {
        showAlert("#staffAlert", "error", err.message);
      }
    });
  }

  function initDisplay() {
    function updateClock() {
      const now = new Date();

      setText(
        "#clockTime",
        now.toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit",
        }),
      );

      setText(
        "#clockDate",
        now.toLocaleDateString([], {
          year: "numeric",
          month: "long",
          day: "numeric",
        }),
      );
    }

    function renderState(data) {
      setText("#clinicName", data.clinic_name || "");

      const stationWrap = qs("#displayStations");
      if (stationWrap) {
        stationWrap.innerHTML = (data.stations || [])
          .map((station) => {
            const active = station.ticket;
            const serviceLabel =
              station.service_label ||
              serviceForStation(station.station || station.label, active);

            return `
              <article class="glass display-card ${escapeHTML(station.service || "")}">
                <div class="pill">${escapeHTML(station.label || "")}</div>
                <h3>${escapeHTML(station.label || "")}</h3>
                <div class="service-name">${escapeHTML(serviceLabel)}</div>
                ${
                  active
                    ? `
                      <div class="display-code">${escapeHTML(active.ticket_code)}</div>
                      <div class="display-status">Please proceed now</div>
                    `
                    : `
                      <div class="display-empty">Waiting for next patient</div>
                    `
                }
              </article>
            `;
          })
          .join("");
      }

      const summaryWrap = qs("#displaySummary");
      if (summaryWrap) {
        summaryWrap.innerHTML = (data.summary || [])
          .map(
            (item) => `
              <div class="summary-card">
                <div class="summary-head">
                  <h3>${escapeHTML(item.label)}</h3>
                  <span class="pill">${item.waiting_count || 0} waiting</span>
                </div>
                <div class="summary-next">Next in line</div>
                <div class="summary-list">
                  ${
                    item.next_up?.length
                      ? item.next_up
                          .map(
                            (code) =>
                              `<span class="pill">${escapeHTML(code)}</span>`,
                          )
                          .join("")
                      : `<span class="pill">No waiting</span>`
                  }
                </div>
              </div>
            `,
          )
          .join("");
      }

      const recentWrap = qs("#recentCalls");
      if (recentWrap) {
        recentWrap.innerHTML = data.recent_calls?.length
          ? data.recent_calls
              .map(
                (ticket) => `
                  <div class="recent-call-item">
                    <div>
                      <strong>${escapeHTML(ticket.ticket_code)}</strong>
                      <div>${escapeHTML(ticket.station_label || "Waiting")}</div>
                    </div>
                    <div class="recent-call-meta">
                      <div>${escapeHTML((ticket.status || "").toUpperCase())}</div>
                      <div>${escapeHTML(formatTime(ticket.called_at || ticket.created_at))}</div>
                    </div>
                  </div>
                `,
              )
              .join("")
          : `<div class="recent-call-item"><div><strong>No recent calls yet</strong></div><div class="recent-call-meta">Queue is idle</div></div>`;
      }

      maybeSpeak(data.last_event);
    }

    qs("#voiceToggle")?.addEventListener("change", (e) => {
      state.voiceEnabled = !!e.target.checked;
      try {
        localStorage.setItem(
          "clinic_voice_enabled",
          String(state.voiceEnabled),
        );
      } catch (_) {}
      updateVoiceUI();
    });

    qs("#voiceToggleBtn")?.addEventListener("click", () => {
      state.voiceEnabled = !state.voiceEnabled;
      try {
        localStorage.setItem(
          "clinic_voice_enabled",
          String(state.voiceEnabled),
        );
      } catch (_) {}
      updateVoiceUI();

      if (state.voiceEnabled && "speechSynthesis" in window) {
        window.speechSynthesis.speak(
          new SpeechSynthesisUtterance("Voice announcement enabled."),
        );
      }
    });

    qs("#enableAudioBtn")?.addEventListener("click", () => {
      if (!("speechSynthesis" in window)) {
        showAlert(
          "#displayAlert",
          "error",
          "Voice is not supported in this browser.",
        );
        return;
      }

      state.voiceEnabled = true;
      try {
        localStorage.setItem("clinic_voice_enabled", "true");
      } catch (_) {}

      updateVoiceUI();

      const banner = qs("#audioUnlockBanner");
      if (banner) banner.remove();

      window.speechSynthesis.speak(
        new SpeechSynthesisUtterance("Voice announcement enabled."),
      );
      showAlert("#displayAlert", "success", "Voice is enabled.");
    });

    updateVoiceUI();
    updateClock();
    setInterval(updateClock, 1000);

    getJSON("/api/state")
      .then(renderState)
      .catch((err) => showAlert("#displayAlert", "error", err.message));

    connectEvents(renderState);
  }

  return { initKiosk, initStaff, initDisplay };
})();
