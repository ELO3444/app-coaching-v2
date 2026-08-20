"use client";

import { NOTES, MOTS, SENS_NOTE, INVERSEES, RAMPE } from "@/lib/constantes";

function Courbe({ poids }) {
  if (poids.length < 2)
    return (
      <figure>
        <figcaption>Tes 12 dernières pesées</figcaption>
        <p className="vide">Deux pesées et ta courbe démarre. Une seule ne raconte rien.</p>
      </figure>
    );

  const v = poids.map((p) => p.poids);
  const min = Math.min(...v) - 0.4;
  const max = Math.max(...v) + 0.4;
  const n = v.length;
  const x = (i) => 8 + i * (304 / (n - 1));
  const y = (p) => 78 - ((p - min) / (max - min)) * 62;
  const d = v.map((p, i) => (i ? " L" : "M") + x(i).toFixed(1) + " " + y(p).toFixed(1)).join("");

  return (
    <figure>
      <figcaption>Tes 12 dernières pesées</figcaption>
      <svg className="courbe" viewBox="0 0 320 88" role="img" aria-label="Évolution du poids">
        <path d={d} fill="none" stroke="var(--accent)" strokeWidth="2" />
        {v.map((p, i) => (
          <circle
            key={i}
            cx={x(i).toFixed(1)}
            cy={y(p).toFixed(1)}
            r={i === n - 1 ? 3.5 : 2}
            fill={i === n - 1 ? "#fff" : "#767C85"}
          />
        ))}
        <text x="8" y="12" fill="#767C85" fontSize="9">
          {max.toFixed(1)} kg
        </text>
      </svg>
    </figure>
  );
}

function Objectif({ athlete, poids }) {
  const dep = Number(athlete?.poids_depart) || 0;
  const cib = Number(athlete?.poids_cible) || 0;
  const dernier = poids.length ? poids[poids.length - 1].poids : null;
  const act = dernier ?? dep;
  const sens = cib > dep ? 1 : -1;
  const total = Math.abs(cib - dep);
  const fait = Math.max(0, (act - dep) * sens);
  const ecart = Math.abs(act - dep);

  return (
    <div className="objectif">
      <div className="haut">
        <div className="gros mono">
          {dernier !== null ? act.toFixed(1) : "—"}
          <small> kg</small>
        </div>
        <div
          className="delta"
          style={{ color: fait > 0 ? "var(--n5)" : "var(--n1)" }}
        >
          {dernier !== null && ecart > 0.05
            ? (act < dep ? "−" : "+") + ecart.toFixed(1) + " kg"
            : ""}
        </div>
        <div className="kpi">
          <div className="k">Reste</div>
          <div className="v mono">
            {total ? Math.max(0, total - fait).toFixed(1) + " kg" : "—"}
          </div>
        </div>
      </div>
      <div className="piste">
        <div className="rail">
          <i style={{ width: total ? Math.min(100, (fait / total) * 100) + "%" : 0 }} />
        </div>
        <div className="bornes">
          <span>{dep ? dep.toFixed(1) + " kg" : "—"}</span>
          <span>{cib ? cib.toFixed(1) + " kg" : "—"}</span>
        </div>
      </div>
    </div>
  );
}

export default function Suivi({ athlete, poids, mesures, setMesures, notes, setNotes }) {
  const maj = (champ) => (e) => setMesures({ ...mesures, [champ]: e.target.value });

  return (
    <div>
      <Objectif athlete={athlete} poids={poids} />
      <Courbe poids={poids} />

      <div className="sect">
        <h2>Mesures</h2>
        <span>ce matin, à jeun</span>
      </div>

      <div className="champ">
        <div className="lbl">
          Poids <small>en kg</small>
        </div>
        <input
          type="number"
          step="0.1"
          inputMode="decimal"
          placeholder="—"
          value={mesures.poids}
          onChange={maj("poids")}
        />
      </div>

      <div className="champ">
        <div className="lbl">Séance réalisée</div>
        <select value={mesures.fait} onChange={maj("fait")}>
          <option value="">—</option>
          <option>Oui</option>
          <option>Non</option>
        </select>
      </div>

      <div className="champ">
        <div className="lbl">
          Cardio <small>minutes</small>
        </div>
        <input
          type="number"
          inputMode="numeric"
          placeholder="—"
          value={mesures.cardio}
          onChange={maj("cardio")}
        />
      </div>

      <div className="champ">
        <div className="lbl">
          Pas <small>total de la journée</small>
        </div>
        <input
          type="number"
          inputMode="numeric"
          placeholder="—"
          value={mesures.pas}
          onChange={maj("pas")}
        />
      </div>

      <div className="sect" style={{ marginTop: 22 }}>
        <h2>Ressenti</h2>
        <span>0 = mauvais · 5 = excellent</span>
      </div>

      {NOTES.map((l) => {
        const choisie = notes[l];
        return (
          <div className="champ note" key={l}>
            <div className="lbl">
              {l}
              <small className="mot-note">
                {choisie === undefined ? SENS_NOTE[l] : MOTS[l][choisie]}
              </small>
            </div>
            <div className="scale" role="group" aria-label={`${l}, de 0 à 5`}>
              {[0, 1, 2, 3, 4, 5].map((v) => {
                const actif = choisie === v;
                /* Le stress se lit à l'envers : 0 est vert, 5 est rouge. */
                const rang = INVERSEES.includes(l) ? 5 - v : v;
                return (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={actif}
                    title={MOTS[l][v]}
                    style={actif ? { background: `var(${RAMPE[rang]})` } : undefined}
                    onClick={() => setNotes({ ...notes, [l]: v })}
                  >
                    {v}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}

      <div className="sect" style={{ marginTop: 22 }}>
        <h2>Note du jour</h2>
      </div>
      <textarea
        placeholder="Douleur, sommeil, écart alimentaire, contexte…"
        value={mesures.note}
        onChange={maj("note")}
      />
    </div>
  );
}
