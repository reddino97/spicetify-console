// NAME: Controller Nav
// AUTHOR: you
// DESCRIPTION: Navigate Spotify with a gamepad, a visible focus ring, and button hints.

(function ControllerNav() {
  if (!(window.Spicetify && Spicetify.Player && Spicetify.Platform && Spicetify.Platform.History && Spicetify.showNotification)) {
    setTimeout(ControllerNav, 300);
    return;
  }

  // Each Marketplace extension can run on its own.
  let locale;
  try { locale = Spicetify.Locale?.getLocale?.(); } catch { /* Older builds may not expose it. */ }
  const italian = /^it(?:[-_]|$)/i.test(locale || navigator.language || "");
  const tr = (it, en) => italian ? it : en;

  // ───────────────────────── Impostazioni ─────────────────────────
  const CFG = {
    deadzone: 0.55,       // soglia stick sinistro per muoversi
    scrollDeadzone: 0.15, // soglia stick destro per scrollare
    repeatDelay: 380,     // ms prima che la direzione tenuta si ripeta
    repeatRate: 120,      // ms tra una ripetizione e l'altra
    scrollSpeed: 22,      // px per frame con lo stick destro
    volumeStep: 0.03,     // passo volume con LT/RT
    bigMode: true,        // modalità "salotto": elementi più grandi
  };

  const FOCUS = "cn-focus";
  const ROW = ".main-trackList-trackListRow, [data-testid='tracklist-row']";
  const CARD = ".main-card-card";
  const UNITS = ROW + ", " + CARD;
  const INTERACTIVE =
    "a[href], button, input, [role='button'], [role='tab'], [role='menuitem'], [role='option'], [tabindex='0']";

  let current = null;
  let active = false; // true quando il controller è l'input in uso
  let volNext = 0;
  let activeGamepadIndex = null;

  // ───────────────────────── Stile ─────────────────────────
  const css = `
    body.cn-active .${FOCUS} {
      outline: 3px solid #fff !important;
      outline-offset: 4px;
      border-radius: 10px;
      box-shadow: 0 0 0 9px rgba(255,255,255,.16), 0 14px 36px rgba(0,0,0,.55) !important;
      transition: transform .12s ease, box-shadow .12s ease;
    }
    body.cn-active ${CARD}.${FOCUS} { transform: scale(1.045); }
    body.cn-active ${ROW.split(", ").map(s => s + "." + FOCUS).join(", ")} {
      background: rgba(255,255,255,.14) !important;
      outline-offset: -3px;
    }
    body:not(.cn-active) .${FOCUS} { outline: none; }

    /* Modalità grande */
    body.cn-big ${ROW.split(", ").join(", body.cn-big ")} { min-height: 64px; font-size: 16px; }
    body.cn-big .main-nowPlayingBar-nowPlayingBar { font-size: 15px; }
    body.cn-big .Root__right-sidebar { display: none !important; }

    /* Barra suggerimenti */
    #cn-hints {
      position: fixed; right: 20px; bottom: 104px; z-index: 9999;
      display: none; gap: 16px; align-items: center;
      padding: 10px 18px; border-radius: 999px;
      background: rgba(18,18,18,.88); backdrop-filter: blur(10px);
      color: #eee; font-size: 13px; font-weight: 600;
      box-shadow: 0 8px 28px rgba(0,0,0,.5);
      pointer-events: none;
    }
    body.cn-active #cn-hints { display: flex; }
    #cn-hints span { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
    #cn-hints i {
      display: inline-grid; place-items: center;
      min-width: 22px; height: 22px; padding: 0 5px; border-radius: 11px;
      font-style: normal; font-size: 11px; font-weight: 800; color: #111; background: #ddd;
    }
    #cn-hints i.a { background: #6bd36b; } #cn-hints i.b { background: #f0645c; }
    #cn-hints i.x { background: #64a7f5; } #cn-hints i.y { background: #f2c94c; }
  `;
  const style = document.createElement("style");
  style.id = "cn-style";
  style.textContent = css;
  document.head.appendChild(style);

  const hints = document.createElement("div");
  hints.id = "cn-hints";
  hints.innerHTML = [
    ["a", "A", tr("Seleziona", "Select")], ["b", "B", tr("Indietro", "Back")], ["x", "X", tr("Play/Pausa", "Play/Pause")], ["y", "Y", tr("Riproduci", "Play")],
    ["", "LB RB", tr("Traccia", "Track")], ["", "LT RT", "Volume"], ["", "Start", "Home"], ["", "L3", tr("Cerca", "Search")],
  ].map(([c, k, t]) => `<span><i class="${c}">${k}</i>${t}</span>`).join("");
  document.body.appendChild(hints);

  document.body.classList.toggle("cn-big", CFG.bigMode);

  // ───────────────────────── Utilità DOM ─────────────────────────
  function visible(el) {
    if (el.disabled || el.getAttribute("aria-hidden") === "true") return false;
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) return false;
    if (el.offsetParent === null && getComputedStyle(el).position !== "fixed") return false;
    return true;
  }

  function activeOverlay() {
    const list = document.querySelectorAll("[role='dialog'], [role='menu'], .GenericModal, #context-menu");
    for (const el of list) if (visible(el)) return el;
    return null;
  }

  function candidates() {
    const overlay = activeOverlay();
    const scope = overlay || document;
    const out = [];
    for (const el of scope.querySelectorAll(INTERACTIVE + ", " + UNITS)) {
      const unit = el.closest(UNITS);
      if (unit && unit !== el) continue; // dentro a una riga/card: conta solo la riga/card
      if (!visible(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.bottom < -250 || r.top > innerHeight + 250) continue;
      if (r.right < -700 || r.left > innerWidth + 700) continue;
      out.push(el);
    }
    return out;
  }

  function mainScroller() {
    if (document.body.classList.contains("cn-overlay")) {
      return document.getElementById("cn-app-root") || document.documentElement;
    }
    return (
      document.querySelector(".main-view-container [data-overlayscrollbars-viewport]") ||
      document.querySelector(".main-view-container__scroll-node") ||
      document.querySelector(".main-view-container")
    );
  }

  function scrollParent(el) {
    for (let p = el && el.parentElement; p; p = p.parentElement) {
      const oy = getComputedStyle(p).overflowY;
      if ((oy === "auto" || oy === "scroll") && p.scrollHeight > p.clientHeight + 4) return p;
    }
    return mainScroller();
  }

  // ───────────────────────── Focus ─────────────────────────
  function setFocus(el) {
    if (current) current.classList.remove(FOCUS);
    current = el;
    if (!el) return;
    el.classList.add(FOCUS);
    el.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }

  function focusFirst() {
    const list = candidates();
    const main = document.querySelector(".main-view-container");
    const inView = (el) => {
      const r = el.getBoundingClientRect();
      return r.top >= 0 && r.top < innerHeight && r.left >= 0 && r.left < innerWidth;
    };
    const target =
      list.find((el) => main && main.contains(el) && inView(el)) || list.find(inView) || list[0];
    if (target) setFocus(target);
  }

  function move(dir) {
    if (!current || !document.contains(current)) return focusFirst();

    const a = current.getBoundingClientRect();
    const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = null, bestScore = Infinity;

    for (const el of candidates()) {
      if (el === current) continue;
      const b = el.getBoundingClientRect();
      const dx = b.left + b.width / 2 - ax;
      const dy = b.top + b.height / 2 - ay;
      let main, cross;
      if (dir === "up")    { if (dy > -6) continue; main = -dy; cross = Math.abs(dx); }
      if (dir === "down")  { if (dy < 6)  continue; main = dy;  cross = Math.abs(dx); }
      if (dir === "left")  { if (dx > -6) continue; main = -dx; cross = Math.abs(dy); }
      if (dir === "right") { if (dx < 6)  continue; main = dx;  cross = Math.abs(dy); }
      const score = main + cross * 2.2;
      if (score < bestScore) { bestScore = score; best = el; }
    }

    if (best) return setFocus(best);

    // Nessun elemento in quella direzione: scrolla per farne apparire altri
    if (dir === "up" || dir === "down") {
      const sp = scrollParent(current);
      if (sp) sp.scrollBy({ top: dir === "down" ? 420 : -420, behavior: "smooth" });
    }
  }

  // ───────────────────────── Azioni ─────────────────────────
  function activate(el) {
    if (!el || !document.contains(el)) return;
    if (el.matches(ROW)) {
      el.dispatchEvent(new MouseEvent("dblclick", { bubbles: true, cancelable: true, view: window }));
    } else if (el.matches(CARD)) {
      (el.querySelector("a[href]") || el).click();
    } else if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
      el.focus();
    } else {
      el.click();
    }
  }

  function playFocused() {
    if (!current || !document.contains(current)) return;
    if (current.matches(CARD)) {
      (current.querySelector("button") || current).click();
    } else {
      activate(current);
    }
  }

  function goBack() {
    if (window.cnBack && window.cnBack()) return;
    if (activeOverlay()) {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", keyCode: 27, bubbles: true }));
    } else {
      Spicetify.Platform.History.goBack();
    }
  }

  function goSearch() {
    if (window.cnGoTab) return window.cnGoTab("search");
    Spicetify.Platform.History.push("/search");
    setTimeout(() => {
      const input = document.querySelector("input[data-testid='search-input']");
      if (input) { input.focus(); setFocus(input); }
    }, 500);
  }

  function toggleBig() {
    CFG.bigMode = !CFG.bigMode;
    document.body.classList.toggle("cn-big", CFG.bigMode);
    Spicetify.showNotification(CFG.bigMode ? tr("Modalità grande attiva", "Large mode on") : tr("Modalità grande disattivata", "Large mode off"));
  }

  function nudgeVolume(delta) {
    const v = Math.min(1, Math.max(0, Spicetify.Player.getVolume() + delta));
    Spicetify.Player.setVolume(v);
  }

  // ───────────────────────── Loop del controller ─────────────────────────
  const prevBtn = [];
  const dirState = {
    up: { down: false, next: 0 }, down: { down: false, next: 0 },
    left: { down: false, next: 0 }, right: { down: false, next: 0 },
  };

  function setActive(on) {
    active = on;
    document.body.classList.toggle("cn-active", on);
  }

  function handle(gp, now) {
    if (activeGamepadIndex !== gp.index) {
      activeGamepadIndex = gp.index;
      prevBtn.fill(false);
      for (const d in dirState) { dirState[d].down = false; dirState[d].next = 0; }
    }
    const btn = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed);
    const edge = gp.buttons.map((bt, i) => {
      const e = bt.pressed && !prevBtn[i];
      prevBtn[i] = bt.pressed;
      return e;
    });

    const sx = gp.axes[0] || 0, sy = gp.axes[1] || 0;
    const horiz = Math.abs(sx) > Math.abs(sy);
    const dz = CFG.deadzone;
    const dirs = {
      up:    btn(12) || (!horiz && sy < -dz),
      down:  btn(13) || (!horiz && sy > dz),
      left:  btn(14) || (horiz && sx < -dz),
      right: btn(15) || (horiz && sx > dz),
    };

    const anyDir = Object.values(dirs).some(Boolean);
    const anyEdge = edge.some(Boolean);

    // Primo input dopo l'uso del mouse: mostra solo l'anello di focus
    if ((anyDir || anyEdge) && !active) {
      setActive(true);
      if (!current || !document.contains(current)) focusFirst();
      for (const d in dirState) {
        dirState[d].down = dirs[d];
        dirState[d].next = dirs[d] ? now + CFG.repeatDelay : 0;
      }
      return;
    }

    for (const d in dirs) {
      const s = dirState[d];
      if (dirs[d]) {
        if (!s.down) { s.down = true; s.next = now + CFG.repeatDelay; move(d); }
        else if (now >= s.next) { s.next = now + CFG.repeatRate; move(d); }
      } else {
        s.down = false;
      }
    }

    if (edge[0]) activate(current);               // A
    if (edge[1]) goBack();                        // B
    if (edge[2]) Spicetify.Player.togglePlay();   // X
    if (edge[3]) playFocused();                   // Y
    if (edge[4]) Spicetify.Player.back();         // LB
    if (edge[5]) Spicetify.Player.next();         // RB
    if (edge[8]) { if (window.cnShellToggle) window.cnShellToggle(); else toggleBig(); } // Select/Back
    if (edge[9]) { if (window.cnGoTab) window.cnGoTab("home"); else Spicetify.Platform.History.push("/"); }      // Start
    if (edge[10]) goSearch();                     // L3
    if (edge[11]) { if (window.cnGoTab) window.cnGoTab("queue"); else Spicetify.Platform.History.push("/queue"); } // R3

    // Grilletti: volume
    const lt = (gp.buttons[6] && gp.buttons[6].value) || 0;
    const rt = (gp.buttons[7] && gp.buttons[7].value) || 0;
    if ((lt > 0.3 || rt > 0.3) && now >= volNext) {
      volNext = now + 120;
      nudgeVolume(rt > 0.3 ? CFG.volumeStep : -CFG.volumeStep);
    }

    // Stick destro: scroll
    const ry = gp.axes[3] || 0;
    if (Math.abs(ry) > CFG.scrollDeadzone) {
      const sp = current ? scrollParent(current) : mainScroller();
      if (sp) sp.scrollTop += ry * CFG.scrollSpeed;
    }
  }

  function loop(now) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const gp of pads) {
      if (gp && gp.connected) { handle(gp, now); break; }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // ───────────────────────── Eventi ─────────────────────────
  window.addEventListener("gamepadconnected", (e) => {
    Spicetify.showNotification(tr("Controller collegato: ", "Controller connected: ") + e.gamepad.id.split("(")[0].trim());
  });
  window.addEventListener("gamepaddisconnected", (e) => {
    if (activeGamepadIndex === e.gamepad.index) {
      activeGamepadIndex = null;
      prevBtn.fill(false);
      for (const d in dirState) { dirState[d].down = false; dirState[d].next = 0; }
      setFocus(null);
      setActive(false);
    }
    Spicetify.showNotification(tr("Controller scollegato", "Controller disconnected"));
  });

  // Se muovi davvero il mouse, torni alla modalità normale
  window.addEventListener("mousemove", (e) => {
    if (active && (Math.abs(e.movementX) > 2 || Math.abs(e.movementY) > 2)) setActive(false);
  });

  // Cambio pagina: ricalcola il focus
  Spicetify.Platform.History.listen(() => {
    setFocus(null);
    if (active) setTimeout(() => { if (!current) focusFirst(); }, 700);
  });

  // La Console cambia scheda senza cambiare indirizzo: ricalcola il focus anche qui
  window.addEventListener("cn-view", () => {
    setFocus(null);
    if (active) setTimeout(() => { if (!current) focusFirst(); }, 500);
  });
})();
