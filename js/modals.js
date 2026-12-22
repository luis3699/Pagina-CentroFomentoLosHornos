function openModal(html) {
  document.getElementById("modal-content").innerHTML = html;
  document.getElementById("modal-backdrop").classList.remove("hidden");
}

function closeModal() {
  document.getElementById("modal-backdrop").classList.add("hidden");
  document.getElementById("modal-content").innerHTML = "";
}

function closeModalOnBackdrop(e) {
  if (e.target.id === "modal-backdrop") closeModal();
}

/* --- JUGADORES --- */
function openPlayerModal(playerId = null) {
  const player = playerId ? state.players.find((p) => p.id === playerId) : null;
  const title = player ? "Editar Jugador" : "Nuevo Jugador";
  const catOptions = CATEGORIES_ORDER.map(
    (c) => `<option value="${c}" ${player?.category === c ? "selected" : ""}>${c}</option>`
  ).join("");

  openModal(`
    <div class="modal-header">
      <h3>${title}</h3>
      <button type="button" class="close-btn" onclick="closeModal()">×</button>
    </div>
    <form onsubmit="savePlayer(event, '${player?.id || ""}')">
      <div class="form-grid-2">
        <div class="form-group">
          <label>Nombre y Apellido</label>
          <input id="p-name" type="text" value="${player?.name || ""}" required />
        </div>
        <div class="form-group">
          <label>DNI</label>
          <input id="p-dni" type="text" value="${player?.dni || ""}" required />
        </div>
      </div>
      <div class="form-grid-2">
        <div class="form-group">
          <label>Categoría</label>
          <select id="p-category">${catOptions}</select>
        </div>
        <div class="form-group">
          <label>Beca Deportiva</label>
          <select id="p-scholarship">
            <option value="false" ${!player?.scholarship ? "selected" : ""}>No becado</option>
            <option value="true" ${player?.scholarship ? "selected" : ""}>Becado (habilitado sin cuota)</option>
          </select>
        </div>
      </div>
      <div class="actions-row" style="justify-content:flex-end;margin-top:12px;">
        <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
        <button type="submit" class="btn btn-primary">Guardar</button>
      </div>
    </form>
  `);
}

function savePlayer(e, playerId) {
  e.preventDefault();
  const name = document.getElementById("p-name").value.trim();
  const dni = document.getElementById("p-dni").value.trim();
  const category = document.getElementById("p-category").value;
  const scholarship = document.getElementById("p-scholarship").value === "true";

  if (playerId) {
    const p = state.players.find((item) => item.id === playerId);
    if (!p) return;
    p.name = name;
    p.dni = dni;
    p.category = category;
    p.scholarship = scholarship;
    showToast("Jugador actualizado");
  } else {
    const activeYear = getActiveSeasonYear();
    const quotas = {};
    buildSeasonMonths(activeYear).forEach((m) => (quotas[m] = "PENDING"));
    state.players.unshift({
      id: "p-" + Date.now(),
      name,
      dni,
      category,
      scholarship,
      medicalFit: true,
      quotasByYear: { [activeYear]: { ...quotas } },
      quotas,
      injuries: []
    });
    showToast("Jugador agregado al padrón");
  }

  saveState();
  renderPlayers();
  closeModal();
}

function deletePlayer(playerId) {
  if (!confirm("¿Seguro que querés eliminar a este jugador?")) return;
  state.players = state.players.filter((p) => p.id !== playerId);
  saveState();
  renderPlayers();
  showToast("Jugador eliminado");
}

function toggleScholarship(playerId) {
  const p = state.players.find((item) => item.id === playerId);
  if (!p) return;
  p.scholarship = !p.scholarship;
  saveState();
  renderPlayers();
  showToast(p.scholarship ? `${p.name} ahora está BECADO` : `Se quitó la beca a ${p.name}`);
}

/* --- CUOTAS --- */
function payOldestQuota(playerId) {
  const p = state.players.find((item) => item.id === playerId);
  if (!p || p.scholarship) return;
  const pending = getPendingMonths(p);
  if (!pending.length) {
    showToast("El jugador no tiene cuotas pendientes");
    return;
  }
  const oldest = pending[0];
  const activeYear = getActiveSeasonYear();
  if (!p.quotasByYear || typeof p.quotasByYear !== "object") p.quotasByYear = {};
  if (!p.quotasByYear[activeYear]) p.quotasByYear[activeYear] = { ...(p.quotas || {}) };
  p.quotasByYear[activeYear][oldest] = "PAID";
  p.quotas = p.quotasByYear[activeYear];
  saveState();
  renderPlayers();
  showToast(`Cuota de ${getMonthLabel(oldest)} registrada para ${p.name}`);
}

