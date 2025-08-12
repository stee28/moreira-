document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEY = "operaciones_v1";

  // Elementos base
  const form = document.getElementById("form-operaciones");
  const nombreInput = document.getElementById("nombre");
  const detalleInput = document.getElementById("detalle");
  const tbody = document.getElementById("tablaDatos");

  // Opcionales
  const msg = document.getElementById("mensaje-operaciones"); // <div id="mensaje-operaciones" aria-live="polite"></div>
  const search = document.getElementById("buscar-operaciones"); // <input id="buscar-operaciones" type="search">
  const exportBtn = document.getElementById("exportar-operaciones"); // <button id="exportar-operaciones">Exportar CSV</button>

  if (!form || !nombreInput || !detalleInput || !tbody) return;

  // --- Estado (persistencia) ---
  let items = [];
  try {
    items = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    items = [];
  }

  const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(items));

  // --- Utils de UI ---
  const announce = (text, type = "status") => {
    if (!msg) return;
    msg.textContent = text || "";
    msg.setAttribute("role", type === "error" ? "alert" : "status");
  };

  const setInvalid = (el, invalid = true) => {
    if (!el) return;
    if (invalid) el.setAttribute("aria-invalid", "true");
    else el.removeAttribute("aria-invalid");
  };

  const limpiarForm = () => {
    form.reset();
    setInvalid(nombreInput, false);
    setInvalid(detalleInput, false);
    nombreInput.focus();
  };

  // --- Render ---
  const render = (filtro = "") => {
    // Limpia tbody de forma segura
    while (tbody.firstChild) tbody.removeChild(tbody.firstChild);

    const q = filtro.trim().toLowerCase();
    const visibles = items.filter(i =>
      !q ||
      i.nombre.toLowerCase().includes(q) ||
      i.detalle.toLowerCase().includes(q)
    );

    if (visibles.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 3;
      td.className = "muted";
      td.textContent = "Sin registros.";
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    visibles.forEach(i => {
      const tr = document.createElement("tr");
      tr.dataset.id = i.id;

      const tdNombre = document.createElement("td");
      tdNombre.textContent = i.nombre;

      const tdDetalle = document.createElement("td");
      tdDetalle.textContent = i.detalle;

      const tdAcciones = document.createElement("td");
      tdAcciones.className = "actions";

      const btnEditar = document.createElement("button");
      btnEditar.type = "button";
      btnEditar.className = "btn ghost";
      btnEditar.textContent = "Editar";
      btnEditar.setAttribute("aria-label", `Editar ${i.nombre}`);
      btnEditar.dataset.action = "edit";

      const btnEliminar = document.createElement("button");
      btnEliminar.type = "button";
      btnEliminar.className = "btn ghost";
      btnEliminar.textContent = "Eliminar";
      btnEliminar.setAttribute("aria-label", `Eliminar ${i.nombre}`);
      btnEliminar.dataset.action = "delete";

      tdAcciones.appendChild(btnEditar);
      tdAcciones.appendChild(btnEliminar);

      tr.appendChild(tdNombre);
      tr.appendChild(tdDetalle);
      tr.appendChild(tdAcciones);

      tbody.appendChild(tr);
    });
  };

  // --- Crear/actualizar ---
  let editId = null; // si no es null, estamos editando ese registro

  const upsert = (payload) => {
    if (editId) {
      items = items.map(it => it.id === editId ? { ...it, ...payload, id: editId } : it);
      announce("Registro actualizado.");
      editId = null;
    } else {
      const rec = { id: `OP-${Date.now()}`, ...payload };
      items = [rec, ...items];
      announce("Operación registrada.");
    }
    save();
    render(search?.value || "");
  };

  // --- Submit ---
  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const nombre = nombreInput.value.trim();
    const detalle = detalleInput.value.trim();

    // reset estados previos
    announce("");
    setInvalid(nombreInput, false);
    setInvalid(detalleInput, false);

    // Validación
    let errores = [];
    if (!nombre) { setInvalid(nombreInput, true); errores.push("‘Nombre’ es obligatorio."); }
    if (!detalle) { setInvalid(detalleInput, true); errores.push("‘Detalle’ es obligatorio."); }

    if (errores.length > 0) {
      announce(errores.join(" "), "error");
      return;
    }

    upsert({ nombre, detalle });
    limpiarForm();
  });

  // --- Delegación de acciones en la tabla ---
  tbody.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    const tr = btn.closest("tr");
    const id = tr?.dataset?.id;
    if (!id) return;

    const action = btn.dataset.action;
    const current = items.find(i => i.id === id);
    if (!current) return;

    if (action === "delete") {
      items = items.filter(i => i.id !== id);
      save();
      render(search?.value || "");
      announce("Registro eliminado.");
    }

    if (action === "edit") {
      // Carga datos en el formulario para editar
      nombreInput.value = current.nombre;
      detalleInput.value = current.detalle;
      editId = id;
      announce(`Editando: ${current.nombre}`);
      nombreInput.focus();
    }
  });

  // --- Búsqueda en vivo (opcional) ---
  if (search) {
    search.addEventListener("input", () => {
      render(search.value);
    });
  }

  // --- Exportar CSV (opcional) ---
  const toCSV = (rows) => {
    const header = ["Nombre", "Detalle"];
    const data = rows.map(r => [r.nombre, r.detalle]);
    const all = [header, ...data]
      .map(line => line.map(v => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    return new Blob([all], { type: "text/csv;charset=utf-8;" });
  };

  const downloadBlob = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  if (exportBtn) {
    exportBtn.addEventListener("click", () => {
      const blob = toCSV(items);
      downloadBlob(blob, "operaciones.csv");
      announce("Exportado a CSV.");
    });
  }

  // Primer render
  render();
});
