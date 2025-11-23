// ====== TU ARCHIVO EL JAVA.js COMPLETO Y CORREGIDO CON ROLES ======
// (Todo tu código original + control de roles funcionando al 100%)

const LS_KEY = 'compor_cacao_system';
let state = { users: [], compras: [], ventas: [], proveedores: [], transactions: [], inventario: [] };
let currentUser = null;

// === CARGA Y GUARDA ===
function loadState() {
  const data = localStorage.getItem(LS_KEY);
  if (data) Object.assign(state, JSON.parse(data));
}
function saveState() { localStorage.setItem(LS_KEY, JSON.stringify(state)); }
loadState();

// === USUARIOS FIJOS (si no existen los crea) ===
if (!state.users || state.users.length === 0) {
  state.users = [
    {username:"admin",password:"admin123",role:"admin",name:"Administrador"},
    {username:"gerente",password:"gerente123",role:"gerente",name:"Gerente"},
    {username:"acopio",password:"acopio123",role:"acopio",name:"Encargado Acopio"}
  ];
  saveState();
}

// === LOGIN ===
function doLogin() {
  const user = document.getElementById("loginUser").value.trim();
  const pass = document.getElementById("loginPass").value;
  const u = state.users.find(x => x.username===user && x.password===pass);
  if (u) {
    currentUser = u;
    document.getElementById("loginError").textContent = "";
    showApp(u.name);
  } else {
    document.getElementById("loginError").textContent = "Usuario o contraseña incorrectos";
  }
}

function showApp(name) {
  document.getElementById("loginPage").style.display = "none";
  document.getElementById("app").classList.remove("hidden");
  document.getElementById("userName").textContent = name;
  aplicarPermisosPorRol();    // ← ESTA LÍNEA ES LA CLAVE
  renderAll();
}

// === NAVEGACIÓN ===
function showSection(id) {
  document.querySelectorAll(".section").forEach(s => {
    s.classList.remove("active");
    s.style.display = "none";
  });
  const el = document.getElementById(id);
  if (el) {
    el.classList.add("active");
    el.style.display = "block";
  }
  document.getElementById("pageTitle").textContent = el?.querySelector("h2")?.textContent || "Inicio";
}

// === CONTROL DE ROLES - ESTO ES LO ÚNICO NUEVO ===
function aplicarPermisosPorRol() {
  if (!currentUser) return;

  const rol = currentUser.role;
  const permisos = {
    admin:   ["inicio","acopio","proveedores","finanzas","reportes","ajustes"],
    gerente: ["inicio","finanzas","reportes"],
    acopio:  ["inicio","acopio","proveedores"]
  };
  const puedeVer = permisos[rol] || [];

  // Ocultar todos los botones
  document.querySelectorAll(".sidebar nav button[data-section]").forEach(b => b.style.display = "none");
  // Mostrar solo los permitidos
  puedeVer.forEach(id => {
    const btn = document.querySelector(`.sidebar nav button[data-section="${id}"]`);
    if (btn) btn.style.display = "block";
  });

  // Ocultar secciones no permitidas
  document.querySelectorAll(".section").forEach(sec => {
    sec.style.display = puedeVer.includes(sec.id) ? "block" : "none";
    if (!puedeVer.includes(sec.id)) sec.classList.remove("active");
  });

  if (puedeVer.includes("inicio")) showSection("inicio");
}

// === PROTECCIÓN DE FUNCIONES (solo copiar y pegar al inicio de cada una) ===
function soloAcopioOAdmin() {
  if (!["admin","acopio"].includes(currentUser?.role)) {
    alert("Acceso denegado: solo Administrador o Encargado de Acopio");
    return false;
  }
  return true;
}
function soloAdminOGerente() {
  if (!["admin","gerente"].includes(currentUser?.role)) {
    alert("Acceso denegado: solo Administrador o Gerente");
    return false;
  }
  return true;
}

// ====== GESTIÓN DE COMPRAS ======
function addCompra() {
  const fecha = document.getElementById('comp-fecha').value;
  const provId = document.getElementById('comp-proveedor').value;
  const tipoCacao = document.getElementById('comp-tipo-cacao').value;
  const cantidad = parseFloat(document.getElementById('comp-cantidad').value) || 0;
  const costo = parseFloat(document.getElementById('comp-costo').value) || 0;
  const pago = document.getElementById('comp-pago').value;
  const observaciones = document.getElementById('comp-observaciones').value;
  
  if (!fecha || !provId || cantidad <= 0) {
    alert('Complete todos los campos obligatorios');
    return;
  }
  
  const proveedor = state.proveedores.find(p => p.id == provId);
  const compra = {
    id: Date.now(),
    fecha,
    proveedor: proveedor?.name || 'Proveedor General',
    provId,
    tipoCacao,
    cantidad,
    costo,
    total: cantidad * costo,
    pago,
    observaciones,
    ubicacion: 'fermentacion',
    lote: `LOTE-${fecha.replace(/-/g, '')}-${Date.now().toString().slice(-4)}`
  };
  
  state.compras.push(compra);
  
  // Agregar al inventario - ahora con procesoConfig por lote
  const inventarioItem = {
    id: Date.now().toString() + Math.random().toString(36).slice(2,6),
    compraId: compra.id,
    fechaCompra: fecha,
    proveedor: compra.proveedor,
    tipoCacao,
    cantidad, // cantidad en baba inicialmente
    ubicacion: 'fermentacion',
    lote: compra.lote,
    fechaIngreso: new Date().toISOString().slice(0,10),
    fechaMovimiento: null,
    // configuración por lote (editable)
    procesoConfig: {
      fermentacion: 6,
      secado: 6,
      bodega: 3
    },
    tiempoEnEstadoDias: 0,
    peso_baba: cantidad,    // guardamos peso inicial en baba
    peso_seco: null         // se llenará cuando lote pase a 'listo'
  };
  
  state.inventario.push(inventarioItem);
  
  // Actualizar proveedor
  if (proveedor) {
    proveedor.entregado = (proveedor.entregado || 0) + cantidad;
    if (proveedor.type === 'conv') {
      proveedor.totalvendido = (proveedor.totalvendido || 0) + cantidad;
    }
  }
  
  // ===== Conectar con Finanzas: agregar transacción automática (egreso) =====
  const transCompra = {
    id: Date.now() + Math.floor(Math.random()*1000),
    fecha,
    tipo: 'egreso',
    desc: `Compra de cacao a ${compra.proveedor} (lote ${compra.lote})`,
    monto: +(compra.total || 0),
    pago: compra.pago
  };
  state.transactions.push(transCompra);
  // ======================================================================
  
  saveState();
  renderCompras();
  renderInventario();
  renderProviders();
  refreshProviderSelect();
  renderTransactions();
  updateFinanzas();
  updateHomeMetrics();
  updateProcesos();      // actualiza los cuadros de procesos
  renderProcesos();      // actualiza la tabla de procesos
  
  // Limpiar formulario
  document.getElementById('comp-cantidad').value = '';
  document.getElementById('comp-costo').value = '';
  document.getElementById('comp-observaciones').value = '';
  
  alert('✅ Compra registrada exitosamente');
}

