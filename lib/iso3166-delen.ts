import type { Norm } from './types';

/** Categorieën voor het overzicht "Welke delen van ISO 3166 worden gebruikt?" */
export type DeelId = '3166-1 alpha-2' | '3166-1 alpha-3' | '3166-1 numeriek' | '3166-1' | '3166-2' | '3166-3' | 'indirect' | 'leeg';

export const DEEL_IDS: DeelId[] = ['3166-1 alpha-2', '3166-1 alpha-3', '3166-1 numeriek', '3166-1', '3166-2', '3166-3', 'indirect', 'leeg'];

export const DEEL_KLEUR: Record<DeelId, string> = {
  '3166-1 alpha-2': '#3C3489',
  '3166-1 alpha-3': '#534AB7',
  '3166-1 numeriek': '#7F77DD',
  // Gestreept: wel 3166-1, maar zonder dat de codevorm is gespecificeerd
  '3166-1': 'repeating-linear-gradient(135deg, #534AB7 0 4px, #CECBF6 4px 8px)',
  '3166-2': '#AFA9EC',
  '3166-3': '#CECBF6',
  indirect: '#8A94A3',
  leeg: '#D5D9E0',
};

export const DEEL_VOORBEELD: Partial<Record<DeelId, string>> = {
  '3166-1 alpha-2': 'NL',
  '3166-1 alpha-3': 'NLD',
  '3166-1 numeriek': '528',
  '3166-2': 'NL-UT',
  '3166-3': 'ANHH',
};

/** De categorieën waar een norm onder valt. Een norm kan meerdere delen gebruiken. */
export function delenVan(n: Norm): DeelId[] {
  if (!n.gebruikt_iso3166) return ['indirect'];
  const bekend = n.iso3166_delen.filter((d): d is DeelId => (DEEL_IDS as string[]).includes(d));
  return bekend.length > 0 ? bekend : ['leeg'];
}
