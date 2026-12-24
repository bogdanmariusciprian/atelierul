// Ușa spre camera „Cu colegii”, din jocuri: ține minte ce ai ales acolo, apoi #camera. joc-camera.js citește o
// singură dată (cel mult 10 minute): cu un cod intră direct în cameră; altfel deschide „Fă o cameră”, cu jocul și
// tema alese.
const mergi = (ce) => {
  try { sessionStorage.setItem("camera:pregatit", JSON.stringify({ ...ce, la: Date.now() })); }
  catch { /* fără memorie: se alege din nou */ }
  location.hash = ce.cod ? `camera=${ce.cod}` : "camera"; // codul și în adresă: dacă memoria nu ajunge, e deja în câmp
};
export const spreCamera = (joc, setari = {}) => mergi({ joc, setari });
/** Codul scris de elev în joc: apăsarea lui „Intră” ajunge, nu mai cere încă una. */
export const spreCod = (cod) => mergi({ cod });
