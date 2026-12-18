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
