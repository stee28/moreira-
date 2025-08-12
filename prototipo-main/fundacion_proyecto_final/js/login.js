// Accesibilidad: mensajes en aria-live
const live = document.getElementById('mensajes');
const form = document.getElementById('loginForm');
const user = document.getElementById('username');
const pass = document.getElementById('password');
const role = document.getElementById('role');
const remember = document.getElementById('remember');

// Mostrar / ocultar contraseña
const toggle = document.getElementById('togglePass');
if (toggle && pass) {
  toggle.addEventListener('click', () => {
    const isText = pass.type === 'text';
    pass.type = isText ? 'password' : 'text';
    toggle.textContent = isText ? 'Mostrar' : 'Ocultar';
    toggle.setAttribute('aria-pressed', String(!isText));
    pass.focus();
  });
}

// Validación simple y redirección por rol
form.addEventListener('submit', (e) => {
  e.preventDefault();
  let hasError = false;

  // Reset estados
  [user, pass, role].forEach(el => el.removeAttribute('aria-invalid'));
  live.textContent = '';

  if (!user.value.trim()) {
    user.setAttribute('aria-invalid', 'true');
    hasError = true;
  }
  if (!pass.value || pass.value.length < 6) {
    pass.setAttribute('aria-invalid', 'true');
    hasError = true;
  }
  if (!role.value) {
    role.setAttribute('aria-invalid', 'true');
    hasError = true;
  }

  if (hasError) {
    live.setAttribute('role', 'alert');
    live.textContent = 'Revise los campos marcados. La contraseña debe tener al menos 6 caracteres.';
    return;
  }

  // Guardar "recordarme" en localStorage si corresponde
  if (remember.checked) {
    localStorage.setItem('fundacion_user', JSON.stringify({
      username: user.value.trim(),
      role: role.value
    }));
  } else {
    localStorage.removeItem('fundacion_user');
  }

  // Redirección por rol (ajústalo a tu estructura)
  switch (role.value) {
    case 'admin':
      window.location.href = 'dashboard-admin.html';
      break;
    case 'personal':
      window.location.href = 'dashboard-personal.html';
      break;
    default:
      window.location.href = 'dashboard-voluntario.html';
  }
});

// Autocompletar si existe "recordarme"
window.addEventListener('DOMContentLoaded', () => {
  try {
    const saved = JSON.parse(localStorage.getItem('fundacion_user'));
    if (saved?.username) {
      user.value = saved.username;
    }
    if (saved?.role) {
      role.value = saved.role;
    }
  } catch {}
});
