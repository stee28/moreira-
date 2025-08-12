document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("form-expedientes");
  const mensaje = document.getElementById("mensaje-ece");
  const tbody = document.getElementById("tablaExpedientes");
  const buscar = document.getElementById("buscar");
  const btnExportar = document.getElementById("exportarCsv");
  const btnLimpiar = document.getElementById("limpiarTodo");

  const k = "ece_records_v1";

  const getVal = id => document.getElementById(id).value.trim();

  const leer = () => {
    try { return JSON.parse(localStorage.getItem(k)) || []; }
    catch { return []; }
  };
  const guardar = (arr) => localStorage.setItem(k, JSON.stringify(arr));

  const generarId = () => "ECE-" + Date.now();

  const limpiarMensajes = () => {
    mensaje.removeAttribute("role");
    mensaje.textContent = "";
  };

  const filaDOM = (item) => {
    const tr = document.createElement("tr");

    const c = (txt) => {
      const td = document.createElement("td");
      td.innerText = txt; // seguro contra HTML
      return td;
    };

    tr.append(
      c(item.id),
      c(item.paciente),
      c(item.documento),
      c(item.fecha),
      c(item.diagnostico),
      c(item.estado)
    );

    const tdAcc = document.createElement("td");
    const btnDel = document.createElement("button");
    btnDel.type = "button";
    btnDel.className = "btn ghost";
    btnDel.innerText = "Eliminar";
    btnDel.setAttribute("aria-label", `Eliminar expediente ${item.id}`);
    btnDel.addEventListener("click", () => eliminar(item.id));

    tdAcc.appendChild(btnDel);
    tr.appendChild(tdAcc);

    return tr;
  };

  const render = (filtro = "") => {
    const data = leer();
    tbody.innerHTML = "";
    const q = filtro.toLowerCase();
    data
      .filter(x =>
        !q ||
        x.paciente.toLowerCase().includes(q) ||
        x.documento.toLowerCase().includes(q) ||
        x.diagnostico.toLowerCase().includes(q) ||
        x.estado.toLowerCase().includes(q)
      )
      .forEach(x => tbody.appendChild(filaDOM(x)));

    if (!tbody.children.length) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 7;
      td.className = "muted";
      td.innerText = "No hay expedientes que coincidan.";
      tr.appendChild(td);
      tbody.appendChild(tr);
    }
  };

  const eliminar = (id) => {
    const data = leer().filter(x => x.id !== id);
    guardar(data);
    render(buscar.value);
    mensaje.setAttribute("role", "status");
    mensaje.textContent = `Expediente ${id} eliminado.`;
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    limpiarMensajes();

    // Inputs
    const paciente = getVal("paciente");
    const documento = getVal("documento");
    const fecha = getVal("fecha");
    const diagnostico = getVal("diagnostico");
    const estado = document.getElementById("estado").value;

    // Reset aria-invalid
    ["paciente","documento","fecha","diagnostico","estado"].forEach(id =>
      document.getElementById(id).removeAttribute("aria-invalid")
    );

    // Validación
    const errores = [];
    if (!paciente) { errores.push("Paciente es obligatorio."); document.getElementById("paciente").setAttribute("aria-invalid","true"); }
    if (!documento) { errores.push("Documento es obligatorio."); document.getElementById("documento").setAttribute("aria-invalid","true"); }
    if (!fecha) { errores.push("Fecha es obligatoria."); document.getElementById("fecha").setAttribute("aria-invalid","true"); }
    if (!diagnostico) { errores.push("Diagnóstico es obligatorio."); document.getElementById("diagnostico").setAttribute("aria-invalid","true"); }

    if (errores.length) {
      mensaje.setAttribute("role", "alert");
      mensaje.textContent = errores.join(" ");
      return;
    }

    const nuevo = { id: generarId(), paciente, documento, fecha, diagnostico, estado };
    const data = leer();
    data.unshift(nuevo); // al inicio
    guardar(data);

    render(buscar.value);
    form.reset();

    // Poner fecha actual por conveniencia
    document.getElementById("fecha").valueAsDate = new Date();

    mensaje.setAttribute("role", "status");
    mensaje.textContent = `Expediente ${nuevo.id} guardado correctamente.`;
    document.getElementById("paciente").focus();
  });

  // Buscar
  buscar.addEventListener("input", (e) => render(e.target.value));

  // Exportar CSV
  btnExportar.addEventListener("click", () => {
    const data = leer();
    if (!data.length) { mensaje.setAttribute("role","alert"); mensaje.textContent="No hay datos para exportar."; return; }
    const headers = ["Nº ECE","Paciente","Documento","Fecha","Diagnóstico","Estado"];
    const rows = data.map(d => [d.id,d.paciente,d.documento,d.fecha,d.diagnostico,d.estado]);
    const csv = [headers, ...rows].map(r => r.map(s =>
      `"${String(s).replaceAll('"','""')}"`
    ).join(",")).join("\n");
    const blob = new Blob([csv], {type:"text/csv;charset=utf-8"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "expedientes.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  // Borrar todo
  btnLimpiar.addEventListener("click", () => {
    if (!confirm("¿Seguro que deseas borrar todos los expedientes?")) return;
    localStorage.removeItem(k);
    render();
    mensaje.setAttribute("role","status");
    mensaje.textContent = "Se borraron todos los expedientes.";
  });

  // Inicialización
  document.getElementById("fecha").valueAsDate = new Date();
  render();
});
