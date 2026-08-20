"use client";

import { useEffect, useRef, useState } from "react";

/* « 120 s » → 120. Sans indication, on part sur 90 secondes. */
const secondes = (repos) => parseInt(String(repos).replace(/[^0-9]/g, ""), 10) || 90;

export default function Chrono({ chrono, onArret }) {
  const [reste, setReste] = useState(0);
  const [total, setTotal] = useState(0);
  const fermeture = useRef(null);

  useEffect(() => {
    clearTimeout(fermeture.current);
    if (!chrono) return;

    const t = secondes(chrono.repos);
    setTotal(t);
    setReste(t);

    const id = setInterval(() => {
      setReste((r) => {
        if (r <= 1) {
          clearInterval(id);
          fermeture.current = setTimeout(onArret, 2500);
          return 0;
        }
        return r - 1;
      });
    }, 1000);

    return () => {
      clearInterval(id);
      clearTimeout(fermeture.current);
    };
  }, [chrono]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!chrono) return null;

  const m = Math.floor(reste / 60);
  const s = String(reste % 60).padStart(2, "0");

  return (
    <div className="chrono on">
      <div className="in">
        <div className="box">
          <div>
            <div className="lbl">Repos</div>
            <div style={{ fontSize: 12, color: "#767C85" }}>{chrono.nom}</div>
          </div>
          <div className="t">{reste > 0 ? `${m}:${s}` : "C'est reparti"}</div>
          <button type="button" className="stop" onClick={onArret}>
            Arrêter
          </button>
        </div>
        <div className="prog">
          <i style={{ width: total ? (reste / total) * 100 + "%" : 0 }} />
        </div>
      </div>
    </div>
  );
}
