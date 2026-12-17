'use client';

import { useState, type RefObject } from 'react';
import type { Teksten } from '@/lib/i18n';

interface Props {
  /** Het element dat wordt vastgelegd (de kaart met titel en legenda) */
  doel: RefObject<HTMLElement | null>;
  teksten: Teksten;
}

type Soort = 'png' | 'pdf';

const wacht = () => new Promise<void>((klaar) => requestAnimationFrame(() => requestAnimationFrame(() => klaar())));

function downloadLink(href: string, naam: string) {
  const a = document.createElement('a');
  a.href = href;
  a.download = naam;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function afmetingen(dataUrl: string) {
  return new Promise<{ b: number; h: number }>((klaar, fout) => {
    const img = new Image();
    img.onload = () => klaar({ b: img.naturalWidth, h: img.naturalHeight });
    img.onerror = fout;
    img.src = dataUrl;
  });
}

export default function ExportKnop({ doel, teksten: t }: Props) {
  const [bezig, setBezig] = useState<Soort | null>(null);
  const [fout, setFout] = useState(false);

  async function exporteer(soort: Soort) {
    const element = doel.current;
    if (!element || bezig) return;
    setBezig(soort);
    setFout(false);
    const datum = new Date().toISOString().slice(0, 10);
    const naam = `iso3166-netwerkkaart-${datum}`;
    try {
      const { toPng } = await import('html-to-image');
      // Exportstand: bedieningsknoppen weg, bronvermelding zichtbaar, animaties uit
      const bron = element.querySelector('.alleen-export');
      if (bron) {
        bron.textContent = t.exportBron(new Date().toLocaleDateString(t.datumOpmaak, { day: 'numeric', month: 'long', year: 'numeric' }));
      }
      element.classList.add('bezig-met-export');
      await wacht();
      const pixelRatio = Math.max(2, Math.min(4, 2800 / element.offsetWidth));
      const opties = {
        pixelRatio,
        backgroundColor: '#ffffff',
        cacheBust: true,
        filter: (knoop: HTMLElement) => !(knoop.classList && knoop.classList.contains('niet-exporteren')),
      };
      let png: string;
      try {
        png = await toPng(element, opties);
      } catch {
        // Lukt het insluiten van het lettertype niet, dan zonder (valt terug op systeemletter)
        png = await toPng(element, { ...opties, skipFonts: true });
      } finally {
        element.classList.remove('bezig-met-export');
      }

      if (soort === 'png') {
        downloadLink(png, `${naam}.png`);
      } else {
        const { jsPDF } = await import('jspdf');
        const { b, h } = await afmetingen(png);
        const liggend = b >= h;
        const pdf = new jsPDF({ orientation: liggend ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
        const pagB = pdf.internal.pageSize.getWidth();
        const pagH = pdf.internal.pageSize.getHeight();
        const marge = 10;
        const schaal = Math.min((pagB - 2 * marge) / b, (pagH - 2 * marge) / h);
        const w = b * schaal;
        const hh = h * schaal;
        pdf.addImage(png, 'PNG', (pagB - w) / 2, (pagH - hh) / 2, w, hh, undefined, 'FAST');
        pdf.setProperties({ title: t.siteNaam, subject: t.kaartTitel, creator: 'iso3166.nl' });
        pdf.save(`${naam}.pdf`);
      }
    } catch {
      setFout(true);
    } finally {
      setBezig(null);
    }
  }

  return (
    <div className="export niet-exporteren">
      <div className="export-knoppen" role="group" aria-label={t.download}>
        <span className="export-label" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 2v8M4.5 6.5 8 10l3.5-3.5M2.5 13.5h11" />
          </svg>
          {t.download}
        </span>
        <button type="button" onClick={() => exporteer('png')} disabled={bezig !== null} aria-busy={bezig === 'png'}>
          {bezig === 'png' ? t.downloadBezig : t.downloadPng}
        </button>
        <button type="button" onClick={() => exporteer('pdf')} disabled={bezig !== null} aria-busy={bezig === 'pdf'}>
          {bezig === 'pdf' ? t.downloadBezig : 'PDF'}
        </button>
      </div>
      {fout && (
        <p className="export-fout" role="alert">
          {t.downloadFout}
        </p>
      )}
    </div>
  );
}
