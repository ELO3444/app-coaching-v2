"use client";

function Puce({ label, valeur }) {
  if (!valeur) return null;
  return (
    <span className="chip">
      {label ? (
        <>
          {label} <b>{valeur}</b>
        </>
      ) : (
        valeur
      )}
    </span>
  );
}

export default function Exercice({
  exercice: e,
  index,
  nbSeries,
  urlVideo,
  precedent,
  fini,
  valeur,
  onChange,
  onRepos,
}) {
  /* Record : une charge du jour dépasse la meilleure jamais enregistrée. */
  const charges = [];
  for (let s = 1; s <= nbSeries; s++) charges.push(Number(valeur(s, "charge")) || 0);
  const record = precedent?.meilleure > 0 && Math.max(...charges) > precedent.meilleure;

  return (
    <article className={"ex" + (fini ? " fini" : "")}>
      <div className="ex-top">
        <div className="ex-i mono">{String(index + 1).padStart(2, "0")}</div>
        <div className="ex-n">
          {e.exercice}
          {record && <span className="pr">Record</span>}
        </div>
        <div className="ex-sr mono">
          {e.series}
          <em> × </em>
          {e.reps}
        </div>
      </div>

      <div className="chips">
        <Puce label="Tempo" valeur={e.tempo} />
        <Puce label="Repos" valeur={e.repos} />
        <Puce valeur={e.rir_rpe} />
        <Puce valeur={e.equipement} />
      </div>

      <div className="avant">
        <span className="k">La dernière fois</span>
        {precedent ? (
          <span className="v mono">
            {precedent.series.map((x, i) => (
              <span key={i}>
                {i > 0 && " · "}
                {x.kg}
                <s>×</s>
                {x.reps}
              </span>
            ))}
          </span>
        ) : (
          <span className="v" style={{ color: "#4A4F57" }}>
            première fois sur cet exercice
          </span>
        )}
      </div>

      <div className="series">
        <div className="entete-s">
          <span>Sér.</span>
          <span>Charge (kg)</span>
          <span>Reps</span>
        </div>
        {Array.from({ length: nbSeries }, (_, i) => {
          const n = i + 1;
          const p = precedent?.series.find((x) => x.n === n);
          const charge = valeur(n, "charge");
          const reps = valeur(n, "reps");
          return (
            <div className="serie" key={n}>
              <div className="num mono">{n}</div>
              <input
                type="number"
                step="0.5"
                inputMode="decimal"
                className={charge !== "" ? "rempli" : ""}
                placeholder={p && p.kg !== "" ? String(p.kg) : "kg"}
                value={charge}
                onChange={(ev) => onChange(n, "charge", ev.target.value)}
                aria-label={`${e.exercice}, série ${n}, charge en kilos`}
              />
              <input
                type="number"
                inputMode="numeric"
                className={reps !== "" ? "rempli" : ""}
                placeholder={p && p.reps !== "" ? String(p.reps) : "reps"}
                value={reps}
                onChange={(ev) => onChange(n, "reps", ev.target.value)}
                aria-label={`${e.exercice}, série ${n}, répétitions`}
              />
            </div>
          );
        })}
      </div>

      <div className="pied">
        {urlVideo && (
          <a href={urlVideo} target="_blank" rel="noopener noreferrer">
            ▶ Technique
          </a>
        )}
        <button type="button" className="go-chrono" onClick={onRepos}>
          ⏱ Repos
        </button>
      </div>
    </article>
  );
}
