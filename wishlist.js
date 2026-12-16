// wishlist.js: la "items wishlist" completa. Se l'app.js ha già un blocco "STYLE WISHLIST", va tolto.
// Per tenere oggetti salvati prima: <script src="wishlist.js" data-key="nome_della_vecchia_chiave"></script>
(() => {
  "use strict";
  const oldKey = document.currentScript?.dataset.key;
  const byId = (id) => document.getElementById(id);
  const lsGet = (k, fb) => { try { const v = localStorage.getItem(k); return v == null ? fb : JSON.parse(v); } catch { return fb; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  const uid = (p) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  let msgTimer;
  const flash = (n, m, ms = 3000) => { if (!n) return; n.textContent = m; clearTimeout(msgTimer); msgTimer = setTimeout(() => (n.textContent = ""), ms); };
  const setupPlus = (btnId, panelId, onOpen) => {
    const btn = byId(btnId), panel = byId(panelId);
    const set = (open) => { if (!btn || !panel) return; panel.hidden = !open; btn.classList.toggle("open", open); btn.setAttribute("aria-expanded", String(open)); if (open && onOpen) onOpen(); };
    btn?.addEventListener("click", () => set(panel.hidden));
    return { close: () => set(false) };
  };

  // se nel sito manca la finestra, la crea
  if (!byId("styleGridView")) {
    const main = document.querySelector("main.viewport");
    if (!main) return;
    let sec = byId("tab-style");
    if (!sec) { sec = document.createElement("section"); sec.id = "tab-style"; sec.className = "panel"; main.appendChild(sec); }
    sec.innerHTML = `<div class="window-header"><span class="win-title">✦ ITEMS_WISHLIST.DIR</span><span class="win-tag">ITEMS</span></div><div class="panel-body"><div id="box-style" class="box-sec"><div id="styleGridView"><div class="add-bar"><h3 class="box-title" style="margin:0">✦ items wishlist</h3><button type="button" id="stylePlusBtn" class="plus-btn" aria-expanded="false" aria-label="aggiungi item">+</button></div><div id="styleAddPanel" class="add-panel" hidden><div class="add-panel-title">+ NUOVO ITEM</div><input type="text" id="styleNameInput" class="retro-select" placeholder="nome..."/><input type="text" id="styleCostInput" class="retro-select" placeholder="costo..."/><input type="text" id="styleShopInput" class="retro-select" placeholder="dove comprarlo..."/><textarea id="styleReasonInput" rows="2" class="retro-textarea" placeholder="motivazione..."></textarea><textarea id="styleDescInput" rows="2" class="retro-textarea" placeholder="descrizione..."></textarea><input type="file" id="stylePhotoFileInput" accept="image/*" class="retro-select"/><input type="text" id="stylePhotoUrlInput" class="retro-select" placeholder="oppure URL foto..."/><button type="button" id="styleAddBtn" class="retro-btn green-accent">+ SALVA ITEM</button></div><p id="styleMsg" class="form-msg" role="status"></p><div id="styleGrid" class="style-grid"></div></div></div></div>`;
  }
  if (!byId("styleDetailView")) {
    const d = document.createElement("div");
    d.id = "styleDetailView"; d.className = "style-detail"; d.hidden = true;
    d.innerHTML = `<div class="style-detail-top"><button type="button" id="styleBackBtn" class="retro-btn small-btn">← INDIETRO</button><button type="button" id="styleDeleteBtn" class="delete-note-btn">ELIMINA</button></div><div class="style-detail-layout"><div class="style-detail-info"><h3 id="styleDetailTitle" class="style-detail-title"></h3><div class="style-field"><span class="style-label">COSTO</span><div id="styleDetailCost" class="style-val"></div></div><div class="style-field"><span class="style-label">DOVE COMPRARLO</span><div id="styleDetailShop" class="style-val"></div></div><div class="style-field"><span class="style-label">MOTIVAZIONE</span><div id="styleDetailReason" class="style-val"></div></div><div class="style-field"><span class="style-label">DESCRIZIONE</span><div id="styleDetailDesc" class="style-val"></div></div></div><div class="style-detail-photo-wrap"><img id="styleDetailPhoto" alt="" class="style-detail-photo"/></div></div>`;
    byId("styleGridView").after(d);
  }

  const css = document.createElement("style");
  css.textContent = `
:where(.style-grid){display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:10px}
:where(.style-card){display:flex;flex-direction:column;gap:6px;padding:8px;cursor:pointer;background:var(--panel-bg);border:2px solid var(--border-dark);border-radius:8px;font:inherit;color:var(--ink)}
:where(.style-card-img){aspect-ratio:1;display:grid;place-items:center;overflow:hidden;border-radius:6px}
:where(.style-card-img img){width:100%;height:100%;object-fit:cover}
:where(.style-detail-top){display:flex;justify-content:space-between;gap:8px}
:where(.style-label){font-size:10px;font-weight:700}
:where(.style-field){margin-bottom:8px;overflow-wrap:anywhere}
:where(.style-detail-layout){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;align-items:start;margin-top:10px}
:where(.style-detail-photo){width:100%;border-radius:8px;border:2px solid var(--border-dark)}
#styleGridView[hidden],#styleDetailView[hidden]{display:none!important}
/* scheda dettaglio: riquadro unico, testi a sinistra e foto quadrata a destra */
#styleDetailView .style-detail-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}
#styleDetailView .style-detail-layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;align-items:start;margin:0;padding:10px;background:color-mix(in srgb,var(--panel-bg,#e3c79d) 75%,#fff);border:2px solid var(--border-dark,#222);border-radius:8px}
#styleDetailView .style-detail-info{display:block;padding:0;margin:0;background:none;border:0;box-shadow:none;min-width:0;overflow-wrap:anywhere}
#styleDetailView .style-detail-title{margin:2px 0 14px;font-family:var(--font-title,monospace);font-size:16px;font-weight:700}
#styleDetailView .style-field{margin:0 0 11px;padding:0;background:none;border:0;box-shadow:none}
#styleDetailView .style-label{display:block;margin-bottom:3px;font-family:var(--font-title,monospace);font-size:10px;font-weight:400;letter-spacing:.04em;opacity:.7}
#styleDetailView .style-val{font-size:13px;line-height:1.4}
#styleDetailView .style-detail-photo-wrap{width:100%;margin:0;padding:0;background:none;border:0;box-shadow:none;min-width:0}
#styleDetailView .style-detail-photo{display:block;width:100%;height:auto;max-height:none;aspect-ratio:1;object-fit:cover;border:2px solid var(--border-dark,#222);border-radius:6px}`;
  document.head.appendChild(css);

  // ---- logica della wishlist (presa dal sito dove funziona) ----
    const STYLE_KEY = oldKey || "items_wishlist_v1:" + ((window.SITE && window.SITE.id) || location.pathname);
    let items = lsGet(STYLE_KEY, []);
    if (!Array.isArray(items)) items = [];
    let activeId = null;

    const save = () => lsSet(STYLE_KEY, items);
    const gridView = byId("styleGridView");
    const detailView = byId("styleDetailView");
    const gridEl = byId("styleGrid");
    const msgEl = byId("styleMsg");
    const plusApi = setupPlus("stylePlusBtn", "styleAddPanel", () => {
      const inp = byId("styleNameInput");
      if (inp) inp.focus();
    });

    function photoToDataUrl(file) {
      return new Promise((resolve) => {
        if (!file) return resolve("");
        if (file.type === "image/gif") {
          const r = new FileReader();
          r.onload = () => resolve(r.result || "");
          r.onerror = () => resolve("");
          r.readAsDataURL(file);
          return;
        }
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
          const maxSide = 900;
          const ratio = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
          const c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(img.naturalWidth * ratio));
          c.height = Math.max(1, Math.round(img.naturalHeight * ratio));
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          URL.revokeObjectURL(url);
          resolve(c.toDataURL("image/jpeg", 0.82));
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          resolve("");
        };
        img.src = url;
      });
    }

    function renderShopValue(container, rawShop) {
      container.innerHTML = "";
      const val = (rawShop || "").trim();
      if (!val) {
        container.textContent = "—";
        return;
      }
      const match = val.match(/https?:\/\/\S+/i);
      if (match) {
        const linkUrl = match[0];
        const before = val.slice(0, match.index).trim();
        const after = val.slice(match.index + linkUrl.length).trim();
        if (before) {
          const p = document.createElement("div");
          p.textContent = before;
          p.style.marginBottom = "4px";
          container.appendChild(p);
        }
        const a = document.createElement("a");
        a.href = linkUrl;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.className = "style-shop-link";
        a.textContent = "↗ " + (after || linkUrl);
        container.appendChild(a);
      } else {
        container.textContent = val;
      }
    }

    function showGrid() {
      activeId = null;
      if (detailView) detailView.hidden = true;
      if (gridView) gridView.hidden = false;
      renderGrid();
    }

    function openDetail(id) {
      const item = items.find((x) => x.id === id);
      if (!item || !detailView || !gridView) return;
      activeId = item.id;
      plusApi.close();

      byId("styleDetailTitle").textContent = item.name;
      byId("styleDetailCost").textContent = item.cost || "—";
      renderShopValue(byId("styleDetailShop"), item.shop);
      byId("styleDetailReason").textContent = item.reason || "—";
      byId("styleDetailDesc").textContent = item.desc || "—";

      const photoEl = byId("styleDetailPhoto");
      if (item.photo) {
        photoEl.src = item.photo;
        photoEl.alt = item.name;
        photoEl.style.display = "block";
      } else {
        photoEl.removeAttribute("src");
        photoEl.alt = "";
        photoEl.style.display = "none";
      }

      gridView.hidden = true;
      detailView.hidden = false;
    }

    function renderGrid() {
      if (!gridEl) return;
      gridEl.innerHTML = "";
      if (items.length === 0) {
        const p = document.createElement("p");
        p.className = "helper-text";
        p.style.gridColumn = "1 / -1";
        p.textContent = "nessun item salvato. premi + per aggiungerne uno ♥";
        gridEl.appendChild(p);
        return;
      }

      items.forEach((item) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "style-card";

        const thumb = document.createElement("div");
        thumb.className = "style-card-img";
        if (item.photo) {
          const img = document.createElement("img");
          img.src = item.photo;
          img.alt = item.name;
          img.onerror = () => {
            img.remove();
            thumb.textContent = "✦";
          };
          thumb.appendChild(img);
        } else {
          thumb.textContent = "✦";
        }

        const title = document.createElement("span");
        title.className = "style-card-name";
        title.textContent = item.name;

        btn.append(thumb, title);
        btn.addEventListener("click", () => openDetail(item.id));
        gridEl.appendChild(btn);
      });
    }

    const addBtn = byId("styleAddBtn");
    if (addBtn) {
      addBtn.addEventListener("click", async () => {
        const nameIn = byId("styleNameInput");
        const costIn = byId("styleCostInput");
        const shopIn = byId("styleShopInput");
        const reasonIn = byId("styleReasonInput");
        const descIn = byId("styleDescInput");
        const fileIn = byId("stylePhotoFileInput");
        const urlIn = byId("stylePhotoUrlInput");

        const name = nameIn.value.trim();
        if (!name) {
          flash(msgEl, "scrivi almeno il nome dell’item ✦");
          nameIn.focus();
          return;
        }

        addBtn.disabled = true;
        let photo = "";
        if (fileIn && fileIn.files && fileIn.files[0]) {
          photo = await photoToDataUrl(fileIn.files[0]);
        }
        if (!photo && urlIn && urlIn.value.trim()) {
          photo = urlIn.value.trim();
        }

        items.unshift({
          id: uid("st"),
          name,
          cost: costIn ? costIn.value.trim() : "",
          shop: shopIn ? shopIn.value.trim() : "",
          reason: reasonIn ? reasonIn.value.trim() : "",
          desc: descIn ? descIn.value.trim() : "",
          photo,
        });

        if (!save()) {
          items.shift();
          addBtn.disabled = false;
          return flash(msgEl, "spazio pieno: riduci foto o elimina qualche voce", 4000);
        }

        [nameIn, costIn, shopIn, reasonIn, descIn, fileIn, urlIn].forEach((el) => {
          if (el) el.value = "";
        });
        addBtn.disabled = false;
        renderGrid();
        plusApi.close();
      });
    }

    const backBtn = byId("styleBackBtn");
    if (backBtn) backBtn.addEventListener("click", showGrid);

    const delBtn = byId("styleDeleteBtn");
    if (delBtn) {
      delBtn.addEventListener("click", () => {
        if (!activeId) return;
        const target = items.find((x) => x.id === activeId);
        if (!confirm(`eliminare "${target ? target.name : "questo item"}"?`)) return;
        items = items.filter((x) => x.id !== activeId);
        save();
        showGrid();
      });
    }

    renderGrid();
})();
