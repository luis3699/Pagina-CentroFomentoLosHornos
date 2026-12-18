function switchRoleTab(tab) {
  document.querySelectorAll(".role-tab").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.roleTab === tab);
  });
  document.getElementById("login-authority-form").classList.toggle("active", tab === "authority");
  document.getElementById("login-sysadmin-form").classList.toggle("active", tab === "sysadmin");
  document.getElementById("player-lookup-form").classList.toggle("active", tab === "player");
}

function handleRoleLogin(e, mode) {
  e.preventDefault();
  const email = (
    mode === "sysadmin"
      ? document.getElementById("sysadmin-email").value
      : document.getElementById("auth-email").value
  ).trim().toLowerCase();

  const password = (
    mode === "sysadmin"
      ? document.getElementById("sysadmin-password").value
      : document.getElementById("auth-password").value
  ).trim();

  const found = state.users.find(
    (u) => u.email.toLowerCase() === email && u.password === password && u.active !== false
  );

  if (!found) {
    showToast("Credenciales inválidas");
    return;
  }

  if (mode === "sysadmin" && found.role !== "SYSADMIN") {
    showToast("Esa cuenta no tiene permisos de Administrador del Sistema");
    return;
  }

  if (mode === "authority" && found.role === "SYSADMIN") {
    showToast("Ingresá desde la pestaña Admin Sistema");
    return;
  }

  state.currentUser = found;
  enterApp();
}

function enterApp() {
  document.getElementById("landing-screen").classList.add("hidden");
  document.getElementById("app-shell").classList.remove("hidden");

  const roleNames = {
    SYSADMIN: "Administrador del Sistema",
    AUTHORITY: "Autoridades",
    COORDINATOR: "Coordinación"
  };

  document.getElementById("session-badge").textContent =
    `${state.currentUser.name} • ${roleNames[state.currentUser.role] || state.currentUser.role}`;

  const isSysAdmin = state.currentUser.role === "SYSADMIN";
  document.getElementById("nav-users-btn").classList.toggle("hidden", !isSysAdmin);

  populateCategoryFilter();
  renderPlayers();
  renderStandings();
  if (isSysAdmin) renderUsers();
  switchSection("padron");
}

function logout() {
  state.currentUser = null;
  document.getElementById("app-shell").classList.add("hidden");
  document.getElementById("landing-screen").classList.remove("hidden");
}

function switchSection(sectionName) {
  if (sectionName === "users" && state.currentUser?.role !== "SYSADMIN") {
    showToast("Acceso restringido al Administrador del Sistema");
    return;
  }

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.section === sectionName);
  });

  document.querySelectorAll(".app-section").forEach((sec) => {
    sec.classList.toggle("active", sec.id === `section-${sectionName}`);
  });

  if (sectionName === "users") renderUsers();
}

function handlePlayerLookup(e) {
  e.preventDefault();
  const dni = document.getElementById("lookup-dni").value.trim();
  const player = state.players.find((p) => String(p.dni) === dni);
  const box = document.getElementById("player-lookup-result");

  if (!player) {
    box.innerHTML = `<div class="lookup-card"><span class="badge badge-danger">No encontrado</span> No hay ningún jugador registrado con el DNI <strong>${dni}</strong>.</div>`;
    return;
  }

  box.innerHTML = renderPlayerLookupCard(player);
}

