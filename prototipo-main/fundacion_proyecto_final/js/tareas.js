document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEY = "tasks_v1";

  // Elementos
  const form = document.getElementById("form-tareas");
  const msg  = document.getElementById("msg");
  const buscar = document.getElementById("buscar");
  const fEstado = document.getElementById("f-estado");
  const fPrio = document.getElementById("f-prioridad");
  const tbody = document.getElementById("tablaDatos");

  const tTotal = document.getElementById("t-total");
  const tPend  = document.getElementById("t-pend");
  const tVenc  = document.getElementById("t-venc");

  const campos = ["nombre","responsable","prioridad","fecha","detalle","estado"];

  // Helpers almacenamiento
  const leer = () => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; } catch { return []; } };
  const guardar = (arr) => localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));

  const limpiarMensajes = () => { msg.removeAttribute("role"); msg.textContent = ""; };
  const val = (id) => document.getElementById(id).value.trim();

  // Chips visuales
  const pill = (text, type="info") => {
    const span = document.createElement("span");
    span.className = `pill ${type}`;
    span.innerText = text;
    return span;
  };

  // Utilidades de fecha
  const hoyISO = () => new Date().toISOString().slice(0,10);
  const parseISO = (s) => new Date(`${s}T00:00:00`);

  const vencida = (fecha, estado) => {
    if (estado === "Hecha") return false;
    const f = parseISO(fecha);
    const h = new Date(); h.setHours(0,0,0,0);
    return f < h;
  };

  // Render de filas
  const filaDOM = (r) => {
    const tr = document.createElement("tr");

    const c = (nodeOrText) => {
      const td = document.createElement("td");
      if (nodeOrText instanceof Node) td.appendChild(nodeOrText);
      else td.innerText = nodeOrText;
      return td;
    };

    // Título con detalle accesible
    const titleBox = document.createElement("div");
    const strong = document.createElement("strong");
    strong.textContent = r.nombre;
    const small = document.createElement("div");
    small.className = "muted";
    small.textContent = r.detalle;
    titleBox.append(strong, small);

    // Prioridad -> pill
    const prioType = r.prioridad === "Alta" ? "warn" : (r.prioridad === "Baja" ? "info" : "");
    const prioPill = pill(r.prioridad, prioType || "info");

    // Fecha (marcar vencida)
    const fechaBox = document.createElement("div");
    fechaBox.textContent = r.fecha;
    if (vencida(r.fecha, r.estado)) {
      const overdue = pill("Vencida", "warn");
      overdue.style.marginLeft = ".5rem";
      fechaBox.appendChild(overdue);
    }

    // Estado -> pill
    const estadoType = r.estado === "Hecha" ? "ok" : (r.estado === "En progreso" ? "info" : "warn");
    const estadoPill = pill(r.estado, estadoType);

    // Acciones
    const actions = document.createElement("div");
    actions.className = "actions";
    const btnDone = document.createElement("button");
    btnDone.type = "button"; btnDone.className = "btn ghost";
    btnDone.textContent = "Marcar Hecha";
    btnDone.addEventListener("click", () => marcarHecha(r.id));

    const btnDel = document.createElement("button");
    btnDel.type = "button"; btnDel.className = "btn ghost";
    btnDel.textContent = "Eliminar";
    btnDel.setAttribute("aria-label", `Eliminar tarea ${r.nombre}`);
    btnDel.addEventListener("click", () => eliminar(r.id));

    if (r.estado !== "Hecha") actions.appendChild(btnDone);
    actions.appendChild(btnDel);

    tr.append(
      c(titleBox),
      c(r.responsable),
      c(prioPill),
      c(fechaBox),
      c(estadoPill),
      c(actions)
    );

    return tr;
  };

  const coincide = (r, q) => {
    if (!q) return true;
    const s = q.toLowerCase();
    return (
      r.nombre.toLowerCase().includes(s) ||
      r.responsable.toLowerCase().includes(s) ||
      r.detalle.toLowerCase().includes(s)
    );
  };

  const pasaFiltros = (r) => {
    const okEstado = !fEstado.value || r.estado === fEstado.value;
    const okPrio = !fPrio.value || r.prioridad === fPrio.value;
    return okEstado && okPrio;
  };

  const render = () => {
    const data = leer();
    tbody.innerHTML = "";

    const query = buscar.value.trim().toLowerCase();
    const filtrados = data.filter(r => coincide(r, query) && pasaFiltros(r));

    if (!filtrados.length) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 6; td.className = "table-empty"; td.innerText = "Sin registros";
      tr.appendChild(td); tbody.appendChild(tr);
    } else {
      filtrados.forEach(r => tbody.appendChild(filaDOM(r)));
    }

    // Totales
    tTotal.textContent = data.length;
    tPend.textContent  = data.filter(r => r.estado !== "Hecha").length;
    tVenc.textContent  = data.filter(r => vencida(r.fecha, r.estado)).length;
  };

  const marcarHecha = (id) => {
    const data = leer();
    const i = data.findIndex(r => r.id === id);
    if (i >= 0) {
      data[i].estado = "Hecha";
      guardar(data);
      render();
      msg.setAttribute("role","status");
      msg.textContent = "Tarea marcada como Hecha.";
    }
  };

  const eliminar = (id) => {
    const data = leer().filter(r => r.id !== id);
    guardar(data);
    render();
    msg.setAttribute("role","status");
    msg.textContent = "Tarea eliminada.";
  };

  // Eventos
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    limpiarMensajes();

    // limpiar aria-invalid
    campos.forEach(id => document.getElementById(id).removeAttribute("aria-invalid"));

    // Validación
    const errores = [];
    campos.forEach(id => {
      const el = document.getElementById(id);
      const v  = (id === "fecha") ? el.value : el.value.trim();
      if (!v) {
        el.setAttribute("aria-invalid","true");
        errores.push(`El campo ${el.labels?.[0]?.innerText || id} es obligatorio.`);
      }
    });

    // Fecha no en blanco y válida
    const f = document.getElementById("fecha").value;
    if (f && isNaN(new Date(`${f}T00:00:00`).getTime())) {
      errores.push("La fecha es inválida.");
      document.getElementById("fecha").setAttribute("aria-invalid","true");
    }

    if (errores.length) {
      msg.setAttribute("role","alert");
      msg.textContent = errores.join(" ");
      return;
    }

    const rec = {
      id: "T-" + Date.now(),
      nombre: val("nombre"),
      responsable: val("responsable"),
      prioridad: document.getElementById("prioridad").value,
      fecha: document.getElementById("fecha").value,
      detalle: val("detalle"),
      estado: document.getElementById("estado").value
    };

    const data = leer();
    data.unshift(rec);
    guardar(data);

    form.reset();
    document.getElementById("fecha").valueAsDate = new Date();
    render();

    msg.setAttribute("role","status");
    msg.textContent = "Tarea guardada correctamente.";
    document.getElementById("nombre").focus();
  });

  document.getElementById("limpiar").addEventListener("click", () => {
    form.reset();
    document.getElementById("fecha").valueAsDate = new Date();
    limpiarMensajes();
  });

  buscar.addEventListener("input", render);
  fEstado.addEventListener("change", render);
  fPrio.addEventListener("change", render);

  // Exportar CSV
  document.getElementById("exportar").addEventListener("click", () => {
    const data = leer();
    if (!data.length) {
      msg.setAttribute("role","alert");
      msg.textContent = "No hay datos para exportar.";
      return;
    }
    const headers = ["Título","Responsable","Prioridad","Fecha límite","Estado","Detalle"];
    const rows = data.map(d => [d.nombre, d.responsable, d.prioridad, d.fecha, d.estado, d.detalle]);
    const csv = [headers, ...rows].map(r => r.map(s => `"${String(s).replaceAll('"','""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], {type:"text/csv;charset=utf-8"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "tareas.csv";
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  });

  // Init
  document.getElementById("fecha").valueAsDate = new Date();
  render();
});