let tempQuotasDraft = {};

function openMultiQuotasModal(playerId) {
  const p = state.players.find((item) => item.id === playerId);
  if (!p) return;
  const activeYear = getActiveSeasonYear();
  const seasonMonths = buildSeasonMonths(activeYear);
  const currentQuotas = p.quotasByYear?.[activeYear] || p.quotas || {};
  tempQuotasDraft = { ...currentQuotas };

  const cycleMap = {
    PENDING: "PAID",
    PAID: "NO_CONCURRIO",
    NO_CONCURRIO: "PENDING"
  };

  const labelMap = {
    PAID: "✓ Pagada (clic para No concurrió)",
    NO_CONCURRIO: "No concurrió (clic para Pendiente)",
    PENDING: "Pendiente (clic para Pagada)"
  };

  const buttonsHtml = seasonMonths.map((ym) => {
    const label = getMonthLabel(ym);
    if (isMonthInjured(p, ym)) {
      return `
        <button type="button" class="month-toggle-btn m-exempt" disabled>
          <strong>${label} ${activeYear}</strong>
          <span>Exento por lesión</span>
        </button>
      `;
    }
    const st = tempQuotasDraft[ym] || "PENDING";
    return `
      <button type="button" id="mbtn-${ym}" class="month-toggle-btn state-${st}"
        onclick="cycleDraftMonth('${ym}', '${cycleMap[st]}')">
        <strong>${label} ${activeYear}</strong>
        <span id="mlbl-${ym}">${labelMap[st]}</span>
      </button>
    `;
  }).join("");

  openModal(`
    <div class="modal-header">
      <h3>Múltiples Cuotas — ${p.name}</h3>
      <button type="button" class="close-btn" onclick="closeModal()">×</button>
    </div>
    <p class="muted">Podés marcar o desmarcar pagos y registrar <strong>No concurrió</strong> en cada mes.</p>
    <div class="multi-months-grid">${buttonsHtml}</div>
    <div class="actions-row" style="justify-content:flex-end;">
      <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
      <button type="button" class="btn btn-primary" onclick="saveMultiQuotas('${p.id}')">Guardar Cambios</button>
    </div>
  `);
}

function cycleDraftMonth(ym, nextState) {
  tempQuotasDraft[ym] = nextState;
  const cycleMap = { PENDING: "PAID", PAID: "NO_CONCURRIO", NO_CONCURRIO: "PENDING" };
  const labelMap = {
    PAID: "✓ Pagada (clic para No concurrió)",
    NO_CONCURRIO: "No concurrió (clic para Pendiente)",
    PENDING: "Pendiente (clic para Pagada)"
  };
  const btn = document.getElementById(`mbtn-${ym}`);
  const lbl = document.getElementById(`mlbl-${ym}`);
  btn.className = `month-toggle-btn state-${nextState}`;
  btn.setAttribute("onclick", `cycleDraftMonth('${ym}', '${cycleMap[nextState]}')`);
  lbl.textContent = labelMap[nextState];
}

function saveMultiQuotas(playerId) {
  const p = state.players.find((item) => item.id === playerId);
  if (!p) return;
  const activeYear = getActiveSeasonYear();
  if (!p.quotasByYear || typeof p.quotasByYear !== "object") p.quotasByYear = {};
  p.quotasByYear[activeYear] = { ...tempQuotasDraft };
  p.quotas = p.quotasByYear[activeYear];
  saveState();
  renderPlayers();
  closeModal();
  showToast(`Cuotas actualizadas para ${p.name}`);
}

