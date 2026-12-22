// NAME: Auto Update
// AUTHOR: Spicetify Console
// DESCRIPTION: Checks for Spicetify updates and notifies you when a new version is available. Does not install updates.

(function AutoUpdate() {
  if (!(window.Spicetify && Spicetify.Config && Spicetify.Menu && Spicetify.showNotification)) {
    setTimeout(AutoUpdate, 300);
    return;
  }

  // Each Marketplace extension can run on its own.
  let locale;
  try { locale = Spicetify.Locale?.getLocale?.(); } catch { /* Older builds may not expose it. */ }
  const italian = /^it(?:[-_]|$)/i.test(locale || navigator.language || "");
  const tr = (it, en) => italian ? it : en;

  const RELEASE_URL = "https://api.github.com/repos/spicetify/cli/releases/latest";
  const CACHE_KEY = "spicetify-console-auto-update-check";
  const NOTIFIED_KEY = "spicetify-console-auto-update-notified";
  const CHECK_INTERVAL = 12 * 60 * 60 * 1000;
  let checking = false;

  function parseVersion(value) {
    const match = String(value || "").trim().match(/^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?/);
    if (!match) return null;
    return { major: +match[1], minor: +match[2], patch: +match[3], pre: match[4] || "" };
  }

  function isNewer(latest, current) {
    const a = parseVersion(latest), b = parseVersion(current);
    if (!a || !b) return false;
    for (const key of ["major", "minor", "patch"]) {
      if (a[key] !== b[key]) return a[key] > b[key];
    }
    if (!a.pre && b.pre) return true;
    if (a.pre && !b.pre) return false;
    if (!a.pre && !b.pre) return false;

    const left = a.pre.split(/[.-]/), right = b.pre.split(/[.-]/);
    for (let i = 0; i < Math.max(left.length, right.length); i++) {
      if (left[i] === undefined) return false;
      if (right[i] === undefined) return true;
      if (left[i] === right[i]) continue;
      const leftNumber = /^\d+$/.test(left[i]), rightNumber = /^\d+$/.test(right[i]);
      if (leftNumber && rightNumber) return Number(left[i]) > Number(right[i]);
      if (leftNumber !== rightNumber) return !leftNumber;
      return left[i] > right[i];
    }
    return false;
  }

  function readCache() {
    try { return JSON.parse(localStorage.getItem(CACHE_KEY) || "null"); }
    catch (e) { return null; }
  }

  function writeCache(value) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(value)); }
    catch (e) { /* La cache è opzionale. */ }
  }

  async function fetchGitHubJSON(url) {
    try {
      const response = await fetch(url, {
        headers: { Accept: "application/vnd.github+json" },
        cache: "no-store",
      });
      if (!response.ok) throw new Error("GitHub HTTP " + response.status);
      return await response.json();
    } catch (fetchError) {
      if (!Spicetify.CosmosAsync || !Spicetify.CosmosAsync.get) throw fetchError;
      return await Spicetify.CosmosAsync.get(url);
    }
  }

  async function fetchLatestRelease(current) {
    const currentVersion = parseVersion(current);
    if (currentVersion.major < 3) return fetchGitHubJSON(RELEASE_URL);

    const releases = await fetchGitHubJSON("https://api.github.com/repos/spicetify/cli/releases?per_page=100");
    if (!Array.isArray(releases)) throw new Error(tr("Elenco release non valido", "Invalid release list"));
    return releases
      .filter((release) => release && parseVersion(release.tag_name) &&
        parseVersion(release.tag_name).major === currentVersion.major)
      .sort((left, right) => {
        if (isNewer(left.tag_name, right.tag_name)) return -1;
        if (isNewer(right.tag_name, left.tag_name)) return 1;
        return 0;
      })[0] || null;
  }

  function updateCommand(current) {
    const version = parseVersion(current);
    return version && version.major >= 3 ? "spicetify self-update" : "spicetify upgrade";
  }

  function announceUpdate(current, latest) {
    let lastNotified = "";
    try { lastNotified = localStorage.getItem(NOTIFIED_KEY) || ""; } catch (e) { /* Ignora. */ }
    if (lastNotified === latest) return;

    Spicetify.showNotification(
      "Auto Update: Spicetify " + latest + tr(" è disponibile (versione attuale: ", " is available (installed: ") + current + tr("). Usa il menu profilo per copiare il comando di aggiornamento.", "). Use the profile menu to copy the update command.")
    );
    try { localStorage.setItem(NOTIFIED_KEY, latest); } catch (e) { /* Ignora. */ }
  }

  async function checkUpdates(force, reportCurrent) {
    if (checking) return;
    const current = Spicetify.Config.version;
    if (!parseVersion(current)) {
      if (reportCurrent) Spicetify.showNotification(tr("Auto Update: non riesco a leggere la versione di Spicetify.", "Auto Update: could not read your Spicetify version."), true);
      return;
    }

    const cached = readCache();
    if (!force && cached && Date.now() - cached.checkedAt < CHECK_INTERVAL) {
      if (isNewer(cached.latest, current)) announceUpdate(current, cached.latest);
      else if (reportCurrent) Spicetify.showNotification(tr("Auto Update: Spicetify è aggiornato (", "Auto Update: Spicetify is up to date (") + current + ").");
      return;
    }

    checking = true;
    try {
      const release = await fetchLatestRelease(current);
      const latest = String(release && release.tag_name || "").replace(/^v/, "");
      if (!parseVersion(latest)) throw new Error(tr("Versione release non valida", "Invalid release version"));

      const available = isNewer(latest, current);
      writeCache({ checkedAt: Date.now(), latest: latest });

      if (available) announceUpdate(current, latest);
      else if (reportCurrent) Spicetify.showNotification(tr("Auto Update: Spicetify è aggiornato (", "Auto Update: Spicetify is up to date (") + current + ").");
    } catch (e) {
      if (reportCurrent) Spicetify.showNotification(tr("Auto Update: controllo non riuscito. Riprova più tardi.", "Auto Update: could not check for updates. Try again later."), true);
    } finally {
      checking = false;
    }
  }

  try {
    new Spicetify.Menu.Item(tr("Auto Update — Controlla Spicetify", "Auto Update: Check for Spicetify updates"), false, () => checkUpdates(true, true)).register();
    new Spicetify.Menu.Item(tr("Auto Update — Copia comando aggiornamento", "Auto Update: Copy update command"), false, async () => {
      const command = updateCommand(Spicetify.Config.version);
      try {
        if (Spicetify.Platform && Spicetify.Platform.ClipboardAPI && Spicetify.Platform.ClipboardAPI.copy) {
          await Spicetify.Platform.ClipboardAPI.copy(command);
          Spicetify.showNotification(tr("Comando copiato. Incollalo nel terminale per aggiornare Spicetify: ", "Command copied. Paste it into your terminal to update Spicetify: ") + command);
        } else {
          Spicetify.showNotification(tr("Per aggiornare, esegui ", "To update, run ") + command + tr(" nel terminale.", " in your terminal."));
        }
      } catch (e) {
        Spicetify.showNotification(tr("Per aggiornare, esegui ", "To update, run ") + command + tr(" nel terminale.", " in your terminal."));
      }
    }).register();
  } catch (e) { /* Il menu è facoltativo. */ }

  checkUpdates(false, false);
  window.setInterval(() => checkUpdates(false, false), CHECK_INTERVAL);
})();