window.onload = async () => {
  await loadState();
  subscribeToClubState();
};
async function importPrimeraSquad() {
  const rawPrimera = [
    ["46111580", "Ignacio Catena", "Primera División"],
    ["39097164", "Franco Nahuel Pampillon", "Primera División"],
    ["45811714", "Agustin Alejandro Granito", "Primera División"],
    ["45396624", "Javier Alexis Melo", "Primera División"],
    ["46908584", "Agustin Martinez Barreto", "Primera División"],
    ["39335861", "Facundo Moron", "Primera División"],
    ["42906038", "Franco Nicolas Basile", "Primera División"],
    ["38605485", "Damian Alberto Hoggan", "Primera División"],
    ["46111778", "Francisco Bogani", "Primera División"],
    ["47674847", "Joaquin Castillo Alu", "Primera División"],
    ["38454059", "Emiliano Portells", "Primera División"],
    ["44858337", "Octavio Gil", "Primera División"],
    ["38665657", "Valentin Perez", "Primera División"],
    ["41310844", "Lucas Ezequiel Garcia", "Primera División"],
    ["44723864", "Juan Martin Barrio", "Primera División"],
    ["44043913", "Thomas Comas", "Primera División"],
    ["48380296", "Agustin Orellano", "Primera División"],
    ["45130540", "Valentin Bontempi", "Primera División"],
    ["41850645", "Rodrigo Garcia Catena", "Primera División"],
    ["37229347", "Patricio Leonel Mormann", "Primera División"],
    ["46827485", "Ismael Valentino Ferrari", "Primera División"],
    ["41670660", "Joaquin Gonzalez Balducchi", "Primera División"],
    ["45356248", "Bruno Misuraca", "Primera División"],
    ["47674806", "Bautista Ramon Ibarguren", "Primera División"],
    ["43471707", "Matias Villalon", "Primera División"],
    ["38553700", "Jose Senese", "Primera División"],
    ["42042603", "Facundo Bacci", "Primera División"],
    ["46434665", "Pablo Thomas Eleta", "Primera División"],
    ["47796803", "Facundo Beret", "Primera División"],
    ["45917862", "Emiliano Gaston Cortez Augot", "Primera División"],
    ["41851441", "Lautaro Joel Odoguardi", "Primera División"],
    ["45907175", "Santiago Nicolas Diaz", "Primera División"],
    ["42881904", "Franco Matias Mastrocesare", "Primera División"],
    ["45200846", "Joaquin Sebastian Aguirre", "Primera División"],
    ["35611054", "Gabriel Alejandro Recavarren", "Primera División"],
    ["39552196", "Diego Hernan Patarrie", "Primera División"],
    ["39150726", "Ramiro Pascuet", "Primera División"],
    ["44044789", "Federico Damian Moisello", "Primera División"]
  ];

  const categoryPriority = {
    "Primera División": 1,
    "Reserva": 2,
    "4ta División": 3,
    "5ta División": 4,
    "6ta División": 5,
    "7ma División": 6,
    "8va División": 7,
    "9na División": 8,
    "Infantiles": 9
  };

  const defaultQuotas = Object.fromEntries(ALL_MONTHS.map((ym) => [ym, "PENDING"]));
  const byDni = new Map();

  state.players.forEach((p) => {
    const cleanDni = String(p.dni || "").trim();
    if (cleanDni) byDni.set(cleanDni, p);
  });

  let added = 0;
  let promoted = 0;

  rawPrimera.forEach(([dni, name, category], idx) => {
    const cleanDni = String(dni).trim();
    if (!cleanDni) return;

    const existing = byDni.get(cleanDni);
    if (existing) {
      const currentRank = categoryPriority[existing.category] ?? 99;
      const newRank = categoryPriority[category] ?? 99;
      if (newRank < currentRank) {
        existing.category = category;
        promoted++;
      }
      return;
    }

    const newPlayer = {
      id: `p-${Date.now()}-${idx}`,
      name,
      dni: cleanDni,
      category,
      scholarship: false,
      medicalFit: true,
      quotas: { ...defaultQuotas },
      injuries: []
    };

    state.players.push(newPlayer);
    byDni.set(cleanDni, newPlayer);
    added++;
  });

  if (added > 0 || promoted > 0) {
    if (typeof renderPlayers === "function") renderPlayers();
    await saveState();
  }
  if (typeof showToast === "function") {
    showToast(`Primera: ${added} nuevos, ${promoted} actualizados a 1ra División`);
  }
}