/* --- LESIONES (MÚLTIPLES, ALTA MÉDICA Y BORRADO) --- */
function openInjuriesModal(playerId) {
  const p = state.players.find((item) => item.id === playerId);
  if (!p) return;
  if (!Array.isArray(p.injuries)) p.injuries = [];

  const listHtml = p.injuries.length
    ? p.injuries.map((inj) => `
        <div class="injury-item">
          <div>
            <strong>${inj.type}</strong><br>
            <span class="muted">Inicio: ${inj.startDate || "—"} • Alta: ${inj.dischargeDate || "En recuperación"}</span>
          </div>
          <div class="actions-row">
            ${!inj.dischargeDate ? `<button type="button" class="btn btn-secondary btn-sm" onclick="setDischargeDate('${p.id}', '${inj.id}')">Dar Alta</button>` : ""}
            <button type="button" class="btn btn-danger btn-sm" onclick="deleteInjury('${p.id}', '${inj.id}')">Borrar</button>
          </div>
        </div>
      `).join("")
    : `<p class="muted">No hay lesiones registradas para este jugador.</p>`;

  openModal(`
    <div class="modal-header">
      <h3>Historial de Lesiones — ${p.name}</h3>
      <button type="button" class="close-btn" onclick="closeModal()">×</button>
    </div>

    <div style="margin-bottom:16px;">${listHtml}</div>

    <form onsubmit="addInjury(event, '${p.id}')">
      <div class="form-group">
        <label>Tipo o detalle de lesión</label>
        <input id="inj-type" type="text" placeholder="Ej: Desgarro isquiotibial" required />
      </div>
      <div class="form-grid-2">
        <div class="form-group">
          <label>Fecha de inicio</label>
          <input id="inj-start" type="date" required />
        </div>
        <div class="form-group">
          <label>Fecha de alta médica (opcional)</label>
          <input id="inj-discharge" type="date" />
        </div>
      </div>
      <button type="submit" class="btn btn-primary btn-full">Agregar Lesión</button>
    </form>
  `);
}

function addInjury(e, playerId) {
  e.preventDefault();
  const p = state.players.find((item) => item.id === playerId);
  if (!p) return;
  const type = document.getElementById("inj-type").value.trim();
  const startDate = document.getElementById("inj-start").value;
  const dischargeDate = document.getElementById("inj-discharge").value || "";

  p.injuries.push({
    id: "inj-" + Date.now(),
    type,
    startDate,
    dischargeDate
  });
  saveState();
  renderPlayers();
  openInjuriesModal(playerId);
  showToast("Lesión registrada");
}

function setDischargeDate(playerId, injuryId) {
  const dateVal = prompt("Ingresá la fecha de alta médica (AAAA-MM-DD):", new Date().toISOString().slice(0, 10));
  if (!dateVal) return;
  const p = state.players.find((item) => item.id === playerId);
  const inj = p?.injuries?.find((i) => i.id === injuryId);
  if (!inj) return;
  inj.dischargeDate = dateVal.trim();
  saveState();
  renderPlayers();
  openInjuriesModal(playerId);
  showToast("Alta médica registrada");
}

function deleteInjury(playerId, injuryId) {
  const p = state.players.find((item) => item.id === playerId);
  if (!p) return;
  p.injuries = (p.injuries || []).filter((i) => i.id !== injuryId);
  saveState();
  renderPlayers();
  openInjuriesModal(playerId);
  showToast("Lesión eliminada");
}

/* --- EXPORTAR HABILITADOS PDF POR CATEGORÍA --- */
function openPdfModal() {
  const options = CATEGORIES_ORDER.map((c) => `<option value="${c}">${c}</option>`).join("");
  openModal(`
    <div class="modal-header">
      <h3>Exportar Jugadores Habilitados (PDF)</h3>
      <button type="button" class="close-btn" onclick="closeModal()">×</button>
    </div>
    <form onsubmit="downloadEnabledPdf(event)">
      <div class="form-group">
        <label>Seleccioná categoría</label>
        <select id="pdf-category">
          <option value="ALL">Todas las categorías</option>
          ${options}
        </select>
      </div>
      <div class="actions-row" style="justify-content:flex-end;margin-top:14px;">
        <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
        <button type="submit" class="btn btn-primary">Descargar PDF</button>
      </div>
    </form>
  `);
}

