// =========================================================
// CONFIGURACIÓN SMARTLINK ADSTERRA (1 VEZ POR SESIÓN)
// =========================================================
const ADSTERRA_SMARTLINK_URL = "PEGA_AQUI_TU_URL_DE_SMARTLINK_ADSTERRA";
const SMARTLINK_SESSION_KEY = "fc_smartlink_triggered_v1";

window.triggerSmartlinkOnce = function () {
  if (!ADSTERRA_SMARTLINK_URL || ADSTERRA_SMARTLINK_URL.includes("PEGA_AQUI")) return;

  try {
    if (!sessionStorage.getItem(SMARTLINK_SESSION_KEY)) {
      sessionStorage.setItem(SMARTLINK_SESSION_KEY, "true");
      window.open(ADSTERRA_SMARTLINK_URL, "_blank", "noopener,noreferrer");
    }
  } catch (e) {
    if (!window.__fcSmartlinkFired) {
      window.__fcSmartlinkFired = true;
      window.open(ADSTERRA_SMARTLINK_URL, "_blank", "noopener,noreferrer");
    }
  }
};
