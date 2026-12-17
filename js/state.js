let state = {
  users: [],
  players: [],
  standings: [],
  currentUser: null
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state.users = Array.isArray(parsed.users) && parsed.users.length ? parsed.users : structuredClone(INITIAL_DATA.users);
      state.players = Array.isArray(parsed.players) ? parsed.players : structuredClone(INITIAL_DATA.players);
      state.standings = Array.isArray(parsed.standings) ? parsed.standings : structuredClone(INITIAL_DATA.standings);
    } else {
      state.users = structuredClone(INITIAL_DATA.users);
      state.players = structuredClone(INITIAL_DATA.players);
      state.standings = structuredClone(INITIAL_DATA.standings);
      saveState();
    }
  } catch (err) {
    state.users = structuredClone(INITIAL_DATA.users);
    state.players = structuredClone(INITIAL_DATA.players);
    state.standings = structuredClone(INITIAL_DATA.standings);
  }
}

function saveState() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      users: state.users,
      players: state.players,
      standings: state.standings
    })
  );
}

function getMonthYm(dateStr) {
  return dateStr ? String(dateStr).slice(0, 7) : "";
}

function isMonthInjured(player, ym) {
  if (!Array.isArray(player.injuries)) return false;
  return player.injuries.some((inj) => {
    const startYm = getMonthYm(inj.startDate);
    if (!startYm || ym < startYm) return false;
    if (!inj.dischargeDate) return true; // Sin alta médica aún: exento desde inicio
    const endYm = getMonthYm(inj.dischargeDate);
    return ym <= endYm;
  });
}

function isCurrentlyInjured(player) {
  if (!Array.isArray(player.injuries)) return false;
  return player.injuries.some((inj) => !inj.dischargeDate);
}

function getEffectiveMonthStatus(player, ym) {
  if (isMonthInjured(player, ym)) return "INJURY_EXEMPT";
  return player.quotas?.[ym] || "PENDING";
}

function getPendingMonths(player) {
  if (player.scholarship) return [];
  return ALL_MONTHS.filter((ym) => getEffectiveMonthStatus(player, ym) === "PENDING");
}

function isPlayerEnabled(player) {
  if (player.scholarship) return true;
  return getPendingMonths(player).length === 0;
}

function getPlayerSummaryStatus(player) {
  if (player.scholarship) {
    return { label: "BECADO", cls: "badge-info" };
  }
  if (isCurrentlyInjured(player)) {
    return { label: "LESIONADO", cls: "badge-warn" };
  }
  const pending = getPendingMonths(player);
  if (pending.length === 0) {
    return { label: "HABILITADO", cls: "badge-ok" };
  }
  return { label: `DEUDA (${pending.length}m)`, cls: "badge-danger" };
}