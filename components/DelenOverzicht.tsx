'use client';

import { useState } from 'react';
import { DEEL_IDS, DEEL_KLEUR, DEEL_VOORBEELD, delenVan, type DeelId } from '@/lib/iso3166-delen';
import type { Teksten } from '@/lib/i18n';
import type { Domein, Norm } from '@/lib/types';

interface Props {
  /** Normen binnen de huidige filters (niveau, soort, uitgeklapt domein) */
  normen: Norm[];
  /** Alle zichtbare normen, voor de weergave per domein */
  alleNormen: Norm[];
  domeinen: Domein[];
  gekozen: DeelId | null;
  onKies: (deel: DeelId | null) => void;
  onKiesNorm: (id: string) => void;
  teksten: Teksten;
}

export default function DelenOverzicht({ normen, alleNormen, domeinen, gekozen, onKies, onKiesNorm, teksten: t }: Props) {
  const [weergave, setWeergave] = useState<'totaal' | 'domein'>('totaal');
  const tel = (deel: DeelId, lijst: Norm[]) => lijst.filter((n) => delenVan(n).includes(deel)).length;
  const zichtbareDelen = DEEL_IDS.filter((d) => d !== 'leeg' || tel(d, normen) > 0);
  const max = Math.max(1, ...zichtbareDelen.map((d) => tel(d, normen)));
  const gekozenNormen = gekozen ? normen.filter((n) => delenVan(n).includes(gekozen)) : [];
  const label = (d: DeelId) => t.deel[d];

  const domeinRijen = domeinen
    .map((d) => ({ d, lijst: alleNormen.filter((n) => n.hoofddomein_id === d.id) }))
    .filter((r) => r.lijst.length > 0);

  return (
    <section className="kaart delen" aria-labelledby="delen-kop">
      <div className="delen-kop">
        <div>
          <h2 id="delen-kop">{t.delenKop}</h2>
          <p className="delen-sub">{t.delenSub(normen.length)}</p>
        </div>
        <div className="weergave-keuze" role="group" aria-label={t.weergave}>
          <button type="button" aria-pressed={weergave === 'totaal'} onClick={() => setWeergave('totaal')}>
            {t.delenTotaal}
          </button>
          <button
            type="button"
            aria-pressed={weergave === 'domein'}
            onClick={() => {
              setWeergave('domein');
              onKies(null);
            }}
          >
            {t.delenPerDomein}
          </button>
        </div>
      </div>

      {weergave === 'totaal' ? (
        <>
          <ul className="delen-lijst">
            {zichtbareDelen.map((d) => {
              const aantal = tel(d, normen);
              const pct = normen.length ? Math.round((aantal / normen.length) * 100) : 0;
              return (
                <li key={d}>
                  <button type="button" className="delen-rij" aria-pressed={gekozen === d} onClick={() => onKies(gekozen === d ? null : d)}>
                    <span className="delen-naam">
                      {label(d)}
                      {DEEL_VOORBEELD[d] && <span className="delen-voorbeeld">{DEEL_VOORBEELD[d]}</span>}
                    </span>
                    <span className="delen-spoor" aria-hidden="true">
                      <span className="delen-balk" style={{ width: `${(aantal / max) * 100}%`, background: DEEL_KLEUR[d] }} />
                    </span>
                    <span className="delen-getal">
                      {aantal} <span>{pct}%</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="delen-detail" aria-live="polite">
            {gekozen ? (
              <>
                <p className="delen-detail-kop">
                  {label(gekozen)} · {t.delenAantal(gekozenNormen.length)}
                </p>
                <div className="delen-chips">
                  {gekozenNormen.map((n) => (
                    <button key={n.id} type="button" className="delen-chip" onClick={() => onKiesNorm(n.id)}>
                      {n.code}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <p>{t.delenHint}</p>
            )}
          </div>
        </>
      ) : (
        <>
          <ul className="delen-lijst">
            {domeinRijen.map(({ d, lijst }) => {
              const segmenten = DEEL_IDS.map((deel) => ({ deel, aantal: tel(deel, lijst) })).filter((s) => s.aantal > 0);
              const totaal = segmenten.reduce((som, s) => som + s.aantal, 0) || 1;
              return (
                <li key={d.id} className="delen-rij statisch">
                  <span className="delen-naam">{d.naam}</span>
                  <span className="delen-spoor gestapeld" role="img" aria-label={segmenten.map((s) => `${label(s.deel)}: ${s.aantal}`).join(', ')}>
                    {segmenten.map((s) => (
                      <span key={s.deel} title={`${label(s.deel)}: ${s.aantal}`} style={{ width: `${(s.aantal / totaal) * 100}%`, background: DEEL_KLEUR[s.deel] }} />
                    ))}
                  </span>
                  <span className="delen-getal">
                    {lijst.length} <span>{lijst.length === 1 ? t.delenNorm : t.delenNormen}</span>
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="legenda">
            {DEEL_IDS.map((d) => (
              <span key={d}>
                <i style={{ background: DEEL_KLEUR[d], borderRadius: 2 }} />
                {label(d)}
              </span>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