function downloadEnabledPdf(e) {
  e.preventDefault();
  const selectedCat = document.getElementById("pdf-category").value;
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  doc.setFillColor(11, 44, 93);
  doc.rect(0, 0, 210, 26, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text("Centro Fomento Los Hornos — Jugadores Habilitados", 14, 16);

  doc.setTextColor(16, 32, 56);
  doc.setFontSize(10);
  let y = 34;

  const cats = selectedCat === "ALL" ? CATEGORIES_ORDER : [selectedCat];
  let exportedCount = 0;

  cats.forEach((cat) => {
    const list = sortPlayersByLastNameAZ(
      state.players.filter((p) => p.category === cat && isPlayerEnabled(p))
    );
    if (!list.length) return;
    exportedCount += list.length;

    if (y > 240) {
      doc.addPage();
      y = 20;
    }

    doc.setFontSize(11);
    doc.text(`Categoría: ${cat} (${list.length})`, 14, y);
    y += 4;

    doc.autoTable({
      startY: y,
      head: [["Jugador", "DNI", "Condición"]],
      body: list.map((p) => [p.name, p.dni, p.scholarship ? "Becado" : "Habilitado"]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [18, 72, 150] }
    });

    y = doc.lastAutoTable.finalY + 10;
  });

  if (exportedCount === 0) {
    doc.text("No hay jugadores habilitados para la selección indicada.", 14, y);
  }

  const fileSlug = selectedCat === "ALL" ? "todas_las_categorias" : selectedCat.toLowerCase().replace(/\s+/g, "_");
  doc.save(`habilitados_cflh_${fileSlug}.pdf`);
  closeModal();
  showToast("PDF generado y descargado");
}

/* --- GESTIÓN DE USUARIOS (SOLO ADMIN SISTEMA) --- */
function openUserModal(userId = null) {
  if (state.currentUser?.role !== "SYSADMIN") {
    showToast("Solo el Administrador del Sistema puede gestionar usuarios");
    return;
  }

  const user = userId ? state.users.find((u) => u.id === userId) : null;

  openModal(`
    <div class="modal-header">
      <h3>${user ? "Editar Usuario" : "Nuevo Usuario"}</h3>
      <button type="button" class="close-btn" onclick="closeModal()">×</button>
    </div>
    <form onsubmit="saveUser(event, '${user?.id || ""}')">
      <div class="form-group">
        <label>Nombre completo</label>
        <input id="u-name" type="text" value="${user?.name || ""}" required />
      </div>
      <div class="form-group">
        <label>Correo electrónico</label>
        <input id="u-email" type="email" value="${user?.email || ""}" required />
      </div>
      <div class="form-grid-2">
        <div class="form-group">
          <label>Rol</label>
          <select id="u-role">
            <option value="COORDINATOR" ${user?.role === "COORDINATOR" ? "selected" : ""}>Coordinación</option>
            <option value="AUTHORITY" ${user?.role === "AUTHORITY" ? "selected" : ""}>Autoridades</option>
          </select>
        </div>
        <div class="form-group">
          <label>Contraseña</label>
          <input id="u-password" type="text" value="${user?.password || ""}" placeholder="Clave de acceso" required />
        </div>
      </div>
      <div class="actions-row" style="justify-content:flex-end;margin-top:12px;">
        <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
        <button type="submit" class="btn btn-primary">Guardar Usuario</button>
      </div>
    </form>
  `);
}

function saveUser(e, userId) {
  e.preventDefault();
  if (state.currentUser?.role !== "SYSADMIN") return;

  const name = document.getElementById("u-name").value.trim();
  const email = document.getElementById("u-email").value.trim().toLowerCase();
  const role = document.getElementById("u-role").value;
  const password = document.getElementById("u-password").value.trim();

  const duplicate = state.users.find((u) => u.email.toLowerCase() === email && u.id !== userId);
  if (duplicate) {
    showToast("Ya existe un usuario con ese correo");
    return;
  }

  if (userId) {
    const u = state.users.find((item) => item.id === userId);
    if (!u) return;
    u.name = name;
    u.email = email;
    u.role = role;
    u.password = password;
    showToast("Usuario actualizado");
  } else {
    state.users.push({
      id: "usr-" + Date.now(),
      name,
      email,
      role,
      password,
      active: true
    });
    showToast("Usuario creado correctamente");
  }

  saveState();
  renderUsers();
  closeModal();
}

function deleteUser(userId) {
  if (state.currentUser?.role !== "SYSADMIN") return;
  if (!confirm("¿Querés eliminar este usuario?")) return;
  state.users = state.users.filter((u) => u.id !== userId);
  saveState();
  renderUsers();
  showToast("Usuario eliminado");
}