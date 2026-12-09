'use client';

import { useMemo } from 'react';
import { NIVEAU_KLEUR } from '@/lib/labels';
import { berekenWeb, DOMEIN_B, ondertitel, WEB_B } from '@/lib/web-layout';
import type { Domein, Norm, Relatie } from '@/lib/types';
import type { Teksten } from '@/lib/i18n';

interface Props {
  domeinen: Domein[];
  normen: Norm[];
  relaties: Relatie[];
  geselecteerd: string | null;
  /** null = alleen domeinen, 'alle' = alles uitgeklapt, anders het id van het uitgeklapte domein */
  uitklap: string | null;
  zichtbaar: (n: Norm) => boolean;
  onKies: (id: string) => void;
  onKiesDomein: (id: string) => void;
  teksten: Teksten;
}

const pct = (v: number, max: number) => `${(v / max) * 100}%`;

export default function Spinnenweb({
  domeinen,
  normen,
  relaties,
  geselecteerd,
  uitklap,
  zichtbaar,
  onKies,
  onKiesDomein,
  teksten: t,
}: Props) {
  const { domeinKnopen, knopen, takken, hoogte, midden } = useMemo(
    () => berekenWeb(domeinen, normen, relaties, uitklap),
    [domeinen, normen, relaties, uitklap]
  );
  const perId = useMemo(() => Object.fromEntries(normen.map((n) => [n.id, n])), [normen]);

  const gefocust = uitklap !== null && uitklap !== 'alle' ? uitklap : null;
  // In de focusweergave treden de andere domeinen terug
  const domeinActief = (id: string) => gefocust === null || gefocust === id;
  const normActief = (n: Norm) => zichtbaar(n);

  return (
    <div className="web" style={{ aspectRatio: `${WEB_B} / ${Math.round(hoogte)}` }}>
      <svg viewBox={`0 0 ${WEB_B} ${hoogte}`} role="img" aria-label={t.kaartAria}>
        {/* ISO 3166 → domeinen */}
        {domeinKnopen.map((d) => (
          <line
            key={`s-${d.id}`}
            x1={midden.x}
            y1={midden.y}
            x2={d.punt.x}
            y2={d.punt.y}
            stroke="#9AA3AF"
            strokeWidth={2}
            opacity={domeinActief(d.id) ? 1 : 0.2}
          />
        ))}

        {/* Domein → norm, en norm → norm die erop voortbouwt */}
        {takken.map((t) => {
          const n = perId[t.normId];
          if (!n) return null;
          return (
            <path
              key={t.id}
              className="tak"
              d={t.d}
              fill="none"
              stroke={NIVEAU_KLEUR[n.niveau]}
              strokeWidth={t.soort === 'domein' ? 1.8 : 2.2}
              strokeDasharray={n.gebruikt_iso3166 ? undefined : '6 5'}
              opacity={normActief(n) ? (t.kopie ? 0.6 : 1) : 0.12}
            />
          );
        })}
      </svg>

      <div className="web-midden" aria-hidden="true" style={{ top: `${(midden.y / hoogte) * 100}%` }}>
        <b>ISO 3166</b>
        <span>{t.landencodes}</span>
      </div>

      {domeinKnopen.map((d) => (
        <button
          key={d.id}
          type="button"
          className={gefocust !== null && gefocust !== d.id ? 'domein-knoop terug' : 'domein-knoop'}
          aria-pressed={gefocust === d.id}
          aria-expanded={uitklap === 'alle' || gefocust === d.id}
          aria-label={t.domeinAria(d.naam, d.aantal, gefocust === d.id)}
          onClick={() => onKiesDomein(d.id)}
          style={{
            left: pct(d.punt.x, WEB_B),
            top: pct(d.punt.y, hoogte),
            width: pct(DOMEIN_B, WEB_B),
            opacity: domeinActief(d.id) ? 1 : 0.55,
          }}
        >
          <span className="domein-teken" aria-hidden="true">{uitklap === 'alle' || gefocust === d.id ? '−' : '+'}</span>
          <span className="domein-naam">{d.naam}</span>
          <span className="domein-aantal">{d.aantal}</span>
        </button>
      ))}

      {knopen.map((k) => {
        const n = perId[k.normId];
        if (!n) return null;
        const kleur = NIVEAU_KLEUR[n.niveau];
        const gekozen = n.id === geselecteerd;
        const klassen = ['knoop-stip', n.formeel ? '' : 'informeel', n.gebruikt_iso3166 ? '' : 'indirect'].join(' ').trim();
        return (
          <button
            key={k.sleutel}
            type="button"
            className={['knoop', k.kopie ? 'kopie' : '', k.rij ? `rij ${k.rij}` : ''].filter(Boolean).join(' ')}
            aria-pressed={gekozen}
            aria-label={`${n.code} – ${n.titel}${k.kopie ? t.kopieAria : ''}`}
            onClick={() => onKies(n.id)}
            style={{ left: pct(k.x, WEB_B), top: pct(k.y, hoogte), opacity: normActief(n) ? 1 : 0.15 }}
          >
            <span className={klassen} style={{ borderColor: kleur, background: gekozen ? kleur : '#fff' }} />
            <span className="knoop-tekst">
              <span className="knoop-label">{n.code}</span>
              <span className="knoop-sub">{ondertitel(n)}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
