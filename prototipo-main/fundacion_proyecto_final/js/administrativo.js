document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("form-administrativo");
  const nombreInput = document.getElementById("nombre");
  const detalleInput = document.getElementById("detalle");
  const tabla = document.getElementById("tablaDatos");
  const mensaje = document.getElementById("mensaje-adm");

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const nombre = nombreInput.value.trim();
    const detalle = detalleInput.value.trim();

    // Limpiar estados previos
    mensaje.textContent = "";
    nombreInput.removeAttribute("aria-invalid");
    detalleInput.removeAttribute("aria-invalid");

    // Validación
    let errores = [];
    if (!nombre) {
      nombreInput.setAttribute("aria-invalid", "true");
      errores.push("El campo 'Nombre' es obligatorio.");
    }
    if (!detalle) {
      detalleInput.setAttribute("aria-invalid", "true");
      errores.push("El campo 'Detalle' es obligatorio.");
    }

    if (errores.length > 0) {
      mensaje.setAttribute("role", "alert");
      mensaje.textContent = errores.join(" ");
      return;
    }

    // Crear nueva fila de forma segura
    const nuevaFila = document.createElement("tr");

    const tdNombre = document.createElement("td");
    tdNombre.innerText = nombre;
    nuevaFila.appendChild(tdNombre);

    const tdDetalle = document.createElement("td");
    tdDetalle.innerText = detalle;
    nuevaFila.appendChild(tdDetalle);

    tabla.appendChild(nuevaFila);

    mensaje.textContent = "Datos añadidos correctamente.";
    mensaje.setAttribute("role", "status");

    form.reset();
    nombreInput.focus();
  });
});
