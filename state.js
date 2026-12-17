let state = {
  users: [],
  players: [],
  standings: [],
  currentUser: null
};

let supabaseClient = null;
let realtimeChannel = null;

function getSupabaseClient() {
  if (!supabaseClient && window.supabase && SUPABASE_URL && SUPABASE_ANON_KEY) {
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return supabaseClient;
}

function hydrateStateFromPayload(parsed) {
  state.users = Array.isArray(parsed.users) && parsed.users.length
    ? parsed.users
    : structuredClone(INITIAL_DATA.users);
  state.players = Array.isArray(parsed.players)
    ? parsed.players
    : structuredClone(INITIAL_DATA.players);
  state.standings = Array.isArray(parsed.standings)
    ? parsed.standings
    : structuredClone(INITIAL_DATA.standings);
}

async function loadState() {
  const client = getSupabaseClient();

  if (client) {
    const { data, error } = await client
      .from("club_state")
      .select("payload")
      .eq("id", "main")
      .single();

    if (!error && data?.payload && Object.keys(data.payload).length > 0) {
      hydrateStateFromPayload(data.payload);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data.payload));
      return;
    }
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      hydrateStateFromPayload(JSON.parse(raw));
      return;
    }
  } catch (_) {}

  hydrateStateFromPayload(INITIAL_DATA);
  await saveState();
}

async function saveState() {
  const payload = {
    users: state.users,
    players: state.players,
    standings: state.standings
  };

  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));

  const client = getSupabaseClient();
  if (client) {
    const { error } = await client
      .from("club_state")
      .upsert({ id: "main", payload, updated_at: new Date().toISOString() });

    if (error && typeof showToast === "function") {
      showToast("Guardado local; revisá la conexión con la nube");
    }
  }
}

function subscribeToClubState() {
  const client = getSupabaseClient();
  if (!client || realtimeChannel) return;

  realtimeChannel = client
    .channel("club-state-live")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "club_state",
        filter: "id=eq.main"
      },
      (change) => {
        const nextPayload = change?.new?.payload;
        if (!nextPayload || Object.keys(nextPayload).length === 0) return;

        hydrateStateFromPayload(nextPayload);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextPayload));

        if (typeof renderPlayers === "function") renderPlayers();
        if (typeof renderStandings === "function") renderStandings();
        if (state.currentUser?.role === "SYSADMIN" && typeof renderUsers === "function") {
          renderUsers();
        }
      }
    )
    .subscribe();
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