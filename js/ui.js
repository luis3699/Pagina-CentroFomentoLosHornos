function showToast(message) {
  const el = document.getElementById("toast");
  el.textContent = message;
  el.classList.remove("hidden");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => el.classList.add("hidden"), 2800);
}

function populateCategoryFilter() {
  const select = document.getElementById("category-filter");
  const current = select.value;
  select.innerHTML = `<option value="ALL">Todas las categorías</option>` +
    CATEGORIES_ORDER.map((cat) => `<option value="${cat}">${cat}</option>`).join("");
  select.value = current || "ALL";
}

function renderKPIs() {
  const total = state.players.length;
  const enabled = state.players.filter(isPlayerEnabled).length;
  const scholarships = state.players.filter((p) => p.scholarship).length;
  const injured = state.players.filter(isCurrentlyInjured).length;
  const debtors = state.players.filter((p) => !isPlayerEnabled(p)).length;

  document.getElementById("kpi-container").innerHTML = `
    <div class="kpi-card"><div class="kpi-label">Total Jugadores</div><div class="kpi-value">${total}</div></div>
    <div class="kpi-card"><div class="kpi-label">Habilitados</div><div class="kpi-value">${enabled}</div></div>
    <div class="kpi-card"><div class="kpi-label">Becados</div><div class="kpi-value">${scholarships}</div></div>
    <div class="kpi-card"><div class="kpi-label">Lesionados Activos</div><div class="kpi-value">${injured}</div></div>
    <div class="kpi-card"><div class="kpi-label">Con Cuotas Pendientes</div><div class="kpi-value">${debtors}</div></div>
  `;
}
function getLastNameKey(player) {
  const cleanName = String(player?.name || "").trim().replace(/\s+/g, " ");
  if (!cleanName) return "";
  const parts = cleanName.split(" ");
  const lastName = parts[parts.length - 1];
  return `${lastName} ${cleanName}`;
}

function sortPlayersByLastNameAZ(playersList) {
  return [...playersList].sort((a, b) =>
    getLastNameKey(a).localeCompare(getLastNameKey(b), "es", { sensitivity: "base" })
  );
}

