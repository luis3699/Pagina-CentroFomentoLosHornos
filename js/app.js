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

async function importBrandsenSquads() {
  const rawSquads = [
    // --- 3RA DIVISIÓN ("Reserva") ---
    ["43655931", "Joaquin Bacci", "Reserva"],
    ["44922060", "German Juan Ramos Gorostegui", "Reserva"],
    ["45356248", "Bruno Misuraca", "Reserva"],
    ["47674806", "Bautista Ramon Ibarguren", "Reserva"],
    ["43471707", "Matias Villalon", "Reserva"],
    ["38553700", "Jose Senese", "Reserva"],
    ["42042603", "Facundo Bacci", "Reserva"],
    ["46738447", "Bautista Echague", "Reserva"],
    ["46434665", "Pablo Thomas Eleta", "Reserva"],
    ["46182036", "Alberto Alejandro Villa", "Reserva"],
    ["47796803", "Facundo Beret", "Reserva"],
    ["47788650", "Gian Luca Giampieri", "Reserva"],
    ["45200723", "Santino Giampieri", "Reserva"],
    ["48511317", "Juan Cruz Acosta", "Reserva"],
    ["42648581", "Lucas Martin Varela", "Reserva"],
    ["47310700", "Nicolas Sesanego", "Reserva"],
    ["41927444", "Luis Joaquin Buceta", "Reserva"],
    ["46415587", "Geronimo Giampieri", "Reserva"],
    ["46415248", "Juan Pedro Carmelini", "Reserva"],
    ["45917862", "Emiliano Gaston Cortez Augot", "Reserva"],
    ["47310862", "Tobias Martinez Garcia", "Reserva"],
    ["47743002", "Juan Bautista Colaianni", "Reserva"],
    ["48024470", "Benjamin Emiliano Palumbo", "Reserva"],
    ["44044789", "Federico Damian Moisello", "Reserva"],
    ["46111580", "Ignacio Catena", "Reserva"],
    ["45811714", "Agustin Alejandro Granito", "Reserva"],
    ["46908584", "Agustin Martinez Barreto", "Reserva"],
    ["45395405", "Nicolas Acosta Fernandez", "Reserva"],
    ["46111778", "Francisco Bogani", "Reserva"],
    ["47674847", "Joaquin Castillo Alu", "Reserva"],
    ["44858337", "Octavio Gil", "Reserva"],
    ["44723864", "Juan Martin Barrio", "Reserva"],
    ["48024534", "Felipe Rotondo", "Reserva"],
    ["47730159", "Denis Nahuel Da Silva", "Reserva"],
    ["48578692", "Marcos Gauna", "Reserva"],
    ["43738323", "Leandro Nicolas Correa", "Reserva"],
    ["46827485", "Ismael Valentino Ferrari", "Reserva"],
    ["45907175", "Santiago Nicolas Diaz", "Reserva"],

    // --- 4TA DIVISIÓN ("4ta División") ---
    ["49802654", "Roman Blas Kiss", "4ta División"],
    ["48094531", "Juan Pedro Rodriguez", "4ta División"],
    ["49426129", "Juan Cruz Rodriguez", "4ta División"],
    ["49670678", "Valentino Mateo Amado", "4ta División"],
    ["48303150", "Tomas Villalon", "4ta División"],
    ["48177461", "Francisco Agustin Zabala", "4ta División"],
    ["48988905", "Luca Gabriel Rojas", "4ta División"],
    ["48224204", "Camilo Gomez Soengas", "4ta División"],
    ["49833532", "Benjamin Attili", "4ta División"],
    ["48922146", "Felipe Bruno", "4ta División"],
    ["49528707", "Matias Nicolas Rodriguez", "4ta División"],
    ["48168977", "Joaquin Eguia", "4ta División"],
    ["48836985", "Juan Carlos Baez Leiva", "4ta División"],
    ["50075309", "Santiago Colaianni", "4ta División"],
    ["95588348", "Brandon Stiven Bernal Calderon", "4ta División"],
    ["48224267", "Joaquin Demarco", "4ta División"],
    ["48380283", "Felipe Salamunich", "4ta División"],
    ["48942868", "Gonzalo Ariel Cappiello", "4ta División"],
    ["47788621", "Juan Pablo Costa", "4ta División"],
    ["48377027", "Thiago Ezequiel Franca Pastor", "4ta División"],
    ["47858122", "Bruno Nicolas Cabillon", "4ta División"],
    ["49160565", "Emiliano Velasco", "4ta División"],
    ["47954993", "Ciro Laureano Ramos", "4ta División"],
    ["47881378", "Felipe Vega", "4ta División"],
    ["48177451", "Lucas Gago", "4ta División"],
    ["48988914", "Mateo Tomas Fuentes", "4ta División"],
    ["48303395", "Bautista Stancik", "4ta División"],
    ["47746189", "Nicolas Belharch", "4ta División"],
    ["49354726", "Valentino Giani", "4ta División"],
    ["49354514", "Bautista Postiglione", "4ta División"],
    ["50098823", "Simon Beinhorn", "4ta División"],
    ["48380296", "Agustin Orellano", "4ta División"],
    ["47674986", "Ivo Pekaroff", "4ta División"],
    ["48303209", "Thiago Attili", "4ta División"],
    ["49172820", "Lautaro Pocai", "4ta División"],

    // --- 5TA DIVISIÓN ("5ta División") ---
    ["50497279", "Joaquin Alejandro Colman", "5ta División"],
    ["49425709", "Ivan Laureano Dominguez", "5ta División"],
    ["49252561", "Leon Uriel Lucero", "5ta División"],
    ["49249781", "Valentino Arigoni", "5ta División"],
    ["49670615", "Ramiro Saullo Ferrari", "5ta División"],
    ["49306748", "Nicolas Sosa Vazquez", "5ta División"],
    ["49306737", "Maximo Alonso", "5ta División"],
    ["49306766", "Matias Manuel Alonso", "5ta División"],
    ["49249685", "Tomas Verza Persico", "5ta División"],
    ["50849291", "Siro Benjamin Randazzo", "5ta División"],
    ["49604908", "Benjamin Federico Carrique", "5ta División"],
    ["49678048", "Lautaro Erramuspe Loureiro", "5ta División"],
    ["49605618", "Joaquin Ybarra", "5ta División"],
    ["49313997", "Juan Sebastian Riquelme", "5ta División"],
    ["51054018", "Maximo Canepa", "5ta División"],
    ["50971306", "Lautaro Ezequiel Simonelli", "5ta División"],
    ["50152114", "Geronimo Nahuel Korobka", "5ta División"],
    ["50960901", "Santino Denti", "5ta División"],
    ["50851845", "Benicio Villa", "5ta División"],
    ["49829837", "Francesco Alarcia", "5ta División"],
    ["49160993", "Leonel Martin Arguello", "5ta División"],
    ["49354850", "Matias Valentin Eleta", "5ta División"],
    ["50027550", "Tomas Emir Delle Ville", "5ta División"],
    ["50365945", "Benjamin Luciano Ortiz", "5ta División"],
    ["49674894", "Santino Barrera", "5ta División"],
    ["49678227", "Joaquin De La Fuente", "5ta División"],
    ["50783238", "Juan Ignacio Carretero", "5ta División"],
    ["50721853", "Isaias Uriel Gallardo", "5ta División"],
    ["51495550", "Federico Luques", "5ta División"],
    ["49408902", "Joaquin Bautista Ortega Rusconi", "5ta División"],
    ["49354963", "Bautista Gabriel Gonzalez", "5ta División"]
  ];

  const existingDnis = new Set(state.players.map((p) => String(p.dni).trim()));
  const defaultQuotas = Object.fromEntries(ALL_MONTHS.map((ym) => [ym, "PENDING"]));
  let added = 0;

  rawSquads.forEach(([dni, name, category], idx) => {
    const cleanDni = String(dni).trim();
    if (!cleanDni || existingDnis.has(cleanDni)) return;
    existingDnis.add(cleanDni);

    state.players.push({
      id: `p-${Date.now()}-${idx}`,
      name,
      dni: cleanDni,
      category,
      scholarship: false,
      medicalFit: true,
      quotas: { ...defaultQuotas },
      injuries: []
    });
    added++;
  });

  if (added > 0) {
    if (typeof renderPlayers === "function") renderPlayers();
    await saveState();
  }
  if (typeof showToast === "function") {
    showToast(`Se importaron ${added} jugadores nuevos`);
  }
}
```[cite: 17, 18, 19]

Una vez que subas `js/app.js` a GitHub y recargues con `Ctrl + Shift + R`, corré `await importBrandsenSquads()` en la consola y quedarán todos cargados y sincronizados en Supabase.
