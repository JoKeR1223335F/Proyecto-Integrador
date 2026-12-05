/*
 * Comportamiento común del layout de administración.
 */
(function () {
  "use strict";

  const sidebar = document.getElementById("adminSidebar");
  const toggle = document.getElementById("adminMenuToggle");

  if (sidebar && toggle) {
    toggle.addEventListener("click", function () {
      sidebar.classList.toggle("open");
    });

    document.addEventListener("click", function (evento) {
      if (window.innerWidth > 992) return;
      if (sidebar.contains(evento.target) || toggle.contains(evento.target)) return;
      sidebar.classList.remove("open");
    });
  }
})();
