// ==========================================
// STAR MENU: Aura dashboard (does NOT replace site Home tab), Habits, Countdown
// + diary upgrades (stats, on-this-day, export, tags)
// ==========================================
(() => {
  "use strict";

  const HABITS_KEY = "soft_signal_habits_v1";
  const HABIT_LOG_KEY = "soft_signal_habit_log_v1";
  const COUNTDOWN_KEY = "soft_signal_countdowns_v1";
  const DIARY_KEY = "soft_signal_diary_entries_v1";
  const TODO_KEY = "soft_signal_todos_v1";
  const STYLE_KEY = "soft_signal_style_v1";
  const HOME_LAYOUT_KEY = "soft_signal_home_layout_v1";

  const LABELS = {
    aura: "(◕‿◕) aura",
    habits: "(•̀ᴗ•́)و habits",
    countdown: "(｀・ω・´) countdown",
    style: "✦ style",
  };

  const HABIT_SUGGESTIONS = [
    { name: "Drink water", emoji: "(￣▽￣)ノ" },
    { name: "Read", emoji: "(｀・ω・´)" },
    { name: "Move / sport", emoji: "(ง•̀•́)ง" },
    { name: "Skincare", emoji: "(◕‿◕)" },
    { name: "Meditate / breathe", emoji: "( ˘▾˘)" },
    { name: "Write in diary", emoji: "(✍️·_·)" },
    { name: "Sleep before 11pm", emoji: "(∪｡∪)zzz" },
    { name: "No social 1 hour", emoji: "(¬_¬)" },
    { name: "3 things I'm grateful for", emoji: "q(≧▽≦q)" },
    { name: "Walk outside", emoji: "(〜￣▽￣)〜" },
  ];

  const COUNTDOWN_SUGGESTIONS = [
    { title: "Birthday", emoji: "(* ^ ω ^)" },
    { title: "Trip", emoji: "(≧∇≦)/" },
    { title: "Exam", emoji: "(；一_一)" },
    { title: "Anniversary", emoji: "(♥ω♥*)" },
    { title: "School / work start", emoji: "(•̀ᴗ•́)و" },
    { title: "Special event", emoji: "q(≧▽≦q)" },
    { title: "End of something", emoji: "(｡•́︿•̀｡)" },
    { title: "Concert / show", emoji: "(ﾉ◕ヮ◕)ﾉ*:･ﾟ" },
  ];

  function lsGet(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  }
  function lsSet(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }
  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function daysBetween(a, b) {
    const ms = 86400000;
    const da = new Date(a.getFullYear(), a.getMonth(), a.getDate());
    const db = new Date(b.getFullYear(), b.getMonth(), b.getDate());
    return Math.round((db - da) / ms);
  }
  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ---------- inject HTML structure ---------- */
  function injectUI() {
    if (document.getElementById("starMenu")) return;

    // Star menu (left, above read-me)
    const starWrap = el("div", "star-menu");
    starWrap.id = "starMenu";
    starWrap.innerHTML = `
      <button type="button" id="starFab" class="star-fab" aria-label="Extra menu" aria-expanded="false">
        <svg class="star-fab-svg" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 1.8l2.95 6.2 6.85.95-5 4.8 1.2 6.85L12 17.3 6 20.6l1.2-6.85-5-4.8 6.85-.95z"/>
        </svg>
      </button>
      <div id="starMenuPanel" class="star-menu-panel" hidden>
        <button type="button" class="star-item" data-star="aura">${LABELS.aura}</button>
        <button type="button" class="star-item" data-star="habits">${LABELS.habits}</button>
        <button type="button" class="star-item" data-star="countdown">${LABELS.countdown}</button>
        <button type="button" class="star-item" data-star="style">${LABELS.style}</button>
      </div>
    `;
    const brandTitle = document.getElementById("siteBrandTitle");
    const brandHost = brandTitle && brandTitle.parentElement;
    if (brandHost) brandHost.insertBefore(starWrap, brandTitle);
    else document.body.appendChild(starWrap);

    // Feature overlay panels inside viewport area conceptually, but fixed overlay for simplicity
    const overlay = el("div", "star-overlay hidden");
    overlay.id = "starOverlay";
    overlay.innerHTML = `
      <div class="star-panel-shell">
        <div class="window-header">
          <span class="win-title" id="starPanelTitle">★ EXTRA</span>
          <div class="star-panel-actions">
            <button type="button" id="starPanelBack" class="retro-btn small-btn" hidden aria-label="Back">←</button>
            <button type="button" id="starPanelClose" class="retro-btn small-btn pink-accent" aria-label="Close">✕</button>
          </div>
        </div>
        <div class="star-panel-body" id="starPanelBody"></div>
      </div>
    `;
    document.body.appendChild(overlay);

    if (!document.getElementById("footerGifBar")) {
      const bar = el("div", "footer-gif-bar");
      bar.id = "footerGifBar";
      bar.hidden = true;
      bar.innerHTML = `<img id="footerGifImg" alt="" />`;
      document.body.appendChild(bar);
    }
  }

  function applyFooterGif() {
    const st = lsGet(STYLE_KEY, {}) || {};
    const bar = document.getElementById("footerGifBar");
    const img = document.getElementById("footerGifImg");
    if (!bar || !img) return;
    const url = String(st.footerGifUrl || "").trim();
    const show = st.showFooterGif !== false && !!url;
    if (!show) {
      bar.hidden = true;
      img.removeAttribute("src");
      document.body.classList.remove("has-footer-gif");
      return;
    }
    img.onload = () => {
      bar.hidden = false;
      document.body.classList.add("has-footer-gif");
    };
    img.onerror = () => {
      bar.hidden = true;
      document.body.classList.remove("has-footer-gif");
    };
    if (img.getAttribute("src") !== url) img.src = url;
    else {
      bar.hidden = false;
      document.body.classList.add("has-footer-gif");
    }
  }

  function injectFooterGifSettings() {
    const pet = document.getElementById("prefShowPetGif");
    if (!pet || document.getElementById("prefShowFooterGif")) return;
    const row = pet.closest("label") || pet.parentElement;
    if (!row || !row.parentNode) return;
    const wrap = document.createElement("div");
    wrap.style.cssText = "display:flex;flex-direction:column;gap:6px;margin-top:6px";
    wrap.innerHTML = `
      <label class="helper-text" style="margin:0;display:flex;align-items:center;gap:8px">
        <input type="checkbox" id="prefShowFooterGif" checked style="width:18px;height:18px;accent-color:var(--pink)" />
        show footer GIF (stays fixed while scrolling)
      </label>
      <label class="helper-text" style="margin:0">Banner GIF URL (wide / horizontal):
        <input type="url" id="prefFooterGifUrl" class="retro-select" placeholder="https://.../banner.gif" style="width:100%;margin-top:4px" />
      </label>
      <p class="helper-text" style="margin:0">optional: stays fixed at the bottom across the site.</p>
    `;
    row.parentNode.insertBefore(wrap, row.nextSibling);

    document.getElementById("openPrefBtn")?.addEventListener("click", () => {
      setTimeout(() => {
        const st = lsGet(STYLE_KEY, {}) || {};
        const cb = document.getElementById("prefShowFooterGif");
        const url = document.getElementById("prefFooterGifUrl");
        if (cb) cb.checked = st.showFooterGif !== false;
        if (url) url.value = st.footerGifUrl || "";
      }, 0);
    });

    const saveBtn = document.getElementById("saveStylePrefBtn");
    if (saveBtn && !saveBtn.dataset.footerBound) {
      saveBtn.dataset.footerBound = "1";
      saveBtn.addEventListener("click", () => {
        setTimeout(() => {
          const prev = lsGet(STYLE_KEY, {}) || {};
          const showEl = document.getElementById("prefShowFooterGif");
          const urlEl = document.getElementById("prefFooterGifUrl");
          lsSet(STYLE_KEY, {
            ...prev,
            showFooterGif: showEl ? !!showEl.checked : true,
            footerGifUrl: (urlEl?.value || "").trim(),
          });
          applyFooterGif();
        }, 50);
      });
    }
  }

  /* ---------- HABITS ---------- */
  function getHabits() {
    let h = lsGet(HABITS_KEY, []);
    if (!Array.isArray(h)) h = [];
    return h;
  }
  function getHabitLog() {
    let log = lsGet(HABIT_LOG_KEY, {});
    if (!log || typeof log !== "object") log = {};
    return log;
  }
  function isDoneToday(habitId) {
    const log = getHabitLog();
    const day = log[todayKey()] || {};
    return !!day[habitId];
  }
  function toggleHabitToday(habitId) {
    const log = getHabitLog();
    const day = todayKey();
    if (!log[day]) log[day] = {};
    log[day][habitId] = !log[day][habitId];
    lsSet(HABIT_LOG_KEY, log);
  }
  function streakFor(habitId) {
    const log = getHabitLog();
    let streak = 0;
    const d = new Date();
    // if not done today, start from yesterday
    const today = todayKey();
    if (!(log[today] && log[today][habitId])) {
      d.setDate(d.getDate() - 1);
    }
    for (let i = 0; i < 365; i++) {
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      if (log[key] && log[key][habitId]) {
        streak++;
        d.setDate(d.getDate() - 1);
      } else break;
    }
    return streak;
  }

  function renderHabitsPanel(body) {
    body.innerHTML = "";
    const habits = getHabits();

    const head = el("div", "add-bar");
    head.innerHTML = `<div><h3 class="box-title" style="margin:0">${LABELS.habits}</h3>
      <span class="helper-text" style="margin:0">check in daily and track your streak</span></div>`;
    const plus = el("button", "plus-btn");
    plus.type = "button";
    plus.id = "habitPlusBtn";
    plus.setAttribute("aria-label", "Add habit");
    plus.textContent = "+";
    head.appendChild(plus);
    body.appendChild(head);

    const addPanel = el("div", "add-panel");
    addPanel.hidden = true;
    addPanel.id = "habitAddPanel";
    addPanel.innerHTML = `
      <div class="add-panel-title">+ NEW HABIT</div>
      <input type="text" id="habitNameInput" class="retro-select" maxlength="40" placeholder="Habit name..." />
      <p class="helper-text" style="margin:0">or pick a suggestion:</p>
      <div class="star-chips" id="habitSuggestions"></div>
      <button type="button" id="habitAddBtn" class="retro-btn green-accent">+ ADD</button>
      <p id="habitMsg" class="form-msg" role="status"></p>
    `;
    body.appendChild(addPanel);

    const list = el("div", "habit-list");
    list.id = "habitList";
    body.appendChild(list);

    const sugBox = addPanel.querySelector("#habitSuggestions");
    HABIT_SUGGESTIONS.forEach((s) => {
      const chip = el("button", "star-chip");
      chip.type = "button";
      chip.textContent = `${s.emoji} ${s.name}`;
      chip.addEventListener("click", () => {
        const input = addPanel.querySelector("#habitNameInput");
        if (input) input.value = s.name;
        input?.focus();
      });
      sugBox.appendChild(chip);
    });

    function paintList() {
      list.innerHTML = "";
      const current = getHabits();
      if (!current.length) {
        list.appendChild(el("p", "helper-text", "no habits yet: tap + and pick one, or write your own."));
        return;
      }
      current.forEach((h, idx) => {
        const done = isDoneToday(h.id);
        const st = streakFor(h.id);
        const row = el("div", `habit-item${done ? " done" : ""}`);
        const check = el("button", `habit-check${done ? " on" : ""}`);
        check.type = "button";
        check.setAttribute("aria-label", done ? "Done" : "Mark done");
        check.textContent = done ? "✓" : "";
        check.addEventListener("click", () => {
          toggleHabitToday(h.id);
          paintList();
          // refresh home if open
        });
        const main = el("div", "habit-main");
        const title = el("div", "habit-title");
        title.textContent = `${h.emoji ? h.emoji + " " : ""}${h.name}`;
        const meta = el("div", "habit-meta");
        meta.textContent = st > 0 ? `(•̀ᴗ•́)و ${st} day${st === 1 ? "" : "s"} streak` : "start your streak today";
        main.append(title, meta);
        const del = el("button", "delete-note-btn");
        del.type = "button";
        del.textContent = "✕";
        del.addEventListener("click", () => {
          const all = getHabits().filter((_, i) => i !== idx);
          lsSet(HABITS_KEY, all);
          paintList();
        });
        row.append(check, main, del);
        list.appendChild(row);
      });
    }

    plus.addEventListener("click", () => {
      const open = addPanel.hidden;
      addPanel.hidden = !open;
      plus.classList.toggle("open", open);
      if (open) addPanel.querySelector("#habitNameInput")?.focus();
    });

    addPanel.querySelector("#habitAddBtn")?.addEventListener("click", () => {
      const name = (addPanel.querySelector("#habitNameInput")?.value || "").trim();
      const msg = addPanel.querySelector("#habitMsg");
      if (!name) {
        if (msg) msg.textContent = "type a name or pick a suggestion.";
        return;
      }
      const match = HABIT_SUGGESTIONS.find((s) => s.name.toLowerCase() === name.toLowerCase());
      const all = getHabits();
      all.push({
        id: `hb_${Date.now().toString(36)}`,
        name,
        emoji: match ? match.emoji : "✓",
      });
      lsSet(HABITS_KEY, all);
      const input = addPanel.querySelector("#habitNameInput");
      if (input) input.value = "";
      if (msg) msg.textContent = "habit added ✓";
      paintList();
    });

    paintList();
  }

  /* ---------- COUNTDOWNS ---------- */
  function getCountdowns() {
    let c = lsGet(COUNTDOWN_KEY, []);
    if (!Array.isArray(c)) c = [];
    return c;
  }

  function renderCountdownPanel(body) {
    body.innerHTML = "";
    let editingId = null;

    const head = el("div", "add-bar");
    head.innerHTML = `<div><h3 class="box-title" style="margin:0">${LABELS.countdown}</h3>
      <span class="helper-text" style="margin:0">days left until important dates</span></div>`;
    const plus = el("button", "plus-btn");
    plus.type = "button";
    plus.textContent = "+";
    head.appendChild(plus);
    body.appendChild(head);

    const addPanel = el("div", "add-panel");
    addPanel.hidden = true;
    addPanel.innerHTML = `
      <div class="add-panel-title" id="cdFormTitle">+ NEW COUNTDOWN</div>
      <input type="text" id="cdTitleInput" class="retro-select" maxlength="48" placeholder="Name (e.g. Trip to Tokyo)..." />
      <label class="helper-text" style="margin:0">date
        <input type="date" id="cdDateInput" class="retro-select" style="width:100%;margin-top:4px" />
      </label>
      <label class="helper-text" style="margin:0">symbol / kaomoji (optional)
        <input type="text" id="cdEmojiInput" class="retro-select" maxlength="8" placeholder="e.g. (* ^ ω ^)" style="width:100%;margin-top:4px" />
      </label>
      <label class="helper-text" style="margin:0">or photo / GIF (URL, optional)
        <input type="url" id="cdPhotoUrlInput" class="retro-select" placeholder="https://.../foto.jpg" style="width:100%;margin-top:4px" />
      </label>
      <input type="file" id="cdPhotoFileInput" accept="image/*" class="retro-select" />
      <p class="helper-text" style="margin:0">quick suggestions:</p>
      <div class="star-chips" id="cdSuggestions"></div>
      <div class="diary-actions">
        <button type="button" id="cdAddBtn" class="retro-btn green-accent">+ ADD</button>
        <button type="button" id="cdCancelEditBtn" class="retro-btn" hidden>cancel</button>
      </div>
      <p id="cdMsg" class="form-msg" role="status"></p>
    `;
    body.appendChild(addPanel);

    const list = el("div", "cd-list");
    body.appendChild(list);

    const sugBox = addPanel.querySelector("#cdSuggestions");
    COUNTDOWN_SUGGESTIONS.forEach((s) => {
      const chip = el("button", "star-chip");
      chip.type = "button";
      chip.textContent = `${s.emoji} ${s.title}`;
      chip.addEventListener("click", () => {
        const t = addPanel.querySelector("#cdTitleInput");
        const e = addPanel.querySelector("#cdEmojiInput");
        if (t) t.value = s.title;
        if (e) e.value = s.emoji;
        t?.focus();
      });
      sugBox.appendChild(chip);
    });

    function resetForm() {
      editingId = null;
      const titleEl = addPanel.querySelector("#cdFormTitle");
      if (titleEl) titleEl.textContent = "+ NEW COUNTDOWN";
      const addBtn = addPanel.querySelector("#cdAddBtn");
      if (addBtn) addBtn.textContent = "+ ADD";
      const cancel = addPanel.querySelector("#cdCancelEditBtn");
      if (cancel) cancel.hidden = true;
      ["#cdTitleInput", "#cdDateInput", "#cdEmojiInput", "#cdPhotoUrlInput"].forEach((sel) => {
        const n = addPanel.querySelector(sel);
        if (n) n.value = "";
      });
      const file = addPanel.querySelector("#cdPhotoFileInput");
      if (file) file.value = "";
    }

    function openForm(item) {
      addPanel.hidden = false;
      plus.classList.add("open");
      if (!item) {
        resetForm();
        addPanel.querySelector("#cdTitleInput")?.focus();
        return;
      }
      editingId = item.id;
      const titleEl = addPanel.querySelector("#cdFormTitle");
      if (titleEl) titleEl.textContent = "✎ EDIT COUNTDOWN";
      const addBtn = addPanel.querySelector("#cdAddBtn");
      if (addBtn) addBtn.textContent = "SAVE CHANGES";
      const cancel = addPanel.querySelector("#cdCancelEditBtn");
      if (cancel) cancel.hidden = false;
      const t = addPanel.querySelector("#cdTitleInput");
      const d = addPanel.querySelector("#cdDateInput");
      const e = addPanel.querySelector("#cdEmojiInput");
      const p = addPanel.querySelector("#cdPhotoUrlInput");
      if (t) t.value = item.title || "";
      if (d) d.value = item.date || "";
      if (e) e.value = item.emoji || "";
      if (p) p.value = item.photo && !String(item.photo).startsWith("data:") ? item.photo : "";
      t?.focus();
    }

    function readFileAsDataUrl(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    }

    function paintList() {
      list.innerHTML = "";
      const items = getCountdowns()
        .slice()
        .sort((a, b) => String(a.date).localeCompare(String(b.date)));
      if (!items.length) {
        list.appendChild(el("p", "helper-text", "no countdowns yet: tap + and add an important date."));
        return;
      }
      const now = new Date();
      items.forEach((item) => {
        const target = new Date(item.date + "T12:00:00");
        const days = daysBetween(now, target);
        const card = el("div", "cd-card");
        let label;
        if (days > 1) label = `${days} days`;
        else if (days === 1) label = "tomorrow!";
        else if (days === 0) label = "today! q(≧▽≦q)";
        else label = `${Math.abs(days)} days ago`;

        if (item.photo) {
          const img = el("img", "cd-photo");
          img.src = item.photo;
          img.alt = "";
          card.appendChild(img);
        } else if (item.emoji) {
          const em = el("div", "cd-emoji");
          em.textContent = item.emoji;
          card.appendChild(em);
        }

        const daysEl = el("div", `cd-days ${days < 0 ? "past" : days === 0 ? "today" : ""}`);
        daysEl.textContent = label;
        const main = el("div", "cd-main");
        const title = el("div", "cd-title");
        title.textContent = item.title || "";
        const dateEl = el("div", "cd-date");
        dateEl.textContent = target.toLocaleDateString("it-IT", {
          weekday: "short",
          day: "numeric",
          month: "long",
          year: "numeric",
        });
        main.append(title, dateEl);
        card.append(daysEl, main);

        const acts = el("div", "cd-acts");
        const editBtn = el("button", "dy-link");
        editBtn.type = "button";
        editBtn.textContent = "edit";
        editBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          openForm(item);
        });
        const del = el("button", "delete-note-btn");
        del.type = "button";
        del.textContent = "✕";
        del.addEventListener("click", (ev) => {
          ev.stopPropagation();
          lsSet(
            COUNTDOWN_KEY,
            getCountdowns().filter((x) => x.id !== item.id),
          );
          if (editingId === item.id) resetForm();
          paintList();
        });
        acts.append(editBtn, del);
        card.appendChild(acts);
        list.appendChild(card);
      });
    }

    plus.addEventListener("click", () => {
      if (!addPanel.hidden && !editingId) {
        addPanel.hidden = true;
        plus.classList.remove("open");
        return;
      }
      openForm(null);
    });

    addPanel.querySelector("#cdCancelEditBtn")?.addEventListener("click", () => {
      resetForm();
      addPanel.hidden = true;
      plus.classList.remove("open");
    });

    addPanel.querySelector("#cdAddBtn")?.addEventListener("click", async () => {
      const title = (addPanel.querySelector("#cdTitleInput")?.value || "").trim();
      const date = addPanel.querySelector("#cdDateInput")?.value || "";
      let emoji = (addPanel.querySelector("#cdEmojiInput")?.value || "").trim();
      let photo = (addPanel.querySelector("#cdPhotoUrlInput")?.value || "").trim();
      const file = addPanel.querySelector("#cdPhotoFileInput")?.files?.[0];
      const msg = addPanel.querySelector("#cdMsg");
      if (!title) {
        if (msg) msg.textContent = "inserisci un nome.";
        return;
      }
      if (!date) {
        if (msg) msg.textContent = "pick a date.";
        return;
      }
      if (file) {
        try {
          photo = await readFileAsDataUrl(file);
        } catch {
          if (msg) msg.textContent = "non riesco a leggere la foto.";
          return;
        }
      }
      if (!emoji && !photo) {
        const match = COUNTDOWN_SUGGESTIONS.find((s) => s.title.toLowerCase() === title.toLowerCase());
        emoji = match ? match.emoji : "⏱";
      }

      const all = getCountdowns();
      if (editingId) {
        const idx = all.findIndex((x) => x.id === editingId);
        if (idx >= 0) {
          const prev = all[idx];
          all[idx] = {
            ...prev,
            title,
            date,
            emoji: emoji || prev.emoji || "",
            photo: photo || prev.photo || "",
          };
          if (!photo && !file) all[idx].photo = prev.photo || "";
        }
        if (msg) msg.textContent = "countdown aggiornato ✓";
      } else {
        all.push({
          id: `cd_${Date.now().toString(36)}`,
          title,
          date,
          emoji,
          photo: photo || "",
        });
        if (msg) msg.textContent = "countdown aggiunto ✓";
      }
      lsSet(COUNTDOWN_KEY, all);
      resetForm();
      addPanel.hidden = true;
      plus.classList.remove("open");
      paintList();
    });

    paintList();
  }

  /* ---------- HOME DASHBOARD ---------- */

  function getHomeLayout() {
    const def = {
      order: ["player", "mood", "habits", "countdown", "todo", "diary", "quick"],
      hidden: [],
      edit: false,
    };
    const saved = lsGet(HOME_LAYOUT_KEY, null);
    if (!saved || typeof saved !== "object") return def;
    const order = Array.isArray(saved.order) ? saved.order.filter((x) => def.order.includes(x)) : def.order.slice();
    def.order.forEach((id) => {
      if (!order.includes(id)) order.push(id);
    });
    return {
      order,
      hidden: Array.isArray(saved.hidden) ? saved.hidden.filter((x) => def.order.includes(x)) : [],
      edit: false,
    };
  }
  function saveHomeLayout(layout) {
    lsSet(HOME_LAYOUT_KEY, {
      order: layout.order || [],
      hidden: layout.hidden || [],
    });
  }
  function heroColorCss() {
    const st = lsGet(STYLE_KEY, {}) || {};
    const pick = st.homeHeroColor === "secondary" ? "secondary" : "primary";
    const primary = st.primaryColor || getComputedStyle(document.documentElement).getPropertyValue("--pink").trim() || "#a98bec";
    const secondary = st.secondaryColor || getComputedStyle(document.documentElement).getPropertyValue("--green").trim() || "#22b3a0";
    return pick === "secondary" ? secondary : primary;
  }

  function renderHomePanel(body) {
    body.innerHTML = "";
    try {
      const wrap = el("div", "home-dash home-dash-modern home-dash-apple");
      const layout = getHomeLayout();
      let editMode = !!layout.edit;

      const style = lsGet(STYLE_KEY, {}) || {};
      const name = (style.ownerName || "").trim();
      const hour = new Date().getHours();
      let greet = "hi";
      if (hour < 12) greet = "good morning";
      else if (hour < 18) greet = "good afternoon";
      else greet = "good evening";

      const heroBg = heroColorCss();
      const hero = el("div", "home-hero home-hero-modern home-hero-apple");
      hero.style.background = heroBg;
      const now = new Date();
      hero.innerHTML = `
        <div class="home-hero-top">
          <div>
            <div class="home-greet">${greet}${name ? `, ${esc(name)}` : ""}</div>
            <div class="home-date">${now.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" })}</div>
          </div>
          <button type="button" class="home-edit-btn" id="homeEditToggle">${editMode ? "done" : "edit"}</button>
        </div>
        <div class="home-time" id="homeLiveClock"></div>
      `;
      wrap.appendChild(hero);

      const clockEl = hero.querySelector("#homeLiveClock");
      const tickClock = () => {
        if (!clockEl) return;
        const n = new Date();
        clockEl.textContent = n.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
      };
      tickClock();
      const clockTimer = setInterval(() => {
        if (!document.getElementById("homeLiveClock")) {
          clearInterval(clockTimer);
          return;
        }
        tickClock();
      }, 1000);

      // color picker for hero (always available under hero)
      const colorBar = el("div", "home-color-bar");
      const primary = style.primaryColor || "#a98bec";
      const secondary = style.secondaryColor || "#22b3a0";
      const currentPick = style.homeHeroColor === "secondary" ? "secondary" : "primary";
      colorBar.innerHTML = `
        <span class="home-color-label">header color</span>
        <button type="button" class="home-color-swatch${currentPick === "primary" ? " on" : ""}" data-hero="primary" style="background:${esc(primary)}" aria-label="Color 1"></button>
        <button type="button" class="home-color-swatch${currentPick === "secondary" ? " on" : ""}" data-hero="secondary" style="background:${esc(secondary)}" aria-label="Color 2"></button>
      `;
      colorBar.querySelectorAll("[data-hero]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const prev = lsGet(STYLE_KEY, {}) || {};
          lsSet(STYLE_KEY, { ...prev, homeHeroColor: btn.getAttribute("data-hero") });
          openPanel("aura", { replace: true });
        });
      });
      wrap.appendChild(colorBar);

      // ===== APPLE-STYLE MINI PLAYER =====
      const audio = document.getElementById("audioPlayer");
      const coverSrc = document.getElementById("mp3Cover")?.src || "assets/foto/cover1.gif";
      const songTitle = document.getElementById("mp3Title")?.textContent || "select a track";
      const songArtist = document.getElementById("mp3Artist")?.textContent || "";
      const isPlaying = !!(audio && !audio.paused && !audio.ended && audio.src);

      function buildPlayer() {
        const player = el("div", "home-player home-player-apple");
        player.dataset.widget = "player";
        player.innerHTML = `
          <div class="home-player-art${isPlaying ? " is-playing" : ""}">
            <img id="homeCover" src="${esc(coverSrc)}" alt="cover" onerror="this.style.opacity=.3" />
          </div>
          <div class="home-player-meta">
            <div class="home-player-title" id="homeSongTitle">${esc(songTitle)}</div>
            <div class="home-player-artist" id="homeSongArtist">${esc(songArtist || "soft.signal")}</div>
            <div class="home-player-progress">
              <input type="range" id="homeSeek" min="0" max="100" value="0" step="0.1" class="home-seek" />
              <div class="home-player-times"><span id="homeCur">0:00</span><span id="homeDur">0:00</span></div>
            </div>
            <div class="home-player-controls">
              <button type="button" class="home-ctrl" id="homePrev" aria-label="Previous">⏮</button>
              <button type="button" class="home-ctrl home-ctrl-main" id="homePlay" aria-label="Play/Pause">${isPlaying ? "⏸" : "▶"}</button>
              <button type="button" class="home-ctrl" id="homeNext" aria-label="Next">⏭</button>
            </div>
          </div>
        `;

        function fmt(sec) {
          if (!Number.isFinite(sec) || sec < 0) return "0:00";
          const m = Math.floor(sec / 60);
          const s = Math.floor(sec % 60);
          return `${m}:${String(s).padStart(2, "0")}`;
        }
        function syncPlayerUI() {
          const cover = document.getElementById("homeCover");
          const title = document.getElementById("homeSongTitle");
          const artist = document.getElementById("homeSongArtist");
          const playBtn = document.getElementById("homePlay");
          const disc = player.querySelector(".home-player-art");
          const srcCover = document.getElementById("mp3Cover")?.src;
          if (cover && srcCover) cover.src = srcCover;
          if (title) title.textContent = document.getElementById("mp3Title")?.textContent || "select a track";
          if (artist) artist.textContent = document.getElementById("mp3Artist")?.textContent || "soft.signal";
          const playing = !!(audio && !audio.paused && !audio.ended && audio.src);
          if (playBtn) playBtn.textContent = playing ? "⏸" : "▶";
          if (disc) disc.classList.toggle("is-playing", !!playing);
        }
        function syncSeek() {
          const seek = document.getElementById("homeSeek");
          const cur = document.getElementById("homeCur");
          const dur = document.getElementById("homeDur");
          if (!audio) return;
          if (dur) dur.textContent = fmt(audio.duration);
          if (cur) cur.textContent = fmt(audio.currentTime);
          if (seek && Number.isFinite(audio.duration) && audio.duration > 0) {
            seek.max = String(audio.duration);
            if (document.activeElement !== seek) seek.value = String(audio.currentTime || 0);
          }
        }

        player.querySelector("#homePlay")?.addEventListener("click", async () => {
          if (!audio) return;
          if (audio.paused) {
            try { await audio.play(); } catch {}
          } else audio.pause();
          syncPlayerUI();
        });
        player.querySelector("#homePrev")?.addEventListener("click", () => {
          document.getElementById("prevTrackBtn")?.click();
          setTimeout(syncPlayerUI, 80);
        });
        player.querySelector("#homeNext")?.addEventListener("click", () => {
          document.getElementById("nextTrackBtn")?.click();
          setTimeout(syncPlayerUI, 80);
        });
        const seek = player.querySelector("#homeSeek");
        seek?.addEventListener("input", () => {
          if (!audio || !Number.isFinite(audio.duration)) return;
          audio.currentTime = parseFloat(seek.value) || 0;
        });
        if (audio) {
          const onTime = () => syncSeek();
          const onMeta = () => syncSeek();
          const onPlay = () => syncPlayerUI();
          const onPause = () => syncPlayerUI();
          audio.addEventListener("timeupdate", onTime);
          audio.addEventListener("loadedmetadata", onMeta);
          audio.addEventListener("play", onPlay);
          audio.addEventListener("pause", onPause);
          const obs = new MutationObserver(() => {
            if (!document.getElementById("homeCover")) {
              audio.removeEventListener("timeupdate", onTime);
              audio.removeEventListener("loadedmetadata", onMeta);
              audio.removeEventListener("play", onPlay);
              audio.removeEventListener("pause", onPause);
              obs.disconnect();
            }
          });
          obs.observe(body, { childList: true });
        }
        syncSeek();
        syncPlayerUI();
        return player;
      }

      function buildMood() {
        const moods = [
          { v: "φ(*￣0￣) chill bro", short: "chill", emoji: "😎" },
          { v: "^_^ happy", short: "happy", emoji: "☺" },
          { v: "(´。＿。｀) overthinker", short: "over", emoji: "💭" },
          { v: "(╬▔皿▔)╯ POWER", short: "power", emoji: "⚡" },
          { v: "(￣_￣|||) tired", short: "tired", emoji: "😴" },
        ];
        const entries = lsGet(DIARY_KEY, []);
        let todayMood = "";
        if (Array.isArray(entries)) {
          const d = new Date();
          const dd = String(d.getDate()).padStart(2, "0");
          const mm = String(d.getMonth() + 1).padStart(2, "0");
          const todayEntries = entries.filter((e) => String(e.dateLabel || "").startsWith(`${dd}/${mm}`));
          if (todayEntries.length) todayMood = todayEntries[0].mood || "";
        }
        const moodCard = el("div", "home-tile home-tile-mood");
        moodCard.dataset.widget = "mood";
        moodCard.innerHTML = `<div class="home-tile-label">mood</div><div class="home-mood-grid"></div>`;
        const moodGrid = moodCard.querySelector(".home-mood-grid");
        moods.forEach((m) => {
          const b = el("button", `home-mood-pill${todayMood === m.v ? " on" : ""}`);
          b.type = "button";
          b.innerHTML = `<span>${m.emoji}</span><small>${m.short}</small>`;
          b.title = m.v;
          b.addEventListener("click", () => {
            moodGrid.querySelectorAll(".home-mood-pill").forEach((x) => x.classList.remove("on"));
            b.classList.add("on");
            closePanel();
            document.querySelector('.tab-nav .tab-btn[data-tab="diary"]')?.click();
            const sel = document.getElementById("diaryMood");
            if (sel) sel.value = m.v;
            document.getElementById("diaryInput")?.focus();
          });
          moodGrid.appendChild(b);
        });
        return moodCard;
      }

      function buildHabits() {
        const habits = getHabits();
        const doneCount = habits.filter((h) => isDoneToday(h.id)).length;
        const habitCard = el("div", "home-tile home-tile-habits");
        habitCard.dataset.widget = "habits";
        const pct = habits.length ? Math.round((doneCount / habits.length) * 100) : 0;
        habitCard.innerHTML = `
          <div class="home-tile-top">
            <div class="home-tile-label">${LABELS.habits}</div>
            <button type="button" class="home-tile-go" data-go="habits">open</button>
          </div>
          <div class="home-habit-ring-wrap">
            <svg class="home-ring" viewBox="0 0 36 36" aria-hidden="true">
              <path class="home-ring-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
              <path class="home-ring-fg" stroke-dasharray="${pct}, 100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
              <text x="18" y="20.5" class="home-ring-text">${doneCount}/${habits.length}</text>
            </svg>
            <div class="home-habit-chips" id="homeHabitChips"></div>
          </div>
        `;
        const chips = habitCard.querySelector("#homeHabitChips");
        if (!habits.length) {
          chips.appendChild(el("p", "helper-text", "tap + in habits to start"));
        } else {
          habits.slice(0, 5).forEach((h) => {
            const done = isDoneToday(h.id);
            const chip = el("button", `home-hchip${done ? " on" : ""}`);
            chip.type = "button";
            chip.textContent = `${h.emoji || "✓"} ${h.name}`;
            chip.addEventListener("click", () => {
              toggleHabitToday(h.id);
              openPanel("aura", { replace: true });
            });
            chips.appendChild(chip);
          });
        }
        habitCard.querySelector("[data-go=habits]")?.addEventListener("click", () => openPanel("habits"));
        return habitCard;
      }

      function buildCountdown() {
        const items = getCountdowns()
          .slice()
          .sort((a, b) => String(a.date).localeCompare(String(b.date)));
        const now = new Date();
        const upcoming = items.find((it) => daysBetween(now, new Date(it.date + "T12:00:00")) >= 0) || items[0];
        const cdCard = el("div", "home-tile home-tile-cd");
        cdCard.dataset.widget = "countdown";
        if (!upcoming) {
          cdCard.innerHTML = `
            <div class="home-tile-top">
              <div class="home-tile-label">${LABELS.countdown}</div>
              <button type="button" class="home-tile-go" data-go="countdown">open</button>
            </div>
            <p class="helper-text" style="margin:0">no countdown · <button type="button" class="home-tile-go" id="homeAddCd">add</button></p>
          `;
          cdCard.querySelector("#homeAddCd")?.addEventListener("click", () => openPanel("countdown"));
        } else {
          const target = new Date(upcoming.date + "T12:00:00");
          const days = daysBetween(now, target);
          let label;
          if (days > 1) label = `${days} days`;
          else if (days === 1) label = "tomorrow";
          else if (days === 0) label = "today";
          else label = `${Math.abs(days)} ago`;
          const media = upcoming.photo
            ? `<img class="home-cd-photo" src="${esc(upcoming.photo)}" alt="" />`
            : `<div class="home-cd-emoji">${esc(upcoming.emoji || "⏱")}</div>`;
          cdCard.innerHTML = `
            <div class="home-tile-top">
              <div class="home-tile-label">${LABELS.countdown}</div>
              <button type="button" class="home-tile-go" data-go="countdown">all</button>
            </div>
            <div class="home-cd-focus">
              ${media}
              <div class="home-cd-num">${label}</div>
              <div class="home-cd-name">${esc(upcoming.title || "")}</div>
              <div class="home-cd-label">${esc(upcoming.date || "")}</div>
            </div>
          `;
        }
        cdCard.querySelector("[data-go=countdown]")?.addEventListener("click", () => openPanel("countdown"));
        return cdCard;
      }

      function buildTodo() {
        const todos = lsGet(TODO_KEY, []);
        const openTodos = Array.isArray(todos) ? todos.filter((t) => !t.done) : [];
        const todoCard = el("div", "home-tile home-tile-todo");
        todoCard.dataset.widget = "todo";
        todoCard.innerHTML = `
          <div class="home-tile-top">
            <div class="home-tile-label">todo · ${openTodos.length}</div>
            <button type="button" class="home-tile-go" id="homeGoBox">box</button>
          </div>
          <div class="home-todo-list" id="homeTodoList"></div>
        `;
        const todoList = todoCard.querySelector("#homeTodoList");
        if (!openTodos.length) {
          todoList.appendChild(el("p", "helper-text", "tutto fatto ✓"));
        } else {
          openTodos.slice(0, 4).forEach((t) => {
            const row = el("label", "home-todo-row");
            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.checked = false;
            cb.addEventListener("change", () => {
              if (!Array.isArray(todos)) return;
              const idx = todos.findIndex((x) => x.id === t.id);
              if (idx >= 0) {
                todos[idx].done = true;
                lsSet(TODO_KEY, todos);
                openPanel("aura", { replace: true });
              }
            });
            const span = document.createElement("span");
            span.textContent = t.title || "todo";
            row.append(cb, span);
            todoList.appendChild(row);
          });
        }
        todoCard.querySelector("#homeGoBox")?.addEventListener("click", () => {
          closePanel();
          document.querySelector('.tab-nav .tab-btn[data-tab="box"]')?.click();
        });
        return todoCard;
      }

      function buildDiary() {
        const entries = lsGet(DIARY_KEY, []);
        const latest = Array.isArray(entries) && entries.length ? entries[0] : null;
        const diaryCard = el("div", "home-tile home-tile-diary");
        diaryCard.dataset.widget = "diary";
        let inner = `
          <div class="home-tile-top">
            <div class="home-tile-label">diary</div>
            <button type="button" class="home-tile-go" id="homeGoDiary">open</button>
          </div>`;
        if (!latest) {
          inner += `<p class="helper-text" style="margin:0">no notes yet</p>`;
        } else {
          inner += `
            <div class="home-diary-card">
              <div class="home-diary-meta">${esc(latest.dateLabel || "")}${latest.mood ? " · " + esc(latest.mood) : ""}</div>
              ${latest.title ? `<div class="home-diary-title">${esc(latest.title)}</div>` : ""}
              <div class="home-diary-text">${esc(String(latest.text || "").slice(0, 140))}${String(latest.text || "").length > 140 ? "…" : ""}</div>
            </div>`;
        }
        diaryCard.innerHTML = inner;
        diaryCard.querySelector("#homeGoDiary")?.addEventListener("click", () => {
          closePanel();
          document.querySelector('.tab-nav .tab-btn[data-tab="diary"]')?.click();
        });
        return diaryCard;
      }

      function buildQuick() {
        const quick = el("div", "home-tile home-tile-quick");
        quick.dataset.widget = "quick";
        quick.innerHTML = `<div class="home-tile-label">shortcuts</div><div class="home-quick-row"></div>`;
        const qrow = quick.querySelector(".home-quick-row");
        const actions = [
          { t: "MP3", tab: "playlist", icon: "♫" },
          { t: "Photos", tab: "memories", icon: "▣" },
          { t: "Games", tab: "arcade", icon: "XD" },
          { t: "Diary", tab: "diary", icon: "✎" },
          { t: "Box", tab: "box", icon: "✉" },
        ];
        actions.forEach((a) => {
          const b = el("button", "home-quick-btn");
          b.type = "button";
          b.innerHTML = `<span>${a.icon}</span><small>${a.t}</small>`;
          b.addEventListener("click", () => {
            closePanel();
            document.querySelector(`.tab-nav .tab-btn[data-tab="${a.tab}"]`)?.click();
          });
          qrow.appendChild(b);
        });
        return quick;
      }

      const builders = {
        player: buildPlayer,
        mood: buildMood,
        habits: buildHabits,
        countdown: buildCountdown,
        todo: buildTodo,
        diary: buildDiary,
        quick: buildQuick,
      };

      const grid = el("div", "home-grid home-grid-apple");
      grid.id = "homeWidgetGrid";

      function paintWidgets() {
        grid.innerHTML = "";
        const visible = layout.order.filter((id) => !layout.hidden.includes(id));
        const hidden = layout.order.filter((id) => layout.hidden.includes(id));

        visible.forEach((id, idx) => {
          const build = builders[id];
          if (!build) return;
          const node = build();
          if (editMode) {
            node.classList.add("home-widget-edit");
            const bar = el("div", "home-widget-bar");
            bar.innerHTML = `
              <button type="button" class="home-wbtn" data-act="up" ${idx === 0 ? "disabled" : ""} aria-label="Su">↑</button>
              <button type="button" class="home-wbtn" data-act="down" ${idx === visible.length - 1 ? "disabled" : ""} aria-label="Giù">↓</button>
              <button type="button" class="home-wbtn home-wbtn-hide" data-act="hide" aria-label="Nascondi">✕</button>
            `;
            bar.querySelectorAll("[data-act]").forEach((b) => {
              b.addEventListener("click", (e) => {
                e.stopPropagation();
                const act = b.getAttribute("data-act");
                const order = layout.order.slice();
                const vis = order.filter((x) => !layout.hidden.includes(x));
                const curId = id;
                if (act === "hide") {
                  if (!layout.hidden.includes(curId)) layout.hidden.push(curId);
                  saveHomeLayout(layout);
                  paintWidgets();
                  return;
                }
                const vi = vis.indexOf(curId);
                if (vi < 0) return;
                const swapWith = act === "up" ? vis[vi - 1] : vis[vi + 1];
                if (!swapWith) return;
                const ia = order.indexOf(curId);
                const ib = order.indexOf(swapWith);
                if (ia < 0 || ib < 0) return;
                order[ia] = swapWith;
                order[ib] = curId;
                layout.order = order;
                saveHomeLayout(layout);
                paintWidgets();
              });
            });
            node.insertBefore(bar, node.firstChild);
          }
          grid.appendChild(node);
        });

        if (editMode && hidden.length) {
          const rest = el("div", "home-hidden-box");
          rest.innerHTML = `<div class="home-tile-label">hidden · tap to restore</div>`;
          const row = el("div", "home-hidden-row");
          hidden.forEach((id) => {
            const b = el("button", "home-hidden-chip");
            b.type = "button";
            b.textContent = id;
            b.addEventListener("click", () => {
              layout.hidden = layout.hidden.filter((x) => x !== id);
              saveHomeLayout(layout);
              paintWidgets();
            });
            row.appendChild(b);
          });
          rest.appendChild(row);
          grid.appendChild(rest);
        }
      }

      paintWidgets();
      wrap.appendChild(grid);
      body.appendChild(wrap);

      hero.querySelector("#homeEditToggle")?.addEventListener("click", () => {
        editMode = !editMode;
        layout.edit = editMode;
        const btn = document.getElementById("homeEditToggle");
        if (btn) btn.textContent = editMode ? "done" : "edit";
        paintWidgets();
      });
    } catch (err) {
      console.error("renderHomePanel", err);
      body.innerHTML = "";
      const fallback = el("div", "home-dash home-dash-modern");
      fallback.innerHTML = `<div class="home-hero home-hero-modern"><div class="home-greet">aura</div>
        <div class="home-date">qualcosa non è andato: riprova ad openre ★</div></div>
        <div class="home-tile"><p class="helper-text" style="margin:0">se continua, open la console (errori JS).</p></div>`;
      body.appendChild(fallback);
    }
  }

  /* ---------- PANEL OPEN/CLOSE + BACK ---------- */
  let currentPanel = null;
  let panelStack = [];

  function setBackVisible(show) {
    const back = document.getElementById("starPanelBack");
    if (back) back.hidden = !show;
  }

  function openPanel(which, opts) {
    opts = opts || {};
    const overlay = document.getElementById("starOverlay");
    const body = document.getElementById("starPanelBody");
    const title = document.getElementById("starPanelTitle");
    if (!overlay || !body) return;

    if (!opts.replace && currentPanel && currentPanel !== which) {
      panelStack.push(currentPanel);
    }
    if (opts.replace) panelStack = [];

    currentPanel = which;
    overlay.classList.remove("hidden");
    document.body.classList.add("star-panel-open");
    const panel = document.getElementById("starMenuPanel");
    const fab = document.getElementById("starFab");
    if (panel) panel.hidden = true;
    if (fab) {
      fab.setAttribute("aria-expanded", "false");
      fab.classList.remove("open");
    }
    setBackVisible(panelStack.length > 0);

    if (which === "aura") {
      if (title) title.textContent = LABELS.aura;
      renderHomePanel(body);
    } else if (which === "habits") {
      if (title) title.textContent = LABELS.habits;
      renderHabitsPanel(body);
    } else if (which === "countdown") {
      if (title) title.textContent = LABELS.countdown;
      renderCountdownPanel(body);
    }
    body.scrollTop = 0;
  }

  function openStylePopup() {
    const popup = document.getElementById("stylePopup");
    if (popup) {
      popup.classList.add("open");
      const close = popup.querySelector("#styleCloseBtn");
      if (close) close.focus();
      return;
    }
    const oldFab = document.getElementById("styleFab"); // nascosto, ma crea/apre la finestra Style
    if (oldFab) oldFab.click();
  }

  function goBack() {
    const prev = panelStack.pop();
    if (prev) {
      const keep = panelStack.slice();
      openPanel(prev, { replace: true });
      panelStack = keep;
      setBackVisible(panelStack.length > 0);
    } else {
      closePanel();
    }
  }

  function closePanel() {
    const overlay = document.getElementById("starOverlay");
    if (overlay) overlay.classList.add("hidden");
    document.body.classList.remove("star-panel-open");
    currentPanel = null;
    panelStack = [];
    setBackVisible(false);
  }

  /* ---------- DIARY IMPROVEMENTS ---------- */
  function enhanceDiary() {
    // Stats
    function updateStats() {
      const statsEl = document.getElementById("dyStats");
      if (!statsEl) return;
      let entries = [];
      try {
        const parsed = JSON.parse(localStorage.getItem(DIARY_KEY) || "[]");
        if (Array.isArray(parsed)) entries = parsed;
      } catch {}
      const total = entries.length;
      const words = entries.reduce((acc, e) => {
        const t = String(e.text || "").trim();
        return acc + (t ? t.split(/\s+/).length : 0);
      }, 0);
      const favs = entries.filter((e) => e.fav).length;
      // writing streak: consecutive days with at least one note
      let streak = 0;
      const daysWith = new Set();
      entries.forEach((e) => {
        const label = String(e.dateLabel || "");
        // dd/mm format from diary
        const m = label.match(/(\d{2})\/(\d{2})/);
        if (m) {
          const y = new Date().getFullYear();
          daysWith.add(`${y}-${m[2]}-${m[1]}`);
        }
      });
      const d = new Date();
      for (let i = 0; i < 60; i++) {
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        // also try without year match - approximate with month-day
        const md = `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
        const has = entries.some((e) => String(e.dateLabel || "").startsWith(md));
        if (has) {
          streak++;
          d.setDate(d.getDate() - 1);
        } else {
          if (i === 0) {
            // allow streak to start from yesterday
            d.setDate(d.getDate() - 1);
            continue;
          }
          break;
        }
      }

      statsEl.innerHTML = `
        <div class="dy-stat"><b>${total}</b><span>notes</span></div>
        <div class="dy-stat"><b>${words}</b><span>words</span></div>
        <div class="dy-stat"><b>${favs}</b><span>favorites</span></div>
        <div class="dy-stat"><b>${streak}</b><span>streak</span></div>
      `;
    }
    updateStats();

    // Export button
    const exportBtn = document.getElementById("exportDiaryBtn");
    if (exportBtn && !exportBtn.dataset.bound) {
      exportBtn.dataset.bound = "1";
      exportBtn.addEventListener("click", () => {
        let entries = [];
        try {
          const parsed = JSON.parse(localStorage.getItem(DIARY_KEY) || "[]");
          if (Array.isArray(parsed)) entries = parsed;
        } catch {}
        if (!entries.length) {
          alert("no notes to export.");
          return;
        }
        const lines = entries.map((e) => {
          return `---\n${e.dateLabel || ""} | ${e.mood || ""}${e.fav ? " ★" : ""}\n${e.title ? e.title + "\n" : ""}${e.text || ""}\n`;
        });
        const blob = new Blob([`SOFT.SIGNAL DIARY\n${new Date().toISOString()}\n\n${lines.join("\n")}`], {
          type: "text/plain;charset=utf-8",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `soft-signal-diary-${new Date().toISOString().slice(0, 10)}.txt`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      });
    }

    // On this day block
    function injectOnThisDay() {
      const entriesEl = document.getElementById("diaryEntries");
      if (!entriesEl || document.getElementById("dyOnThisDay")) return;
      const box = el("div", "dy-onthisday");
      box.id = "dyOnThisDay";
      entriesEl.parentNode.insertBefore(box, entriesEl);

      function entryCreatedAt(e) {
        // prefer timestamp embedded in id: `${Date.now()}_xxxx`
        const idTs = parseInt(String(e && e.id || "").split("_")[0], 10);
        if (Number.isFinite(idTs) && idTs > 1e11) {
          const d = new Date(idTs);
          if (!Number.isNaN(d.getTime())) return d;
        }
        // fallback: parse dateLabel like "15/12/2025, 12:14" or "15/12, 12:14"
        const label = String((e && e.dateLabel) || "");
        const withYear = label.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
        if (withYear) {
          const d = new Date(Number(withYear[3]), Number(withYear[2]) - 1, Number(withYear[1]));
          if (!Number.isNaN(d.getTime())) return d;
        }
        return null;
      }

      function refresh() {
        let entries = [];
        try {
          const parsed = JSON.parse(localStorage.getItem(DIARY_KEY) || "[]");
          if (Array.isArray(parsed)) entries = parsed;
        } catch {}
        const now = new Date();
        // only notes from same day/month one or more years ago
        const matches = entries.filter((e) => {
          const d = entryCreatedAt(e);
          if (!d) return false;
          const sameDay =
            d.getDate() === now.getDate() && d.getMonth() === now.getMonth();
          const fromPastYear = d.getFullYear() <= now.getFullYear() - 1;
          return sameDay && fromPastYear;
        });
        if (!matches.length) {
          box.hidden = true;
          box.innerHTML = "";
          return;
        }
        box.hidden = false;
        const years = [...new Set(matches.map((e) => {
          const d = entryCreatedAt(e);
          return d ? d.getFullYear() : null;
        }).filter(Boolean))].sort((a, b) => b - a);
        const yearHint = years.length === 1 ? ` · ${years[0]}` : years.length ? ` · ${years.join(", ")}` : "";
        box.innerHTML = `<div class="dy-onthisday-title">✦ on this day${yearHint}</div>`;
        matches.slice(0, 5).forEach((e) => {
          const d = entryCreatedAt(e);
          const when = d
            ? d.toLocaleDateString("it-IT", { day: "2-digit", month: "short", year: "numeric" })
            : (e.dateLabel || "");
          const card = el("div", "dy-onthisday-card");
          card.innerHTML = `<div class="dy-time">${when}${e.mood ? " · " + e.mood : ""}</div>
            ${e.title ? `<div class="dy-title">${e.title}</div>` : ""}
            <div class="dy-body">${String(e.text || "").slice(0, 160)}${(e.text || "").length > 160 ? "…" : ""}</div>`;
          box.appendChild(card);
        });
      }
      refresh();
      // re-run when diary might change
      const saveBtn = document.getElementById("saveDiaryBtn");
      saveBtn?.addEventListener("click", () => setTimeout(() => { updateStats(); refresh(); }, 200));
    }
    injectOnThisDay();

    // Tag input near diary form
    const titleEl = document.getElementById("diaryTitle");
    let tagInput = document.getElementById("diaryTags");
    if (titleEl && !tagInput) {
      tagInput = document.createElement("input");
      tagInput.type = "text";
      tagInput.id = "diaryTags";
      tagInput.className = "retro-select";
      tagInput.placeholder = "tags (e.g. school, love, travel) — comma separated";
      titleEl.parentNode.insertBefore(tagInput, titleEl.nextSibling);
    }

    function parseTags(raw) {
      return String(raw || "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
    }

    const saveBtn2 = document.getElementById("saveDiaryBtn");
    const cancelBtn2 = document.getElementById("dyCancelBtn");
    const entriesEl2 = document.getElementById("diaryEntries");

    if (saveBtn2 && !saveBtn2.dataset.tagPatch) {
      saveBtn2.dataset.tagPatch = "1";
      saveBtn2.addEventListener(
        "click",
        () => {
          const tags = parseTags(tagInput?.value);
          setTimeout(() => {
            try {
              let entries = JSON.parse(localStorage.getItem(DIARY_KEY) || "[]");
              if (!Array.isArray(entries) || !entries.length) return;
              const editId = window.__ssDiaryEditingId || null;
              if (editId) {
                entries = entries.map((e) => (e.id === editId ? { ...e, tags } : e));
                window.__ssDiaryEditingId = null;
              } else {
                entries[0] = { ...entries[0], tags };
              }
              localStorage.setItem(DIARY_KEY, JSON.stringify(entries));
              if (tagInput) tagInput.value = "";
              updateStats();
              paintTagsOnCards();
            } catch {}
          }, 40);
        },
        true,
      );
    }

    cancelBtn2?.addEventListener("click", () => {
      window.__ssDiaryEditingId = null;
      if (tagInput) tagInput.value = "";
    });

    entriesEl2?.addEventListener("click", (e) => {
      const btn = e.target && e.target.closest ? e.target.closest(".dy-link") : null;
      if (!btn || (btn.textContent || "").trim() !== "edit") return;
      setTimeout(() => {
        try {
          const entries = JSON.parse(localStorage.getItem(DIARY_KEY) || "[]");
          const title = (document.getElementById("diaryTitle")?.value || "").trim();
          const textv = (document.getElementById("diaryInput")?.value || "").trim();
          const found = entries.find((x) => (x.title || "") === title && (x.text || "") === textv);
          if (found) {
            window.__ssDiaryEditingId = found.id;
            if (tagInput) tagInput.value = Array.isArray(found.tags) ? found.tags.join(", ") : "";
          }
        } catch {}
      }, 0);
    });

    function paintTagsOnCards() {
      if (!entriesEl2) return;
      let entries = [];
      try {
        const parsed = JSON.parse(localStorage.getItem(DIARY_KEY) || "[]");
        if (Array.isArray(parsed)) entries = parsed;
      } catch {}
      entriesEl2.querySelectorAll(".dy-note").forEach((card) => {
        if (card.querySelector(".dy-tags")) return;
        const title = card.querySelector(".dy-title")?.textContent || "";
        const body = card.querySelector(".dy-body")?.textContent || "";
        const match = entries.find(
          (e) => (e.title || "") === title && String(e.text || "").startsWith(body.slice(0, 40)),
        );
        if (!match || !Array.isArray(match.tags) || !match.tags.length) return;
        const tagRow = document.createElement("div");
        tagRow.className = "dy-tags";
        match.tags.forEach((t) => {
          const span = document.createElement("span");
          span.className = "dy-tag";
          span.textContent = t;
          tagRow.appendChild(span);
        });
        const bodyNode = card.querySelector(".dy-body");
        if (bodyNode) bodyNode.insertAdjacentElement("afterend", tagRow);
        else card.appendChild(tagRow);
      });
    }

    if (entriesEl2 && !entriesEl2.dataset.tagObs) {
      entriesEl2.dataset.tagObs = "1";
      new MutationObserver(() => paintTagsOnCards()).observe(entriesEl2, { childList: true, subtree: true });
      paintTagsOnCards();
    }

    const diaryTab = document.getElementById("tab-diary");
    if (diaryTab) {
      new MutationObserver(() => {
        if (diaryTab.classList.contains("active")) {
          updateStats();
          paintTagsOnCards();
        }
      }).observe(diaryTab, { attributes: true, attributeFilter: ["class"] });
    }
  }

  /* ---------- INIT ---------- */
  function init() {
    injectUI();
    injectFooterGifSettings();
    applyFooterGif();
    enhanceDiary();

    const fab = document.getElementById("starFab");
    const panel = document.getElementById("starMenuPanel");
    const closeBtn = document.getElementById("starPanelClose");
    const overlay = document.getElementById("starOverlay");

    fab?.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!panel) return;
      const open = panel.hidden;
      panel.hidden = !open;
      fab.setAttribute("aria-expanded", String(open));
      fab.classList.toggle("open", open);
    });

    panel?.querySelectorAll("[data-star]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const which = btn.getAttribute("data-star");
        if (panel) panel.hidden = true;
        fab?.setAttribute("aria-expanded", "false");
        fab?.classList.remove("open");
        if (which === "style") {
          openStylePopup();
          return;
        }
        panelStack = [];
        openPanel(which, { replace: true });
      });
    });

    const backBtn = document.getElementById("starPanelBack");
    backBtn?.addEventListener("click", goBack);
    closeBtn?.addEventListener("click", closePanel);
    overlay?.addEventListener("click", (e) => {
      if (e.target === overlay) closePanel();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && currentPanel) {
        if (panelStack.length) goBack();
        else closePanel();
      }
    });

    // close star menu on outside click
    document.addEventListener("click", (e) => {
      if (!panel || panel.hidden) return;
      if (e.target.closest("#starMenu")) return;
      panel.hidden = true;
      fab?.setAttribute("aria-expanded", "false");
      fab?.classList.remove("open");
    });

    // hide star while read-me open + extra styles
    const style = document.createElement("style");
    style.textContent = [
      "body.rm-open #starMenu{display:none!important}",
      /* ---- stella nella barra in alto + menu a tendina ---- */
      ".star-menu{position:relative;z-index:120;flex:none;display:inline-flex;align-items:center}",
      ".top-bar .star-fab{width:38px;height:38px}",
      ".top-bar .star-fab-svg{width:34px;height:34px}",
      ".star-fab:focus-visible{outline:2px dashed var(--border-dark,#3b2f63);outline-offset:2px}",
      ".star-menu-panel{position:absolute;top:calc(100% + 8px);left:0;min-width:200px;display:flex;flex-direction:column;gap:6px;padding:8px;background:var(--panel-bg,#eceee9);border:2px solid var(--border-dark,#3b2f63);border-radius:10px;box-shadow:inset 1px 1px 0 var(--border-light,#fff),3px 3px 0 var(--border-dark,#3b2f63)}",
      ".star-menu-panel[hidden]{display:none}",
      ".star-item{font-family:var(--font-title,monospace);font-size:12px;text-align:left;cursor:pointer;min-height:40px;padding:8px 10px;color:var(--ink,#2a2147);background:#e2e5df;border:2px solid var(--border-dark,#3b2f63);border-radius:7px;box-shadow:inset 1px 1px 0 #fff,2px 2px 0 var(--border-dark,#3b2f63);touch-action:manipulation;-webkit-tap-highlight-color:transparent}",
      ".star-item:active{transform:translate(1px,1px);box-shadow:inset 1px 1px 0 #aaa}",
      ".star-item[data-star=style]{background:var(--pink,#a98bec);color:#fff;text-shadow:1px 1px 0 var(--border-dark,#3b2f63)}",
      ".star-overlay{position:fixed;inset:0;z-index:95;display:grid;place-items:center;padding:max(12px,env(safe-area-inset-top)) 12px max(12px,env(safe-area-inset-bottom));background:rgba(25,15,50,.6)}",
      ".star-overlay.hidden{display:none}",
      ".star-panel-shell{width:100%;max-width:520px;max-height:90vh;display:flex;flex-direction:column;background:var(--panel-bg,#eceee9);border:2px solid var(--border-dark,#3b2f63);border-radius:10px;overflow:hidden;box-shadow:inset 1px 1px 0 var(--border-light,#fff),4px 4px 0 var(--border-dark,#3b2f63)}",
      "@supports(height:1dvh){.star-panel-shell{max-height:90dvh}}",
      ".star-panel-body{padding:12px;overflow-y:auto;-webkit-overflow-scrolling:touch;min-height:0}",
      "body.star-panel-open #stylePopup:not(.open){display:none}",
      ".star-chips{display:flex;flex-wrap:wrap;gap:6px}",
      ".star-chip{font-family:var(--font-title,monospace);font-size:11px;padding:6px 10px;border-radius:999px;cursor:pointer;color:var(--ink,#2a2147);background:var(--pink-soft,#d9c8fb);border:1px solid var(--border-dark,#3b2f63)}",
      ".habit-list,.cd-list{display:flex;flex-direction:column;gap:8px;margin-top:10px}",
      ".habit-item,.cd-card{display:flex;align-items:center;gap:10px;padding:10px;background:#fff;color:var(--ink,#2a2147);border:2px solid var(--border-dark,#3b2f63);border-radius:8px;box-shadow:2px 2px 0 var(--border-dark,#3b2f63)}",
      ".habit-item.done{opacity:.72}",
      ".habit-check{width:32px;height:32px;flex:none;display:grid;place-items:center;padding:0;font-size:16px;font-weight:700;cursor:pointer;color:#fff;background:#fff;border:2px solid var(--border-dark,#3b2f63);border-radius:8px}",
      ".habit-check.on{background:var(--green,#22b3a0)}",
      ".habit-main,.cd-main{flex:1;min-width:0}",
      ".habit-title,.cd-title{font-family:var(--font-title,monospace);font-weight:700;font-size:13px;word-break:break-word}",
      ".habit-meta,.cd-date{font-size:11px;color:var(--ink-soft,#5d5580)}",
      ".dy-onthisday{margin:0 0 12px;padding:10px;border:2px dashed var(--pink,#a98bec);border-radius:8px;background:rgba(169,139,236,.08)}",
      ".dy-onthisday-title{font-family:var(--font-title,monospace);font-weight:700;font-size:12px;margin-bottom:6px}",
      ".dy-onthisday-card{padding:8px;margin-top:6px;border-radius:6px;background:#fff;color:var(--ink,#2a2147);border:1px solid var(--border-dark,#3b2f63);font-size:12px}",
      "html[data-ss-theme=notte] .habit-item,html[data-ss-theme=notte] .cd-card,html[data-ss-theme=notte] .dy-onthisday-card,html[data-ss-theme=notte] .habit-check{background:#2a2536;color:#f2eef9}",
      /* il vecchio bottone STYLE fisso non serve più: Style si apre dalla stella */
      "#styleFab{display:none!important}",
      ".star-panel-actions{display:flex;align-items:center;gap:6px}",
      /* modern home dashboard — apple-ish */
      ".star-fab{width:52px;height:52px;padding:0;border:0;background:transparent;box-shadow:none;border-radius:0;display:grid;place-items:center;cursor:pointer;touch-action:manipulation;filter:drop-shadow(2px 3px 0 var(--border-dark,#3b2f63))}",
      ".star-fab-svg{width:48px;height:48px;display:block}",
      ".star-fab-svg path{fill:var(--pink,#a98bec);stroke:var(--border-dark,#3b2f63);stroke-width:1.2;stroke-linejoin:round}",
      ".star-fab.open .star-fab-svg{transform:rotate(72deg);transition:transform .25s ease}",
      ".star-fab.open .star-fab-svg path{fill:var(--panel-dark,#3b2f63)}",
      ".star-fab:active{transform:scale(.94)}",
      ".home-dash-modern{display:flex;flex-direction:column;gap:14px}",
      ".home-dash-apple{gap:14px}",
      ".home-hero-apple{padding:18px 16px 14px;border-radius:18px;border:0;box-shadow:0 8px 24px rgba(0,0,0,.12);color:#fff}",
      ".home-hero-apple .home-greet{font-family:var(--font-title,monospace);font-size:20px;font-weight:700;letter-spacing:-.01em}",
      ".home-hero-apple .home-date{font-size:12px;opacity:.9;margin-top:4px;text-transform:capitalize}",
      ".home-hero-apple .home-time{font-family:var(--font-title,monospace);font-size:28px;font-weight:700;margin-top:10px;letter-spacing:.02em}",
      ".home-hero-top{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}",
      ".home-edit-btn{font-family:var(--font-title,monospace);font-size:11px;font-weight:700;border:0;border-radius:999px;padding:6px 12px;background:rgba(255,255,255,.22);color:#fff;cursor:pointer;backdrop-filter:blur(8px)}",
      ".home-edit-btn:active{transform:scale(.96)}",
      ".home-color-bar{display:flex;align-items:center;gap:8px;padding:0 2px}",
      ".home-color-label{font-family:var(--font-title,monospace);font-size:10px;font-weight:700;color:var(--ink-soft,#5d5580);text-transform:uppercase;letter-spacing:.06em}",
      ".home-color-swatch{width:28px;height:28px;border-radius:50%;border:2px solid transparent;box-shadow:0 0 0 1px rgba(0,0,0,.15);cursor:pointer;padding:0}",
      ".home-color-swatch.on{box-shadow:0 0 0 2px #fff,0 0 0 4px var(--ink,#2a2147)}",
      ".home-player-apple{display:grid;grid-template-columns:88px 1fr;gap:14px;padding:14px;border-radius:18px;background:rgba(28,24,40,.92);color:#fff;border:0;box-shadow:0 10px 28px rgba(0,0,0,.18);backdrop-filter:blur(12px)}",
      ".home-player-art{position:relative;width:88px;height:88px;border-radius:14px;overflow:hidden;border:0;box-shadow:0 4px 14px rgba(0,0,0,.25);flex:none}",
      ".home-player-art img{width:100%;height:100%;object-fit:cover;display:block}",
      ".home-player-art.is-playing img{animation:homeCoverPulse 2.4s ease-in-out infinite}",
      "@keyframes homeCoverPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.03)}}",
      ".home-player-meta{display:flex;flex-direction:column;justify-content:center;min-width:0;gap:3px}",
      ".home-player-title{font-family:var(--font-title,monospace);font-weight:700;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".home-player-artist{font-size:11px;opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".home-player-progress{margin-top:4px}",
      ".home-seek{width:100%;accent-color:#fff;height:3px}",
      ".home-player-times{display:flex;justify-content:space-between;font-size:10px;opacity:.65;margin-top:2px}",
      ".home-player-controls{display:flex;align-items:center;justify-content:center;gap:12px;margin-top:6px}",
      ".home-ctrl{width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.12);color:#fff;font-size:13px;cursor:pointer;display:grid;place-items:center}",
      ".home-ctrl-main{width:42px;height:42px;background:#fff;color:#1c1828;font-size:15px;box-shadow:0 2px 12px rgba(255,255,255,.25)}",
      ".home-ctrl:active{transform:scale(.94)}",
      ".home-grid-apple{display:grid;grid-template-columns:1fr 1fr;gap:12px}",
      ".home-tile{background:rgba(255,255,255,.92);border:0;border-radius:16px;padding:12px;box-shadow:0 6px 18px rgba(42,33,71,.08);min-width:0;position:relative}",
      ".home-tile-mood,.home-tile-quick,.home-tile-diary,.home-player-apple{grid-column:1/-1}",
      ".home-tile-label{font-family:var(--font-title,monospace);font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-soft,#5d5580);margin-bottom:8px}",
      ".home-tile-top{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px}",
      ".home-tile-top .home-tile-label{margin:0}",
      ".home-tile-go{font-family:var(--font-title,monospace);font-size:11px;border:0;background:rgba(169,139,236,.12);color:var(--pink,#a98bec);cursor:pointer;font-weight:700;border-radius:999px;padding:4px 10px}",
      ".home-mood-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}",
      ".home-mood-pill{display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 4px;border-radius:14px;border:0;background:rgba(169,139,236,.1);cursor:pointer;font-size:16px}",
      ".home-mood-pill small{font-size:9px;font-family:var(--font-title,monospace)}",
      ".home-mood-pill.on{background:var(--pink,#a98bec);color:#fff}",
      ".home-habit-ring-wrap{display:flex;flex-direction:column;align-items:center;gap:8px}",
      ".home-ring{width:72px;height:72px}",
      ".home-ring-bg{fill:none;stroke:rgba(0,0,0,.08);stroke-width:3}",
      ".home-ring-fg{fill:none;stroke:var(--green,#22b3a0);stroke-width:3;stroke-linecap:round}",
      ".home-ring-text{fill:var(--ink,#2a2147);font-size:7px;text-anchor:middle;font-family:var(--font-title,monospace);font-weight:700}",
      ".home-habit-chips{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;width:100%}",
      ".home-hchip{font-size:10px;padding:5px 8px;border-radius:999px;border:0;background:rgba(34,179,160,.12);cursor:pointer;font-family:var(--font-title,monospace)}",
      ".home-hchip.on{background:var(--green,#22b3a0);color:#fff}",
      ".home-cd-focus{text-align:center;padding:6px 0}",
      ".home-cd-focus .home-cd-num{font-family:var(--font-title,monospace);font-size:28px;font-weight:700;color:var(--pink,#a98bec);line-height:1.1}",
      ".home-cd-focus .home-cd-label{font-size:11px;color:var(--ink-soft,#5d5580)}",
      ".home-cd-focus .home-cd-name{font-family:var(--font-title,monospace);font-weight:700;font-size:13px;margin-top:4px}",
      ".home-cd-focus .home-cd-emoji{font-size:28px}",
      ".home-cd-focus .home-cd-photo{width:48px;height:48px;border-radius:12px;object-fit:cover}",
      ".home-todo-list{display:flex;flex-direction:column;gap:8px}",
      ".home-todo-row{display:flex;align-items:flex-start;gap:8px;font-size:12px;cursor:pointer}",
      ".home-todo-row input{width:18px;height:18px;accent-color:var(--pink,#a98bec);flex:none;margin-top:1px}",
      ".home-diary-card{background:rgba(169,139,236,.08);border:0;border-radius:12px;padding:10px}",
      ".home-diary-meta{font-size:10px;color:var(--ink-soft,#5d5580);margin-bottom:4px}",
      ".home-diary-title{font-family:var(--font-title,monospace);font-weight:700;font-size:12px;margin-bottom:2px}",
      ".home-diary-text{font-size:12px;line-height:1.4;white-space:pre-wrap;word-break:break-word}",
      ".home-quick-row{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}",
      ".home-quick-btn{display:flex;flex-direction:column;align-items:center;gap:3px;padding:12px 4px;border-radius:14px;border:0;background:rgba(169,139,236,.1);cursor:pointer;font-size:16px}",
      ".home-quick-btn small{font-size:9px;font-family:var(--font-title,monospace);font-weight:700}",
      ".home-quick-btn:active{transform:scale(.96)}",
      ".home-widget-edit{outline:2px dashed rgba(169,139,236,.55);outline-offset:2px}",
      ".home-widget-bar{display:flex;gap:6px;justify-content:flex-end;margin-bottom:8px}",
      ".home-wbtn{width:30px;height:30px;border-radius:10px;border:0;background:rgba(0,0,0,.06);font-size:13px;cursor:pointer;font-family:var(--font-title,monospace);font-weight:700}",
      ".home-wbtn:disabled{opacity:.35}",
      ".home-wbtn-hide{background:rgba(220,60,80,.12);color:#c0392b}",
      ".home-hidden-box{grid-column:1/-1;padding:10px;border-radius:14px;background:rgba(0,0,0,.04)}",
      ".home-hidden-row{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}",
      ".home-hidden-chip{font-family:var(--font-title,monospace);font-size:11px;padding:6px 10px;border-radius:999px;border:0;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.06);cursor:pointer}",
      "@media(max-width:380px){.home-player-apple{grid-template-columns:72px 1fr}.home-player-art{width:72px;height:72px}.home-mood-grid{grid-template-columns:repeat(5,1fr)}.home-quick-row{grid-template-columns:repeat(5,1fr)}}",
      "html[data-ss-theme=notte] .home-tile{background:rgba(42,37,54,.95);color:#f2eef9;box-shadow:0 6px 18px rgba(0,0,0,.35)}",
      "html[data-ss-theme=notte] .home-mood-pill,html[data-ss-theme=notte] .home-hchip,html[data-ss-theme=notte] .home-quick-btn{background:rgba(90,80,117,.35);color:#f2eef9}",
      "html[data-ss-theme=notte] .home-diary-card{background:rgba(90,80,117,.25)}",
      "html[data-ss-theme=notte] .home-player-apple{background:rgba(20,16,30,.95)}",

      ".dy-tags{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}",
      ".dy-tag{font-size:10px;font-family:var(--font-title,monospace);padding:2px 7px;border-radius:999px;background:var(--pink-soft,#d9c8fb);border:1px solid var(--border-dark,#3b2f63)}",
      ".cd-acts{display:flex;flex-direction:column;gap:4px;align-items:flex-end;flex:none}",
      ".cd-photo{width:42px;height:42px;object-fit:cover;border-radius:8px;border:2px solid var(--border-dark,#3b2f63);flex:none}",
      ".cd-emoji{font-size:28px;line-height:1;flex:none;width:42px;text-align:center}",
      ".footer-gif-bar{position:fixed;left:0;right:0;bottom:0;z-index:80;height:56px;pointer-events:none;display:flex;align-items:flex-end;justify-content:center;overflow:hidden}",
      ".footer-gif-bar[hidden]{display:none!important}",
      ".footer-gif-bar img{width:100%;height:56px;object-fit:cover;object-position:center;display:block;opacity:.92}",
      "body.has-footer-gif{padding-bottom:calc(56px + env(safe-area-inset-bottom,0px))}",
      "body.has-footer-gif #petGifBox{bottom:calc(70px + env(safe-area-inset-bottom,0px))}",
      "body.has-footer-gif .rm-icon{bottom:calc(70px + env(safe-area-inset-bottom,0px))}",
      "body.is-locked #footerGifBar{display:none!important}",
    ].join("");
    document.head.appendChild(style);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
