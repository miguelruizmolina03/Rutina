/* Aplica el tema guardado antes de pintar, para que no parpadee. Script clásico y bloqueante a propósito. */
(function () {
  try {
    var data = JSON.parse(localStorage.getItem('rutina:v3') || 'null');
    var t = data && data.theme;
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
  } catch { /* sin acceso a localStorage: se usa el tema del sistema */ }
})();
