import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

export interface IndiceMonth {
	mois: string;
	indice: number;
	nb_produits_suivis: number;
	nb_produits_eligibles: number;
	taux_disponibilite_moyen: number | null;
	extremes: {
		min: { ratio: number; brand: string; model: string };
		max: { ratio: number; brand: string; model: string };
	};
	segments: Record<string, { indice: number; nb_produits: number }>;
	base_100: number;
	variation_mois_precedent: number | null;
	variation_annee_precedente: number | null;
	genere_le: string;
}

/** Série mensuelle d'un indice, lue depuis data/indices/<id>.json (généré par scripts/agreger.mjs). */
export function readIndiceSeries(siteId: string): IndiceMonth[] {
	const file = path.join(process.cwd(), 'data', 'indices', `${siteId}.json`);
	if (!existsSync(file)) return [];
	try {
		const parsed = JSON.parse(readFileSync(file, 'utf8'));
		return Array.isArray(parsed) ? parsed : [];
	} catch {
		return [];
	}
}

export function moisLabel(mois: string): string {
	const [y, m] = mois.split('-').map(Number);
	return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
}