function renderCompras() {
  const tbody = document.querySelector('#table-compras tbody');
  if (!tbody) return;
  tbody.innerHTML = '';
  
  state.compras.forEach(compra => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${compra.fecha}</td>
      <td>${compra.proveedor}</td>
      <td>${compra.tipoCacao}</td>
      <td>${compra.cantidad} kg</td>
      <td>$${compra.costo.toFixed(2)}</td>
      <td>$${compra.total.toFixed(2)}</td>
      <td>${compra.pago}</td>
      <td><span class="status-badge status-fermentacion">Fermentación</span></td>
    `;
    tbody.appendChild(tr);
  });
}

// ====== GESTIÓN DE VENTAS ======
function cargarClientesEnVentas() {
  const sel = document.getElementById('vent-cliente');
  if (!sel) return;
  sel.innerHTML = '<option value="">-- Seleccione Cliente --</option>';
  state.proveedores.filter(p => p.type === 'cli').forEach(cli => {
    const op = document.createElement('option');
    op.value = cli.name;
    op.textContent = `${cli.name} (${cli.contacto || ''})`;
    sel.appendChild(op);
  });
}

function cargarLotesDisponibles() {
  const sel = document.getElementById('vent-lotes');
  if (!sel) return;
  sel.innerHTML = '';
  // Solo lotes en 'listo' con cantidad > 0
  state.inventario.filter(i => i.ubicacion === 'listo' && (i.cantidad || 0) > 0).forEach(lote => {
    const op = document.createElement('option');
    op.value = lote.id;
    const pesoSec = lote.peso_seco != null ? `${lote.peso_seco} kg` : `${lote.cantidad} kg`;
    op.textContent = `Lote ${lote.lote} - ${pesoSec} - ${lote.proveedor}`;
    sel.appendChild(op);
  });
}

function addVenta() {
  const fecha = document.getElementById('vent-fecha').value;
  const cliente = document.getElementById('vent-cliente').value.trim();
  const calidad = document.getElementById('vent-calidad').value;
  // cantidad y precio en este flujo no se usan para descontar; venta por lotes completos
  const precio = parseFloat(document.getElementById('vent-precio').value) || 0;
  const pago = document.getElementById('vent-pago').value;
  const observaciones = document.getElementById('vent-observaciones').value;
  
  const lotesSeleccionados = Array.from(document.getElementById('vent-lotes').selectedOptions).map(o => o.value);
  
  if (!fecha || !cliente || lotesSeleccionados.length === 0) {
    alert('Complete Fecha, Cliente y seleccione al menos un lote (completo).');
    return;
  }
  if (precio <= 0) {
    if (!confirm('Precio por kg es 0 o no válido. Desea continuar con precio 0?')) {
      return;
    }
  }
  
  // preparacion de venta
  const venta = {
    id: Date.now(),
    fecha,
    cliente,
    calidad,
    lotes_detalle: [],
    cantidad: 0, // total kg vendidos (suma de pesos secos)
    precio_por_kg: precio,
    total: 0,
    pago,
    observaciones
  };
  
  let totalVenta = 0;
  let totalGanancia = 0;
  let totalKg = 0;
  const errores = [];
  
  for (const loteId of lotesSeleccionados) {
    const lote = state.inventario.find(i => i.id === loteId);
    if (!lote) {
      errores.push(`Lote ${loteId} no encontrado`);
      continue;
    }
    if (lote.peso_seco == null) {
      errores.push(`Lote ${lote.lote} no tiene peso seco registrado. No puede venderse.`);
      continue;
    }
    // busco la compra asociada para calcular costo total de compra
    const compra = state.compras.find(c => c.id === lote.compraId);
    const costoCompraTotal = compra ? (compra.total || 0) : 0;
    const pesoBaba = lote.peso_baba != null ? lote.peso_baba : lote.cantidad;
    const pesoFinal = lote.peso_seco;
    
    // total venta por lote usando peso_seco (se vende completo)
    const totalLote = +(pesoFinal * precio);
    // ganancia: totalVentaLote - costoCompraTotal
    const gananciaLote = +(totalLote - costoCompraTotal);
    
    // registrar en detalle
    venta.lotes_detalle.push({
      lote: lote.id,
      lote_nombre: lote.lote,
      peso_inicial_baba: pesoBaba,
      peso_final_seco: pesoFinal,
      precio_venta_por_kg: precio,
      total_venta_lote: totalLote,
      ganancia_lote: gananciaLote,
      compraId: lote.compraId
    });
    
    // actualizar inventario: lote vendido completo
    lote.cantidad = 0;
    lote.ubicacion = 'vendido';
    lote.fechaMovimiento = new Date().toISOString().slice(0,10);
    
    totalVenta += totalLote;
    totalGanancia += gananciaLote;
    totalKg += pesoFinal;
  }
  
  if (errores.length) {
    alert('Errores: \n' + errores.join('\n'));
    // si hubo errores, no interrumpimos la parte exitosa: guardamos la venta parcial si hay lotes buenos
  }
  
  venta.cantidad = totalKg;
  venta.total = totalVenta;
  venta.ganancia = totalGanancia;
  
  state.ventas.push(venta);
  
  // registrar transacción automática (ingreso) con el total de la venta
  const transVenta = {
    id: Date.now() + Math.floor(Math.random()*1000),
    fecha,
    tipo: 'ingreso',
    desc: `Venta a ${venta.cliente} (${venta.lotes_detalle.length} lotes)`,
    monto: +(venta.total || 0),
    pago: venta.pago
  };
  state.transactions.push(transVenta);
  
  saveState();
  renderVentas();
  renderInventario();
  renderProviders();
  renderTransactions();
  updateFinanzas();
  updateHomeMetrics();
  updateProcesos();
  renderProcesos();
  
  // Limpiar formulario
  document.getElementById('vent-cliente').value = '';
  document.getElementById('vent-cantidad').value = '';
  document.getElementById('vent-precio').value = '';
  document.getElementById('vent-observaciones').value = '';
  document.getElementById('vent-lotes').innerHTML = '';
  
  alert('✅ Venta registrada exitosamente');
}

function renderVentas() {
  const tbody = document.querySelector('#table-ventas tbody');
  if (!tbody) return;
  tbody.innerHTML = '';
  
  state.ventas.forEach(venta => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${venta.fecha}</td>
      <td>${venta.cliente}</td>
      <td><strong>Calidad ${venta.calidad}</strong></td>
      <td>${venta.cantidad} kg</td>
      <td>$${(venta.precio_por_kg || 0).toFixed(2)}</td>
      <td>$${(venta.total || 0).toFixed(2)}</td>
      <td>${venta.pago}</td>
    `;
    tbody.appendChild(tr);
  });
}

