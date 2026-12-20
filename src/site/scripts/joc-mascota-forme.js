// Ajutorul care face formele mascotelor pe alt fir, ca pagina să nu se oprească nicio clipă (vezi joc-mascota.js).
import { FORMELE, pregateste } from "./joc-mascota-trup.js";

self.onmessage = ({ data: cine }) => {
  for (const nume of FORMELE[cine]) {
    const { P, N, I, T } = pregateste(nume), f = { P: P.slice(), N: N.slice(), I: I.slice(), ...(T ? { T: T.slice() } : {}) };
    self.postMessage({ cine, nume, f }, [f.P.buffer, f.N.buffer, f.I.buffer, ...(f.T ? [f.T.buffer] : [])]);
  }
};
