window.viajoFetch = async function (url, opciones = {}) {
  const metodo = (opciones.method || "GET").toUpperCase();
  if (new URL(url, window.location.href).origin === window.location.origin
      && !["GET", "HEAD", "OPTIONS"].includes(metodo)) {
    const respuesta = await fetch("/api/csrf", { cache: "no-store" });
    if (!respuesta.ok) throw new Error("No se pudo verificar la sesión.");
    const { headerName, token } = await respuesta.json();
    const headers = new Headers(opciones.headers);
    headers.set(headerName, token);
    opciones = { ...opciones, headers };
  }
  return fetch(url, opciones);
};