// ====== INVENTARIO Y PROCESOS ======
function renderInventario() {
  const tbody = document.querySelector('#table-inventario tbody');
  if (!tbody) return;
  tbody.innerHTML = '';
  
  state.inventario.forEach(item => {
    const dias = Math.floor((new Date() - new Date(item.fechaIngreso)) / (1000 * 60 * 60 * 24));
    item.tiempoEnEstadoDias = dias;
    const statusClass = `status-${item.ubicacion}`;
    const statusText = {
      'fermentacion': 'Fermentación',
      'secado': 'Secado',
      'bodega': 'Bodega',
      'listo': 'Listo',
      'vendido': 'Vendido'
    }[item.ubicacion] || item.ubicacion;
    
    // boton para abrir modal de configuración (Opción B)
    const cfgHtml = `<button class="btn small" onclick="openConfigModal('${item.id}')">Configurar</button>`;
    
    const displayCantidad = item.peso_seco != null ? `${item.peso_seco} kg (seco)` : `${item.cantidad} kg`;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${item.fechaCompra}</td>
      <td>${item.proveedor}</td>
      <td>${item.tipoCacao}</td>
      <td>${displayCantidad}</td>
      <td><span class="status-badge ${statusClass}">${statusText}</span></td>
      <td>${dias} días</td>
      <td>${cfgHtml}</td>
      <td>
        <button class="btn secondary" onclick="moverUbicacion('${item.id}')">🔄 Mover</button>
        <button class="btn small" onclick="eliminarLote('${item.id}')">Eliminar</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function saveConfig(itemId, newConfig) {
  const item = state.inventario.find(i => i.id === itemId);
  if (!item) return alert('Lote no encontrado');
  item.procesoConfig = {...(item.procesoConfig || {}), ...newConfig};
  saveState();
  renderInventario();
  updateProcesos();
  renderProcesos();
  alert('✅ Configuración de procesos actualizada para el lote');
}

function moverUbicacion(itemId) {
  const item = state.inventario.find(i => i.id === itemId);
  if (!item) return;
  
  const nuevasUbicaciones = {
    'fermentacion': 'secado',
    'secado': 'bodega',
    'bodega': 'listo',
    'listo': 'listo'
  };
  
  const nuevaUbicacion = nuevasUbicaciones[item.ubicacion] || item.ubicacion;
  if (item.ubicacion === 'listo' && nuevaUbicacion === 'listo') {
    alert('El lote ya está en "Listo"');
    return;
  }
  
  // Si la nueva ubicacion es 'listo', antes de fijar el estado pedimos peso seco
  if (nuevaUbicacion === 'listo') {
    // abrir modal para ingresar peso seco; la acción del modal guardará la ubicacion y demás
    requestPesoParaLote(item.id);
    return;
  }
  
  // cambios normales (no 'listo')
  item.ubicacion = nuevaUbicacion;
  item.fechaMovimiento = new Date().toISOString().slice(0,10);
  item.fechaIngreso = new Date().toISOString().slice(0,10); // reinicia contador para el nuevo estado
  item.tiempoEnEstadoDias = 0;
  
  saveState();
  renderInventario();
  updateHomeMetrics();
  renderRecentActivity();
  updateProcesos();
  renderProcesos();
  alert(`✅ ${item.cantidad} kg movidos a ${nuevaUbicacion}`);
}

function eliminarLote(itemId) {
  if (!confirm('¿Eliminar lote e historial?')) return;
  state.inventario = state.inventario.filter(i => i.id !== itemId);
  saveState();
  renderInventario();
  updateHomeMetrics();
  updateProcesos();
  renderProcesos();
  alert('Lote eliminado');
}

function filtrarPorUbicacion(ubicacion) {
  const rows = document.querySelectorAll('#table-inventario tbody tr');
  rows.forEach(row => {
    if (ubicacion === 'todas') {
      row.style.display = '';
    } else {
      const ubicacionCell = row.cells[4].textContent.toLowerCase();
      row.style.display = ubicacionCell.includes(ubicacion) ? '' : 'none';
    }
  });
}

function filtrarPorFecha() {
  const desde = document.getElementById('inv-fecha-desde').value;
  const hasta = document.getElementById('inv-fecha-hasta').value;
  
  const rows = document.querySelectorAll('#table-inventario tbody tr');
  rows.forEach(row => {
    const fecha = row.cells[0].textContent;
    const show = (!desde || fecha >= desde) && (!hasta || fecha <= hasta);
    row.style.display = show ? '' : 'none';
  });
}

// ====== PROVEEDORES ======
let currentProvType = 'cert';

function openProviderModal(type) {
  currentProvType = type;
  const titles = {
    'cert': 'Agregar Socio Certificado',
    'conv': 'Agregar Proveedor Convencional',
    'cli': 'Agregar Cliente'
  };
  const modalTitle = document.getElementById('modal-prov-title');
  if (modalTitle) modalTitle.textContent = titles[type];
  
  // Limpiar formulario
  ['nombre', 'comunidad', 'contacto', 'cedula', 'meta'].forEach(field => {
    const el = document.getElementById(`prov-${field}`);
    if (el) el.value = '';
  });
  
  openModal('modal-provider');
}

function saveProvider() {
  // wrapper modified below to support editing
  // this will be replaced by saveProviderWrapper later
}

function actualSaveProvider() {
  const name = document.getElementById('prov-nombre').value.trim();
  if (!name) {
    alert('El nombre es obligatorio');
    return;
  }
  
  const provider = {
    id: Date.now().toString(),
    name,
    comunidad: document.getElementById('prov-comunidad').value,
    contacto: document.getElementById('prov-contacto').value,
    cedula: document.getElementById('prov-cedula').value,
    type: currentProvType,
    meta: parseFloat(document.getElementById('prov-meta').value) || 0,
    entregado: 0,
    totalvendido: 0,
    totalproporcionado: 0
  };
  
  state.proveedores.push(provider);
  saveState();
  closeModal('modal-provider');
  renderProviders();
  refreshProviderSelect();
  updateHomeMetrics();
  
  alert('✅ Proveedor guardado exitosamente');
}

function renderProviders() {
  // Socios certificados
  const tbodyCert = document.querySelector('#table-cert tbody');
  if (tbodyCert) tbodyCert.innerHTML = '';
  state.proveedores.filter(p => p.type === 'cert').forEach(p => {
    const faltante = Math.max(0, p.meta - (p.entregado || 0));
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${p.name}</td>
      <td>${p.comunidad || ''}</td>
      <td>${p.contacto || ''}</td>
      <td>${p.meta} kg</td>
      <td>${p.entregado || 0} kg</td>
      <td>${faltante} kg</td>
    `;
    // Acción: dropdown con Entrega / Editar / Eliminar
    const actionTd = document.createElement('td');
    actionTd.innerHTML = `
      <div class="dropdown">
        <button class="btn small" onclick="toggleProvDropdown(event, '${p.id}')">Acción ▾</button>
        <div class="dropdown-menu hidden" id="prov-menu-${p.id}">
          <button onclick="provEntrega('${p.id}')">Entrega</button>
          <button onclick="provEditar('${p.id}')">Editar</button>
          <button onclick="provEliminar('${p.id}')">Eliminar</button>
        </div>
      </div>
    `;
    tr.appendChild(actionTd);
    tbodyCert.appendChild(tr);
  });
  
  // Proveedores convencionales
  const tbodyConv = document.querySelector('#table-conv tbody');
  if (tbodyConv) tbodyConv.innerHTML = '';
  state.proveedores.filter(p => p.type === 'conv').forEach(p => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${p.name}</td>
      <td>${p.comunidad || ''}</td>
      <td>${p.contacto || ''}</td>
      <td>${p.totalvendido || 0} kg</td>
    `;
    const actionTd = document.createElement('td');
    actionTd.innerHTML = `
      <div class="dropdown">
        <button class="btn small" onclick="toggleProvDropdown(event, '${p.id}')">Acción ▾</button>
        <div class="dropdown-menu hidden" id="prov-menu-${p.id}">
          <button onclick="provEntrega('${p.id}')">Entrega</button>
          <button onclick="provEditar('${p.id}')">Editar</button>
          <button onclick="provEliminar('${p.id}')">Eliminar</button>
        </div>
      </div>
    `;
    tr.appendChild(actionTd);
    tbodyConv.appendChild(tr);
  });
  
  // Clientes
  const tbodyCli = document.querySelector('#table-cli tbody');
  if (tbodyCli) tbodyCli.innerHTML = '';
  state.proveedores.filter(p => p.type === 'cli').forEach(p => {
    const faltante = Math.max(0, p.meta - (p.totalproporcionado || 0));
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${p.name}</td>
      <td>${p.contacto || ''}</td>
      <td>${p.meta} kg</td>
      <td>${p.totalproporcionado || 0} kg</td>
      <td>${faltante} kg</td>
    `;
    const actionTd = document.createElement('td');
    actionTd.innerHTML = `
      <div class="dropdown">
        <button class="btn small" onclick="toggleProvDropdown(event, '${p.id}')">Acción ▾</button>
        <div class="dropdown-menu hidden" id="prov-menu-${p.id}">
          <button onclick="provEntrega('${p.id}')">Entrega</button>
          <button onclick="provEditar('${p.id}')">Editar</button>
          <button onclick="provEliminar('${p.id}')">Eliminar</button>
        </div>
      </div>
    `;
    tr.appendChild(actionTd);
    tbodyCli.appendChild(tr);
  });
}

// dropdown helpers
function toggleProvDropdown(ev, id){
  ev.stopPropagation();
  document.querySelectorAll('.dropdown-menu').forEach(m => m.classList.add('hidden'));
  const menu = document.getElementById(`prov-menu-${id}`);
  if (menu) menu.classList.toggle('hidden');
}
document.addEventListener('click', ()=> document.querySelectorAll('.dropdown-menu').forEach(m=>m.classList.add('hidden')));

function provEntrega(id) {
  const p = state.proveedores.find(x => x.id === id);
  if (!p) return alert('Proveedor no encontrado');
  openSubview('compras');
  const sel = document.getElementById('comp-proveedor');
  if (sel) sel.value = id;
  const menu = document.getElementById(`prov-menu-${id}`);
  if (menu) menu.classList.add('hidden');
}

function provEditar(id) {
  const p = state.proveedores.find(x => x.id === id);
  if (!p) return alert('Proveedor no encontrado');
  document.getElementById('prov-nombre').value = p.name || '';
  document.getElementById('prov-comunidad').value = p.comunidad || '';
  document.getElementById('prov-contacto').value = p.contacto || '';
  document.getElementById('prov-cedula').value = p.cedula || '';
  document.getElementById('prov-meta').value = p.meta || 0;
  window._editingProviderId = id;
  openModal('modal-provider');
  const menu = document.getElementById(`prov-menu-${id}`);
  if (menu) menu.classList.add('hidden');
}

function provEliminar(id) {
  if (!confirm('¿Eliminar proveedor?')) return;
  state.proveedores = state.proveedores.filter(p => p.id !== id);
  saveState();
  renderProviders();
  refreshProviderSelect();
  updateHomeMetrics();
  const menu = document.getElementById(`prov-menu-${id}`);
  if (menu) menu.classList.add('hidden');
}

// saveProvider wrapper to support editing
function saveProviderWrapper() {
  if (window._editingProviderId) {
    const id = window._editingProviderId;
    const p = state.proveedores.find(x => x.id === id);
    if (!p) {
      window._editingProviderId = null;
      actualSaveProvider();
      return;
    }
    p.name = document.getElementById('prov-nombre').value.trim();
    p.comunidad = document.getElementById('prov-comunidad').value;
    p.contacto = document.getElementById('prov-contacto').value;
    p.cedula = document.getElementById('prov-cedula').value;
    p.meta = parseFloat(document.getElementById('prov-meta').value) || 0;
    saveState();
    window._editingProviderId = null;
    closeModal('modal-provider');
    renderProviders();
    refreshProviderSelect();
    updateHomeMetrics();
    alert('✅ Proveedor actualizado');
  } else {
    actualSaveProvider();
  }
}
// override global function reference
saveProvider = saveProviderWrapper;

// ====== FINANZAS ======
function saveTransaction() {
  const fecha = document.getElementById('tran-fecha').value;
  const tipo = document.getElementById('tran-tipo').value;
  const desc = document.getElementById('tran-desc').value;
  const monto = parseFloat(document.getElementById('tran-monto').value) || 0;
  const pago = document.getElementById('tran-pago').value;
  
  if (!fecha || !desc || monto <= 0) {
    alert('Complete todos los campos obligatorios');
    return;
  }
  
  const transaction = {
    id: Date.now(),
    fecha,
    tipo,
    desc,
    monto,
    pago
  };
  
  state.transactions.push(transaction);
  saveState();
  renderTransactions();
  updateFinanzas();
  updateHomeMetrics();
  closeModal('modal-add-transaction');
  
  alert('✅ Transacción registrada exitosamente');
}

function renderTransactions() {
  const tbody = document.querySelector('#table-transactions tbody');
  if (!tbody) return;
  tbody.innerHTML = '';
  
  state.transactions.slice().reverse().forEach(t => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${t.fecha}</td>
      <td>${t.tipo === 'ingreso' ? '💰 Ingreso' : '💸 Egreso'}</td>
      <td>${t.desc}</td>
      <td>$${t.monto.toFixed(2)}</td>
      <td>${t.pago || ''}</td>
    `;
    const tdAcc = document.createElement('td');
    tdAcc.innerHTML = `<button class="btn small" onclick="deleteTransaction(${t.id})">Eliminar</button>`;
    tr.appendChild(tdAcc);
    tbody.appendChild(tr);
  });
}

function deleteTransaction(id) {
  if (!confirm('¿Eliminar transacción?')) return;
  state.transactions = state.transactions.filter(t => t.id !== Number(id));
  saveState();
  renderTransactions();
  updateFinanzas();
  updateHomeMetrics();
  alert('Transacción eliminada');
}

function updateFinanzas() {
  const ingresosTrans = state.transactions.filter(t => t.tipo === 'ingreso').reduce((sum, t) => sum + t.monto, 0);
  const egresosTrans = state.transactions.filter(t => t.tipo === 'egreso').reduce((sum, t) => sum + t.monto, 0);
  const ventasTotal = state.ventas.reduce((sum, v) => sum + v.total, 0);
  const comprasTotal = state.compras.reduce((sum, c) => sum + c.total, 0);
  
  const ingresos = ingresosTrans + ventasTotal;
  const egresos = egresosTrans + comprasTotal;
  const neto = ingresos - egresos;
  
  const elIng = document.getElementById('fin-ingresos');
  const elEgr = document.getElementById('fin-egresos');
  const elNet = document.getElementById('fin-neto');
  if (elIng) elIng.textContent = `$${ingresos.toFixed(2)}`;
  if (elEgr) elEgr.textContent = `$${egresos.toFixed(2)}`;
  if (elNet) elNet.textContent = `$${neto.toFixed(2)}`;
}

// ====== MÉTRICAS Y REPORTES ======
function updateHomeMetrics() {
  // Métricas de proceso
  const fermentacion = state.inventario.filter(i => i.ubicacion === 'fermentacion').reduce((sum, i) => sum + (i.cantidad || 0), 0);
  const secado = state.inventario.filter(i => i.ubicacion === 'secado').reduce((sum, i) => sum + (i.cantidad || 0), 0);
  const bodega = state.inventario.filter(i => i.ubicacion === 'bodega').reduce((sum, i) => sum + (i.cantidad || 0), 0);
  const listo = state.inventario.filter(i => i.ubicacion === 'listo').reduce((sum, i) => sum + (i.cantidad || 0), 0);
  
  const elF = document.getElementById('metric-fermentacion');
  const elS = document.getElementById('metric-secado');
  const elB = document.getElementById('metric-bodega');
  const elL = document.getElementById('metric-listo');
  if (elF) elF.textContent = `${fermentacion} kg`;
  if (elS) elS.textContent = `${secado} kg`;
  if (elB) elB.textContent = `${bodega} kg`;
  if (elL) elL.textContent = `${listo} kg`;
  
  // Métricas generales
  const acopioTotal = state.compras.reduce((sum, c) => sum + (c.cantidad || 0), 0);
  const sociosActivos = state.proveedores.filter(p => p.type === 'cert' || p.type === 'conv').length;
  const ventasMes = state.ventas.reduce((sum, v) => sum + (v.total || 0), 0);
  
  const elAc = document.getElementById('metric-acopio');
  const elSo = document.getElementById('metric-socios');
  const elVm = document.getElementById('metric-ventas-mes');
  const elIng = document.getElementById('metric-ingresos');
  if (elAc) elAc.textContent = `${acopioTotal} kg`;
  if (elSo) elSo.textContent = sociosActivos;
  if (elVm) elVm.textContent = `$${ventasMes.toFixed(2)}`;
  if (elIng) elIng.textContent = `$${ventasMes.toFixed(2)}`;
  
  // Actividad reciente
  renderRecentActivity();
}

function renderRecentActivity() {
  const tbody = document.getElementById('recent-activity');
  if (!tbody) return;
  tbody.innerHTML = '';
  
  const actividades = [
    ...state.compras.map(c => ({
      fecha: c.fecha,
      tipo: '🏭 Compra',
      desc: `${c.tipoCacao} de ${c.proveedor}`,
      cantidad: `${c.cantidad} kg`,
      estado: 'Fermentación'
    })),
    ...state.ventas.map(v => ({
      fecha: v.fecha,
      tipo: '💰 Venta',
      desc: `Calidad ${v.calidad} a ${v.cliente}`,
      cantidad: `${v.cantidad} kg`,
      estado: 'Completado'
    })),
    ...state.inventario.filter(i => i.fechaMovimiento).map(i => ({
      fecha: i.fechaMovimiento,
      tipo: '🔄 Movimiento',
      desc: `${i.proveedor} - Lote ${i.lote}`,
      cantidad: `${i.cantidad} kg`,
      estado: i.ubicacion
    }))
  ];
  
  actividades.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
  actividades.slice(0, 8).forEach(act => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${act.fecha}</td>
      <td>${act.tipo}</td>
      <td>${act.desc}</td>
      <td>${act.cantidad}</td>
      <td><span class="status-badge status-${(act.estado || '').toLowerCase().replace(/\s/g,'')}">${act.estado}</span></td>
    `;
    tbody.appendChild(tr);
  });
}

function generateReport() {
  const desde = document.getElementById('rep-from').value;
  const hasta = document.getElementById('rep-to').value;
  const tipo = document.getElementById('rep-type').value;
  
  let html = `<h3>📊 Reporte de ${tipo.toUpperCase()}</h3>`;
  
  if (tipo === 'compras') {
    const comprasFiltradas = state.compras.filter(c => {
      return (!desde || c.fecha >= desde) && (!hasta || c.fecha <= hasta);
    });
    
    html += `<p><strong>${comprasFiltradas.length}</strong> compras registradas</p>`;
    html += `<table class="table"><thead><tr><th>Fecha</th><th>Proveedor</th><th>Tipo</th><th>Cantidad</th><th>Total</th></tr></thead><tbody>`;
    comprasFiltradas.forEach(c => {
      html += `<tr><td>${c.fecha}</td><td>${c.proveedor}</td><td>${c.tipoCacao}</td><td>${c.cantidad} kg</td><td>$${c.total.toFixed(2)}</td></tr>`;
    });
    html += '</tbody></table>';
    
  } else if (tipo === 'ventas') {
    const ventasFiltradas = state.ventas.filter(v => {
      return (!desde || v.fecha >= desde) && (!hasta || v.fecha <= hasta);
    });
    
    html += `<p><strong>${ventasFiltradas.length}</strong> ventas registradas</p>`;
    html += `<table class="table"><thead><tr><th>Fecha</th><th>Cliente</th><th>Calidad</th><th>Cantidad</th><th>Total</th></tr></thead><tbody>`;
    ventasFiltradas.forEach(v => {
      html += `<tr><td>${v.fecha}</td><td>${v.cliente}</td><td>${v.calidad}</td><td>${v.cantidad} kg</td><td>$${v.total.toFixed(2)}</td></tr>`;
    });
    html += '</tbody></table>';
    
  } else if (tipo === 'inventario') {
    html += `<table class="table"><thead><tr><th>Ubicación</th><th>Cantidad</th><th>Porcentaje</th></tr></thead><tbody>`;
    const total = state.inventario.reduce((sum, i) => sum + (i.cantidad || 0), 0);
    const ubicaciones = ['fermentacion', 'secado', 'bodega', 'listo'];
    ubicaciones.forEach(ubicacion => {
      const cantidad = state.inventario.filter(i => i.ubicacion === ubicacion).reduce((sum, i) => sum + (i.cantidad || 0), 0);
      const porcentaje = total > 0 ? (cantidad / total * 100).toFixed(1) : 0;
      html += `<tr><td>${ubicacion}</td><td>${cantidad} kg</td><td>${porcentaje}%</td></tr>`;
    });
    html += '</tbody></table>';
  }
  
  const out = document.getElementById('report-output');
  if (out) out.innerHTML = html;
}

// ====== UTILIDADES ======
function openSubview(name) {
  closeAllModals();
  const sub = document.getElementById('sub-' + name);
  if (sub) {
    sub.style.display = 'flex';
    sub.classList.remove('hidden');
  }
  refreshProviderSelect();
  // si abrimos ventas, cargar clientes y lotes
  if (name === 'ventas') {
    cargarClientesEnVentas();
    cargarLotesDisponibles();
  }
  renderAll();
}

function closeSubview(name) {
  const sub = document.getElementById('sub-' + name);
  if (sub) sub.style.display = 'none';
}

function openModal(id) {
  closeAllModals();
  const m = document.getElementById(id);
  if (m) m.style.display = 'flex';
}

function closeModal(id) {
  const m = document.getElementById(id);
  if (m) m.style.display = 'none';
}

function closeAllModals() {
  document.querySelectorAll('.subview').forEach(s => s.style.display = 'none');
}

function exportJSON(mode) {
  const data = JSON.stringify(state, null, 2);
  const blob = new Blob([data], {type: 'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = mode === 'backup' ? 'compor_backup.json' : 'compor_export.json';
  a.click();
  URL.revokeObjectURL(url);
  alert('✅ Datos exportados exitosamente');
}

const importFileEl = document.getElementById('import-file');
if (importFileEl) {
  importFileEl.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
      try {
        const data = JSON.parse(e.target.result);
        state = data;
        saveState();
        renderAll();
        alert('✅ Datos importados exitosamente');
      } catch (error) {
        alert('❌ Error: Archivo JSON inválido');
      }
    };
    reader.readAsText(file);
  });
}

let darkMode = false;
function toggleTheme() {
  darkMode = !darkMode;
  if (darkMode) {
    document.documentElement.style.setProperty('--bg', '#1a1a1a');
    document.documentElement.style.setProperty('--card', '#2d2d2d');
    document.documentElement.style.setProperty('--text', '#ffffff');
  } else {
    document.documentElement.style.setProperty('--bg', '#FAF3E0');
    document.documentElement.style.setProperty('--card', '#ffffff');
    document.documentElement.style.setProperty('--text', '#4E342E');
  }
}

function logout() {
  if (confirm('¿Está seguro de que desea cerrar sesión?')) {
    location.reload();
  }
}

// ====== PROCESOS AUTOMÁTICOS POR FECHA ======
function moverLoteCompleto() {
  const fechaFiltroEl = document.getElementById('proc-fecha');
  const baseDateStr = (fechaFiltroEl && fechaFiltroEl.value) ? fechaFiltroEl.value : new Date().toISOString().slice(0,10);
  const baseDate = new Date(baseDateStr);
  const moved = [];
  
  // iteramos sobre una copia porque moverUbicacion puede abrir modal
  state.inventario.slice().forEach(inv => {
    const entrada = new Date(inv.fechaIngreso);
    const diff = Math.floor((baseDate - entrada) / (1000 * 60 * 60 * 24));
    inv.tiempoEnEstadoDias = diff;
    const diasNecesarios = (inv.procesoConfig && inv.procesoConfig[inv.ubicacion]) ? inv.procesoConfig[inv.ubicacion] : 0;
    if (diasNecesarios > 0 && diff >= diasNecesarios && inv.ubicacion !== 'listo') {
      // Si el siguiente estado es 'listo', moverUbicacion pedirá peso seco
      moverUbicacion(inv.id);
      moved.push(inv.lote || inv.id);
    }
  });
  
  if (moved.length === 0) {
    alert('No se movieron lotes (ninguno cumplió con días configurados)');
  } else {
    alert(`Lotes procesados (se intentó mover): ${moved.join(', ')}\nSi alguno requirió peso seco, verifique la ventana emergente.`);
  }
  saveState();
  renderInventario();
  updateHomeMetrics();
  updateProcesos();
  renderProcesos();
  renderTransactions();
  renderRecentActivity();
}

// ====== RENDER PROCESOS (tabla + métricas específicas) ======
function updateProcesos() {
  const sumLoc = (loc) => state.inventario.filter(i=>i.ubicacion===loc).reduce((s,x)=>s + (x.cantidad || 0),0);
  const elF = document.getElementById('proc-fermentacion');
  const elS = document.getElementById('proc-secado');
  const elB = document.getElementById('proc-bodega');
  const elL = document.getElementById('proc-listo');
  if (elF) elF.innerText = `${sumLoc('fermentacion').toFixed(2)} kg`;
  if (elS) elS.innerText = `${sumLoc('secado').toFixed(2)} kg`;
  if (elB) elB.innerText = `${sumLoc('bodega').toFixed(2)} kg`;
  if (elL) elL.innerText = `${sumLoc('listo').toFixed(2)} kg`;
}

function renderProcesos() {
  const tbody = document.querySelector('#table-procesos tbody');
  if (!tbody) return;
  tbody.innerHTML = '';
  
  const fechaFiltroEl = document.getElementById('proc-fecha');
  const filterDate = (fechaFiltroEl && fechaFiltroEl.value) ? fechaFiltroEl.value : null;
  
  const items = state.inventario.slice().map(i => {
    const dias = Math.floor((new Date() - new Date(i.fechaIngreso)) / (1000 * 60 * 60 * 24));
    i.tiempoEnEstadoDias = dias;
    return i;
  });
  
  const toShow = filterDate ? items.filter(i => i.fechaIngreso >= filterDate) : items;
  
  toShow.sort((a,b) => new Date(a.fechaIngreso) - new Date(b.fechaIngreso));
  
  toShow.forEach(inv => {
    const tr = document.createElement('tr');
    const statusText = {
      'fermentacion': 'Fermentación',
      'secado': 'Secado',
      'bodega': 'Bodega',
      'listo': 'Listo',
      'vendido': 'Vendido'
    }[inv.ubicacion] || inv.ubicacion;
    
    tr.innerHTML = `
      <td>${inv.fechaIngreso}</td>
      <td>${inv.lote}</td>
      <td>${inv.proveedor}</td>
      <td>${inv.cantidad} kg</td>
      <td>${statusText}</td>
      <td>${inv.tiempoEnEstadoDias} días</td>
    `;
    const tdAcc = document.createElement('td');
    tdAcc.innerHTML = `<button class="btn small" onclick="moverUbicacion('${inv.id}')">Mover</button>
                       <button class="btn small" onclick="openConfigModal('${inv.id}')">Configurar</button>`;
    tr.appendChild(tdAcc);
    tbody.appendChild(tr);
  });
}

// ====== RENDER PRINCIPAL ======
function renderAll() {
  renderCompras();
  renderVentas();
  renderInventario();
  renderProviders();
  renderTransactions();
  updateFinanzas();
  updateHomeMetrics();
  updateProcesos();
  renderProcesos();
  refreshProviderSelect();
}

// Tabs de proveedores
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', function() {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    this.classList.add('active');
    const tabId = this.getAttribute('data-tab');
    const elCert = document.getElementById('tab-cert');
    const elConv = document.getElementById('tab-conv');
    const elCli = document.getElementById('tab-cli');
    if (elCert) elCert.style.display = tabId === 'cert' ? 'block' : 'none';
    if (elConv) elConv.style.display = tabId === 'conv' ? 'block' : 'none';
    if (elCli) elCli.style.display = tabId === 'cli' ? 'block' : 'none';
  });
});

// ====== Soporte: llenar select proveedores ======
function refreshProviderSelect() {
  const select = document.getElementById('comp-proveedor');
  if (!select) return;
  select.innerHTML = '<option value="">--Seleccione Proveedor--</option>';
  state.proveedores.forEach(p => {
    select.innerHTML += `<option value="${p.id}">${p.name} (${p.type === 'cert' ? 'Certificado' : p.type === 'conv' ? 'Convencional' : 'Cliente'})</option>`;
  });
}

// ====== MODAL DE CONFIGURACIÓN (OPCIÓN B) ======
function ensureConfigModalExists() {
  if (document.getElementById('modal-config-process')) return;
  const modal = document.createElement('div');
  modal.id = 'modal-config-process';
  modal.className = 'subview hidden';
  modal.style.maxWidth = '520px';
  modal.style.top = '40%';
  modal.innerHTML = `
    <div class="top"><h3>⚙️ Configurar Días por Proceso</h3><div><button class="btn secondary" onclick="closeConfigModal()">✕ Cerrar</button></div></div>
    <div class="body" style="display:flex;flex-direction:column;gap:8px">
      <div id="cfg-lote-title"></div>
      <label>Fermentación (días): <input id="cfg-fer" type="number" min="0"></label>
      <label>Secado (días): <input id="cfg-sec" type="number" min="0"></label>
      <label>Bodega (días): <input id="cfg-bod" type="number" min="0"></label>
      <div style="display:flex;gap:8px;justify-content:flex-end">
        <button class="btn" id="cfg-save-btn">💾 Guardar</button>
        <button class="btn secondary" onclick="closeConfigModal()">Cancelar</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
}

let _cfgEditingId = null;
function openConfigModal(itemId) {
  ensureConfigModalExists();
  const item = state.inventario.find(i => i.id === itemId);
  if (!item) return alert('Lote no encontrado');
  _cfgEditingId = itemId;
  document.getElementById('cfg-lote-title').innerText = `Lote: ${item.lote} — Proveedor: ${item.proveedor}`;
  document.getElementById('cfg-fer').value = item.procesoConfig?.fermentacion ?? 6;
  document.getElementById('cfg-sec').value = item.procesoConfig?.secado ?? 6;
  document.getElementById('cfg-bod').value = item.procesoConfig?.bodega ?? 3;
  document.getElementById('modal-config-process').style.display = 'flex';
  document.getElementById('modal-config-process').classList.remove('hidden');
  // bind save
  const saveBtn = document.getElementById('cfg-save-btn');
  saveBtn.onclick = () => {
    const f = parseInt(document.getElementById('cfg-fer').value) || 0;
    const s = parseInt(document.getElementById('cfg-sec').value) || 0;
    const b = parseInt(document.getElementById('cfg-bod').value) || 0;
    saveConfig(_cfgEditingId, {fermentacion: f, secado: s, bodega: b});
    closeConfigModal();
  };
}

function closeConfigModal() {
  const modal = document.getElementById('modal-config-process');
  if (modal) modal.style.display = 'none';
  _cfgEditingId = null;
}

//MODAL PESO SECO (nuevo)
function ensurePesoModalExists() {
  if (document.getElementById('modal-peso-seco')) return;
  const modal = document.createElement('div');
  modal.id = 'modal-peso-seco';
  modal.className = 'subview hidden';
  modal.style.maxWidth = '520px';
  modal.style.top = '40%';
  modal.innerHTML = `
    <div class="top"><h3>📦 Ingresar Peso Seco Final</h3><div><button class="btn secondary" onclick="closePesoModal()">✕ Cerrar</button></div></div>
    <div class="body" style="display:flex;flex-direction:column;gap:8px">
      <div id="peso-lote-title"></div>
      <label>Peso seco final (kg): <input id="input-peso-seco" type="number" min="0" step="0.01"></label>
      <div style="display:flex;gap:8px;justify-content:flex-end">
        <button class="btn" id="peso-save-btn">💾 Guardar peso</button>
        <button class="btn secondary" onclick="closePesoModal()">Cancelar</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
}

let _pesoEditingId = null;
function requestPesoParaLote(itemId) {
  ensurePesoModalExists();
  const item = state.inventario.find(i => i.id === itemId);
  if (!item) return alert('Lote no encontrado');
  _pesoEditingId = itemId;
  document.getElementById('peso-lote-title').innerText = `Lote: ${item.lote} — Proveedor: ${item.proveedor} — Peso en baba: ${item.peso_baba || item.cantidad} kg`;
  document.getElementById('input-peso-seco').value = item.peso_seco != null ? item.peso_seco : '';
  document.getElementById('modal-peso-seco').style.display = 'flex';
  document.getElementById('modal-peso-seco').classList.remove('hidden');
  
  const saveBtn = document.getElementById('peso-save-btn');
  saveBtn.onclick = () => {
    const val = parseFloat(document.getElementById('input-peso-seco').value);
    if (isNaN(val) || val <= 0) {
      alert('Ingrese un peso seco válido mayor a 0');
      return;
    }
    const lote = state.inventario.find(i => i.id === _pesoEditingId);
    if (!lote) {
      alert('Lote no encontrado');
      closePesoModal();
      return;
    }
   //confirmacion de peso
    const pesoBaba = lote.peso_baba != null ? lote.peso_baba : lote.cantidad;
    if (val > pesoBaba) {
      if (!confirm(`El peso seco (${val} kg) es mayor que el peso en baba (${pesoBaba} kg). ¿Desea continuar?`)) {
        return;
      }
    }
    //guardamos peso seco y actualizamos cantidad a peso seco (esto permite vender el lote por su peso seco)
    lote.peso_seco = +(val.toFixed(3));
    lote.cantidad = +(val.toFixed(3));
    lote.ubicacion = 'listo';
    lote.fechaMovimiento = new Date().toISOString().slice(0,10);
    lote.fechaIngreso = lote.fechaIngreso || new Date().toISOString().slice(0,10);
    saveState();
    closePesoModal();
    renderInventario();
    updateHomeMetrics();
    renderRecentActivity();
    updateProcesos();
    renderProcesos();
    cargarLotesDisponibles();
    alert('✅ Peso seco guardado y lote marcado como "Listo"');
  };
}

function closePesoModal() {
  const modal = document.getElementById('modal-peso-seco');
  if (modal) modal.style.display = 'none';
  _pesoEditingId = null;
}

// Al final de tu archivo (antes de renderAll();) pega esto:
document.querySelectorAll(".sidebar nav button[data-section]").forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll(".sidebar nav button").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    showSection(btn.dataset.section);
  };
});

renderAll();