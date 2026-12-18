import { existsSync, readdirSync, readFileSync } from 'node:fs';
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

/**
 * Calendrier du premier indice, affiché tant qu'aucune série n'existe dans data/indices/.
 * Un indice mensuel exige des produits disponibles au moins 20 jours dans le mois : la collecte
 * quotidienne ayant démarré le 18 décembre 2026, décembre ne peut pas l'atteindre et le premier
 * mois publiable est janvier 2027, agrégé le 1er février 2027 (cron agreger.mjs). Ces textes
 * disparaissent d'eux-mêmes dès que le premier indice est calculé.
 */
export const CALENDRIER = {
	debutCollecteQuotidienne: '18 décembre 2026',
	premierReleve: '13 septembre 2026',
	premierMoisIndice: 'janvier 2027',
	premierePublication: 'début février 2027',
	premiereVariation: 'début mars 2027',
};

/** Vrai si au moins une catégorie a déjà un indice publié. */
export function auMoinsUnIndice(siteIds: string[]): boolean {
	return siteIds.some((id) => readIndiceSeries(id).length > 0);
}

export interface DernierReleve {
	date: string;
	nbProduits: number;
	prixMisAJourLe: string | null;
	/** Plus ancienne date de prix réellement relevée (price_date / checked_at / oldest_price_at), si plus ancienne que prixMisAJourLe. */
	prixPlusAncienLe: string | null;
}

/** Plus ancienne date de prix connue dans un snapshot (champs par produit ou global), au format AAAA-MM-JJ. */
function plusAnciennePrixDate(raw: any): string | null {
	const dates: string[] = [];
	if (typeof raw.oldest_price_at === 'string') dates.push(raw.oldest_price_at.slice(0, 10));
	if (Array.isArray(raw.products)) {
		for (const p of raw.products) {
			for (const k of ['price_date', 'checked_at']) {
				if (typeof p?.[k] === 'string') dates.push(p[k].slice(0, 10));
			}
		}
	}
	return dates.length ? dates.sort()[0] : null;
}

/** Dernier relevé brut archivé par scripts/collecte.mjs (data/raw/<id>/<date>.json), s'il existe. */
export function readDernierReleve(siteId: string): DernierReleve | null {
	const dir = path.join(process.cwd(), 'data', 'raw', siteId);
	if (!existsSync(dir)) return null;
	const files = readdirSync(dir).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
	const last = files.at(-1);
	if (!last) return null;
	try {
		const raw = JSON.parse(readFileSync(path.join(dir, last), 'utf8'));
		const prixMisAJourLe = typeof raw.updated_at === 'string' ? raw.updated_at.slice(0, 10) : null;
		const ancien = plusAnciennePrixDate(raw);
		return {
			date: last.replace('.json', ''),
			nbProduits: Array.isArray(raw.products) ? raw.products.length : 0,
			prixMisAJourLe,
			prixPlusAncienLe: ancien && prixMisAJourLe && ancien < prixMisAJourLe ? ancien : null,
		};
	} catch {
		return null;
	}
}

export function dateLabel(isoDate: string): string {
	const [y, m, d] = isoDate.split('-').map(Number);
	return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}
