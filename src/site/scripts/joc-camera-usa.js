// Ușa spre camera „Cu colegii”, din jocurile de unul singur: ține minte jocul și alegerile, apoi #camera.
// joc-camera.js le citește o singură dată (cel mult 10 minute) și deschide „Fă o cameră” cu ele.
export function spreCamera(joc, setari = {}) {
  try { sessionStorage.setItem("camera:pregatit", JSON.stringify({ joc, setari, la: Date.now() })); }
  catch { /* fără memorie: se alege din nou */ }
  location.hash = "camera";
}
