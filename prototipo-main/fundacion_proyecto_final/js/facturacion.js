document.addEventListener("DOMContentLoaded", () => {
  // === Configuración ===
  const STORAGE_KEY = "fact_records_v1";
  const CURRENCY = "USD"; // Cambia a "MXN", "ARS", "CLP", etc. según tu país.
  const fmt = new Intl.NumberFormat("es-ES", { style: "currency", currency: CURRENCY });

  // === Elementos ===
  const form = document.getElementById("form-facturacion");
  const msg  = document.getElementById("msg");
  const buscar = document.getElementById("buscar");
  const tReg = document.getElementById("t-reg");
  const tPag = document.getElementById("t-pagado");
  const tPen = document.getElementById("t-pendiente");
  const tbody = document.getElementById("tablaDatos");

  const campos = ["fecha","comprobante","cliente","servicio","monto","metodo","estado","detalle"];

  // === Helpers ===
  const leer = () => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
    catch { return []; }
  };
  const guardar = (arr) => localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));

  const limpiarMensajes = () => { msg.removeAttribute("role"); msg.textContent = ""; };
  const val = id => document.getElementById(id).value.trim();

  const pill = (estado) => {
    const span = document.createElement("span");
    span.className = "pill " + (estado === "Pagado" ? "ok" : "warn");
    span.innerText = estado;
    return span;
  };

  const filaDOM = (r) => {
    const tr = document.createElement("tr");
    const c = (txt) => { const td = document.createElement("td"); td.innerText = txt; return td; };

    tr.append(
      c(r.fecha),
      c(r.comprobante),
      c(r.cliente),
      c(r.servicio),
      c(r.metodo),
      c(fmt.format(Number(r.monto || 0)))
    );

    const tdEstado = document.createElement("td");
    tdEstado.appendChild(pill(r.estado));
    tr.appendChild(tdEstado);

    const tdAcc = document.createElement("td");
    const del = document.createElement("button");
    del.type = "button";
    del.className = "btn ghost";
    del.innerText = "Eliminar";
    del.setAttribute("aria-label", `Eliminar comprobante ${r.comprobante}`);
    del.addEventListener("click", () => eliminar(r.id));
    tdAcc.appendChild(del);
    tr.appendChild(tdAcc);

    return tr;
  };

  const render = (q = "") => {
    const data = leer();
    const query = q.toLowerCase();
    tbody.innerHTML = "";

    const filtrados = data.filter(d =>
      !query ||
      d.cliente.toLowerCase().includes(query) ||
      d.comprobante.toLowerCase().includes(query) ||
      d.servicio.toLowerCase().includes(query) ||
      d.metodo.toLowerCase().includes(query) ||
      d.estado.toLowerCase().includes(query)
    );

    if (!filtrados.length) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 8; td.className = "table-empty"; td.innerText = "Sin registros";
      tr.appendChild(td); tbody.appendChild(tr);
    } else {
      filtrados.forEach(r => tbody.appendChild(filaDOM(r)));
    }

    // Totales
    tReg.textContent = data.length;
    const pagado = data.filter(d => d.estado === "Pagado")
                       .reduce((acc, d) => acc + Number(d.monto || 0), 0);
    const pendiente = data.filter(d => d.estado === "Pendiente")
                          .reduce((acc, d) => acc + Number(d.monto || 0), 0);
    tPag.textContent = fmt.format(pagado);
    tPen.textContent = fmt.format(pendiente);
  };

  const eliminar = (id) => {
    const data = leer().filter(d => d.id !== id);
    guardar(data);
    render(buscar.value);
    msg.setAttribute("role","status");
    msg.textContent = "Registro eliminado.";
  };

  // === Eventos ===
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    limpiarMensajes();

    // reset aria-invalid
    campos.forEach(id => document.getElementById(id).removeAttribute("aria-invalid"));

    // Validación
    const errores = [];
    campos.forEach(id => {
      const el = document.getElementById(id);
      const v = el.value.trim();
      if (!v || (id === "monto" && Number(v) < 0)) {
        el.setAttribute("aria-invalid","true");
        errores.push(id === "monto" ? "Monto debe ser ≥ 0." : `El campo ${el.labels?.[0]?.innerText || id} es obligatorio.`);
      }
    });

    if (errores.length) {
      msg.setAttribute("role","alert");
      msg.textContent = errores.join(" ");
      return;
    }

    const rec = {
      id: "F-" + Date.now(),
      fecha: val("fecha"),
      comprobante: val("comprobante"),
      cliente: val("cliente"),
      servicio: val("servicio"),
      monto: val("monto"),
      metodo: document.getElementById("metodo").value,
      estado: document.getElementById("estado").value,
      detalle: val("detalle")
    };

    const data = leer();
    data.unshift(rec);
    guardar(data);
    render(buscar.value);

    form.reset();
    document.getElementById("fecha").valueAsDate = new Date();
    msg.setAttribute("role","status");
    msg.textContent = "Registro guardado correctamente.";
    document.getElementById("comprobante").focus();
  });

  document.getElementById("limpiar").addEventListener("click", () => {
    form.reset();
    document.getElementById("fecha").valueAsDate = new Date();
    limpiarMensajes();
  });

  buscar.addEventListener("input", (e) => render(e.target.value));

  document.getElementById("exportar").addEventListener("click", () => {
    const data = leer();
    if (!data.length) { msg.setAttribute("role","alert"); msg.textContent="No hay datos para exportar."; return; }
    const headers = ["Fecha","Comprobante","Cliente","Servicio","Método","Monto","Estado","Detalle"];
    const rows = data.map(d => [d.fecha,d.comprobante,d.cliente,d.servicio,d.metodo,d.monto,d.estado,d.detalle]);
    const csv = [headers, ...rows].map(r => r.map(s => `"${String(s).replaceAll('"','""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], {type:"text/csv;charset=utf-8"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "facturacion.csv";
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  });

  // === Init ===
  document.getElementById("fecha").valueAsDate = new Date();
  render();
});
