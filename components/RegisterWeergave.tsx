'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Spinnenweb from './Spinnenweb';
import DelenOverzicht from './DelenOverzicht';
import ExportKnop from './ExportKnop';
import { delenVan, type DeelId } from '@/lib/iso3166-delen';
import { NIVEAU_KLEUR } from '@/lib/labels';
import { TEKSTEN, type Taal } from '@/lib/i18n';
import { volledigeTitel, type Domein, type Niveau, type Norm, type Relatie } from '@/lib/types';

type NiveauFilter = 'alle' | Niveau;
type SoortFilter = 'alle' | 'formeel' | 'informeel';

interface Props {
  domeinen: Domein[];
  normen: Norm[];
  relaties: Relatie[];
  taal: Taal;
}

export default function RegisterWeergave({ domeinen, normen, relaties, taal }: Props) {
  const t = TEKSTEN[taal];
  // Startbeeld: geen norm geselecteerd, alle domeinen ingeklapt
  const [geselecteerd, setGeselecteerd] = useState<string | null>(null);
  const [niveau, setNiveau] = useState<NiveauFilter>('alle');
  const [soort, setSoort] = useState<SoortFilter>('alle');
  /** null = alleen domeinen, 'alle' = alles uitgeklapt, anders het id van het uitgeklapte domein */
  const [uitklap, setUitklap] = useState<string | null>(null);
  const ladeRef = useRef<HTMLElement>(null);
  const kaartRef = useRef<HTMLDivElement>(null);

  const domeinNaam = useMemo(() => Object.fromEntries(domeinen.map((d) => [d.id, d.naam])), [domeinen]);
  const perId = useMemo(() => Object.fromEntries(normen.map((n) => [n.id, n])), [normen]);

  const [gekozenDeel, setGekozenDeel] = useState<DeelId | null>(null);
  const binnenFilters = (n: Norm) =>
    (niveau === 'alle' || n.niveau === niveau) && (soort === 'alle' || (soort === 'formeel') === n.formeel);
  // Op de kaart: wat buiten de filters of buiten het gekozen deel van ISO 3166 valt, wordt grijs
  const zichtbaar = (n: Norm) => binnenFilters(n) && (gekozenDeel === null || delenVan(n).includes(gekozenDeel));


  const domeinenVan = (n: Norm) =>
    [n.hoofddomein_id, ...n.extra_domein_ids]
      .filter((id): id is string => !!id && !!domeinNaam[id])
      .map((id) => domeinNaam[id])
      .join(', ') || '—';


  const huidig = geselecteerd ? perId[geselecteerd] : undefined;
  const huidigeRelaties = huidig
    ? relaties
        .filter((r) => r.van_norm_id === huidig.id || r.naar_norm_id === huidig.id)
        .map((r) => {
          const uit = r.van_norm_id === huidig.id;
          const ander = perId[uit ? r.naar_norm_id : r.van_norm_id];
          return { r, uit, ander };
        })
        .filter((x) => !!x.ander)
    : [];

  const kies = (id: string) => setGeselecteerd(id);
  // Vanuit het detailpaneel naar een andere norm: klap zo nodig het domein van die norm uit
  const kiesEnToon = (id: string) => {
    setGeselecteerd(id);
    const doel = perId[id];
    if (uitklap !== 'alle' && doel?.hoofddomein_id && doel.hoofddomein_id !== uitklap) setUitklap(doel.hoofddomein_id);
  };
  const kiesDomein = (id: string) => setUitklap((huidigeStand) => (huidigeStand === id ? null : id));
  const sluit = () => setGeselecteerd(null);
  const gefocust = uitklap !== null && uitklap !== 'alle' ? uitklap : null;

  // Paneel: focus erheen bij openen, Escape sluit
  const wasOpen = useRef(false);
  useEffect(() => {
    const open = geselecteerd !== null;
    if (open && !wasOpen.current) ladeRef.current?.focus();
    wasOpen.current = open;
    if (!open) return;
    const toets = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setGeselecteerd(null);
    };
    window.addEventListener('keydown', toets);
    return () => window.removeEventListener('keydown', toets);
  }, [geselecteerd]);

  return (
    <>
      <section className="sectie intro" style={{ paddingTop: 48 }}>
        <p className="bovenregel">{t.bovenregel}</p>
        <h1>{t.kop}</h1>
        <p className="lead">{t.intro}</p>
      </section>

      <section id="web" className={huidig ? 'sectie web-rij lade-open' : 'sectie web-rij'}>
        <div className="kaart web-kaart" ref={kaartRef}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 22 }}>{t.kaartTitel}</h2>
            <div className="kaart-acties">
            <ExportKnop doel={kaartRef} teksten={t} />
            <div className="weergave-keuze niet-exporteren" role="group" aria-label={t.weergave}>
              <button type="button" aria-pressed={uitklap !== 'alle'} onClick={() => setUitklap(null)}>
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="8" cy="8" r="2.2" />
                  <circle cx="8" cy="2" r="1.3" />
                  <circle cx="13.2" cy="11" r="1.3" />
                  <circle cx="2.8" cy="11" r="1.3" />
                </svg>
                {t.ingeklapt}
              </button>
              <button type="button" aria-pressed={uitklap === 'alle'} onClick={() => setUitklap('alle')}>
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <circle cx="8" cy="8" r="2" />
                  <path d="M8 6V2.5M8 10v3.5M6 8H2.5M10 8h3.5M6.6 6.6 4 4M9.4 6.6 12 4M6.6 9.4 4 12M9.4 9.4 12 12" />
                </svg>
                {t.uitgeklapt}
              </button>
            </div>
            </div>
          </div>
          <div className="filters niet-exporteren">
            <div className="chipgroep" role="group" aria-label={t.filterNiveau}>
              {(['alle', 'internationaal', 'europees', 'nationaal'] as NiveauFilter[]).map((k) => (
                <button key={k} type="button" className="chip" aria-pressed={niveau === k} onClick={() => setNiveau(k)}>
                  {k === 'alle' ? t.alleNiveaus : t.niveau[k]}
                </button>
              ))}
            </div>
            <div className="chipgroep" role="group" aria-label={t.filterSoort}>
              {([['alle', t.alleSoorten], ['formeel', t.formeleNormen], ['informeel', t.informeel]] as [SoortFilter, string][]).map(([k, l]) => (
                <button key={k} type="button" className="chip" aria-pressed={soort === k} onClick={() => setSoort(k)}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <p className="niet-exporteren" style={{ margin: '8px 0 0', fontSize: 14, color: 'var(--tekst-3)' }}>{t.kaartUitleg}</p>
          <Spinnenweb
            domeinen={domeinen}
            normen={normen}
            relaties={relaties}
            geselecteerd={geselecteerd}
            uitklap={uitklap}
            onKiesDomein={kiesDomein}
            zichtbaar={zichtbaar}
            onKies={kies}
            teksten={t}
          />
          {gefocust && (
            <div className="focus-chip-rij">
              <span>{t.alleenDomein}</span>
              <button type="button" className="focus-chip" onClick={() => setUitklap(null)} aria-label={`${domeinNaam[gefocust]} – ${t.allesInklappen}`}>
                {domeinNaam[gefocust]}
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M3 3l6 6M9 3l-6 6" />
                </svg>
              </button>
            </div>
          )}
          {normen.length === 0 && <p>{t.geenNormen}</p>}
          <div className="legenda">
            <span><i style={{ background: NIVEAU_KLEUR.internationaal }} />{t.niveau.internationaal}</span>
            <span><i style={{ background: NIVEAU_KLEUR.europees }} />{t.niveau.europees}</span>
            <span><i style={{ background: NIVEAU_KLEUR.nationaal }} />{t.niveau.nationaal}</span>
            <span><i style={{ border: '3px solid #4B5563' }} />{t.legFormeel}</span>
            <span><i style={{ border: '3px solid #4B5563', borderRadius: 3 }} />{t.legInformeel}</span>
            <span><i style={{ width: 22, height: 0, borderRadius: 0, borderTop: '2px solid #4B5563' }} />{t.legLijn}</span>
            <span><i style={{ border: '3px dashed #4B5563' }} />{t.legIndirect}</span>
            <span><b className="mono" style={{ fontSize: 11, outline: '1px dashed #8A94A3', outlineOffset: 1, padding: '0 4px' }}>CODE</b>{t.legKopie}</span>
          </div>
          {/* Alleen zichtbaar in een download: bron en datum (tekst wordt bij het exporteren ingevuld) */}
          <p className="alleen-export" aria-hidden="true" />
        </div>

        <DelenOverzicht
          normen={normen.filter((n) => binnenFilters(n) && (gefocust === null || n.hoofddomein_id === gefocust))}
          alleNormen={normen.filter(binnenFilters)}
          domeinen={domeinen}
          gekozen={gekozenDeel}
          onKies={setGekozenDeel}
          onKiesNorm={kiesEnToon}
          teksten={t}
        />

        {huidig && (
          <aside id="detail" ref={ladeRef} tabIndex={-1} className="kaart detail-lade" aria-label={t.detailLabel}>
            <button type="button" className="lade-sluit" onClick={sluit} aria-label={t.sluiten}>
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M4 4 L14 14 M14 4 L4 14" />
              </svg>
            </button>
              <div className="labels">
                <span className="label" style={{ background: NIVEAU_KLEUR[huidig.niveau], color: '#fff' }}>{t.niveau[huidig.niveau]}</span>
                <span className="label">{huidig.formeel ? t.formeleNorm : t.informeel}</span>
              </div>
              <p className="detail-code">
                {huidig.code}
                {huidig.jaar && <span style={{ color: 'var(--tekst-3)' }}>:{huidig.jaar}</span>}
              </p>
              <h3>{volledigeTitel(huidig)}</h3>
              <dl className="kenmerken">
                {huidig.toepassing && <div><dt>{t.toepassing}</dt><dd>{huidig.toepassing}</dd></div>}
                {huidig.afkorting && <div><dt>{t.afkorting}</dt><dd>{huidig.afkorting}</dd></div>}
                {huidig.jaar && <div><dt>{t.jaartal}</dt><dd>{huidig.jaar}</dd></div>}
                <div><dt>{t.domeinen}</dt><dd>{domeinenVan(huidig)}</dd></div>
                <div>
                  <dt>{t.gebruikIso}</dt>
                  <dd>
                    {huidig.gebruikt_iso3166
                      ? t.direct
                      : `${t.indirect}${huidigeRelaties.some((x) => x.uit) ? `, ${t.via} ${huidigeRelaties.filter((x) => x.uit).map((x) => x.ander.code).join(', ')}` : ''}`}
                  </dd>
                </div>
                <div>
                  <dt>{t.directeRelaties}</dt>
                  <dd>
                    {huidigeRelaties.length === 0 ? (
                      <span style={{ color: 'var(--tekst-3)' }}>{t.geenRelaties}</span>
                    ) : (
                      <ul className="relaties-lijst">
                        {huidigeRelaties.map(({ r, uit, ander }) => (
                          <li key={r.id}>
                            <span style={{ color: 'var(--paars)' }}>{uit ? t.relatie[r.type] : t.relatieOmgekeerd[r.type]}</span>
                            <button type="button" className="relatie-knop" onClick={() => kiesEnToon(ander.id)}>{ander.code}</button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </dd>
                </div>
              </dl>
              <details className="techniek">
                <summary>{t.technisch}</summary>
                <dl className="kenmerken">
                  <div><dt>{t.type}</dt><dd>{t.typeUitleg[huidig.type] ? `${huidig.type} (${t.typeUitleg[huidig.type]})` : huidig.type}</dd></div>
                  {huidig.gebruikt_iso3166 && (
                    <div>
                      <dt>{t.verwijzingenIso}</dt>
                      <dd>
                        {huidig.verwijzingen.length === 0 ? (
                          '—'
                        ) : (
                          <ul className="paragrafen">
                            {huidig.verwijzingen.map((v, i) => (
                              <li key={v.id ?? i}>
                                <span className="paragraaf-nr">§ {v.paragraaf_nummer}</span>
                                <span>{v.paragraaf_titel || ''}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </dd>
                    </div>
                  )}
                </dl>
              </details>
          </aside>
        )}
      </section>

    </>
  );
}