function renderPlayers() {
  renderKPIs();
  const q = (document.getElementById("search-input").value || "").trim().toLowerCase();
  const cat = document.getElementById("category-filter").value;
  const status = document.getElementById("status-filter").value;

  const filtered = state.players.filter((p) => {
    const matchText = !q || p.name.toLowerCase().includes(q) || String(p.dni).includes(q);
    const matchCat = cat === "ALL" || p.category === cat;
    let matchStatus = true;
    if (status === "HABILITADO") matchStatus = isPlayerEnabled(p);
    if (status === "BECADO") matchStatus = Boolean(p.scholarship);
    if (status === "LESIONADO") matchStatus = isCurrentlyInjured(p);
    if (status === "MOROSO") matchStatus = !isPlayerEnabled(p);
    return matchText && matchCat && matchStatus;
  });

  const sorted = sortPlayersByLastNameAZ(filtered);

  const tbody = document.getElementById("players-tbody");
  if (!sorted.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="muted">No se encontraron jugadores con los filtros actuales.</td></tr>`;
    return;
  }

  tbody.innerHTML = sorted.map((p) => {
    const st = getPlayerSummaryStatus(p);
    const pills = ALL_MONTHS.map((ym) => {
      const eff = getEffectiveMonthStatus(p, ym);
      if (p.scholarship) {
        return `<span class="m-pill m-exempt" title="${MONTH_LABELS[ym]}: Becado">${MONTH_LABELS[ym]}: Bec</span>`;
      }
      if (eff === "INJURY_EXEMPT") {
        return `<span class="m-pill m-exempt" title="${MONTH_LABELS[ym]}: Exento por lesión">${MONTH_LABELS[ym]}: Les</span>`;
      }
      if (eff === "PAID") {
        return `<span class="m-pill m-paid" title="${MONTH_LABELS[ym]}: Pagada">${MONTH_LABELS[ym]}: ✓</span>`;
      }
      if (eff === "NO_CONCURRIO") {
        return `<span class="m-pill m-noconcurrio" title="${MONTH_LABELS[ym]}: No concurrió">${MONTH_LABELS[ym]}: NC</span>`;
      }
      return `<span class="m-pill m-pending" title="${MONTH_LABELS[ym]}: Pendiente">${MONTH_LABELS[ym]}: —</span>`;
    }).join("");

    const injCount = Array.isArray(p.injuries) ? p.injuries.length : 0;

    return `
      <tr>
        <td><strong>${p.name}</strong><br><span class="muted">DNI ${p.dni}</span></td>
        <td>${p.category}</td>
        <td><span class="badge ${st.cls}">${st.label}</span></td>
        <td><div class="month-pills">${pills}</div></td>
        <td>${injCount ? `<span class="badge badge-warn">${injCount} lesión(es)</span>` : `<span class="muted">Sin registro</span>`}</td>
        <td>
          <div class="actions-row">
            <button type="button" class="btn btn-primary btn-sm" onclick="payOldestQuota('${p.id}')" ${p.scholarship ? "disabled" : ""}>Registrar Cuota</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="openMultiQuotasModal('${p.id}')">Múltiples Cuotas</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="toggleScholarship('${p.id}')">${p.scholarship ? "Quitar Beca" : "Becar"}</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="openInjuriesModal('${p.id}')">Lesiones</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="openPlayerModal('${p.id}')">Editar</button>
            <button type="button" class="btn btn-danger btn-sm" onclick="deletePlayer('${p.id}')">Borrar</button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

function renderStandings() {
  const tbody = document.getElementById("standings-tbody");
  tbody.innerHTML = state.standings.map((row) => `
    <tr>
      <td><strong>${row.pos}</strong></td>
      <td>${row.club}</td>
      <td><strong>${row.pts}</strong></td>
      <td>${row.pj}</td>
      <td>${row.pg}</td>
      <td>${row.pe}</td>
      <td>${row.pp}</td>
      <td>${row.dif > 0 ? `+${row.dif}` : row.dif}</td>
    </tr>
  `).join("");
}

function renderUsers() {
  const tbody = document.getElementById("users-tbody");
  const managedUsers = state.users.filter((u) => u.role === "AUTHORITY" || u.role === "COORDINATOR");

  if (!managedUsers.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="muted">Aún no hay usuarios de Autoridades o Coordinación creados.</td></tr>`;
    return;
  }

  const roleLabels = {
    AUTHORITY: "Autoridades",
    COORDINATOR: "Coordinación"
  };

  tbody.innerHTML = managedUsers.map((u) => `
    <tr>
      <td><strong>${u.name}</strong></td>
      <td>${u.email}</td>
      <td><span class="badge badge-info">${roleLabels[u.role] || u.role}</span></td>
      <td><span class="badge ${u.active ? "badge-ok" : "badge-danger"}">${u.active ? "Activo" : "Inactivo"}</span></td>
      <td>
        <div class="actions-row">
          <button type="button" class="btn btn-secondary btn-sm" onclick="openUserModal('${u.id}')">Editar</button>
          <button type="button" class="btn btn-danger btn-sm" onclick="deleteUser('${u.id}')">Eliminar</button>
        </div>
      </td>
    </tr>
  `).join("");
}

function renderPlayerLookupCard(player) {
  const st = getPlayerSummaryStatus(player);
  const enabled = isPlayerEnabled(player);
  return `
    <div class="lookup-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
        <strong>${player.name} (DNI ${player.dni})</strong>
        <span class="badge ${st.cls}">${st.label}</span>
      </div>
      <p class="muted">Categoría: <strong>${player.category}</strong></p>
      <p style="margin-top:8px;">
        Condición deportiva: <strong>${enabled ? "HABILITADO PARA JUGAR" : "NO HABILITADO (cuotas pendientes)"}</strong>
      </p>
    </div>
  `;
}