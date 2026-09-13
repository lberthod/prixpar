#!/usr/bin/env node
// Agrégation mensuelle (spec §4.3) : lit un mois de relevés bruts déjà archivés par
// collecte.mjs (data/raw/<site>/<date>.json) et produit l'indice du mois par catégorie
// dans data/indices/<categorie>.json (série temporelle, un objet ajouté par mois).
//
// Un produit est "éligible" au calcul de l'indice du mois s'il a été vu disponible au
// moins 20 jours dans le mois. Sa valeur représentative est le ratio de son relevé le
// plus récent du mois (une valeur par produit, pas une par jour — évite de sur-pondérer
// les produits ayant le plus de relevés). L'indice du mois est la médiane de ces valeurs
// représentatives ; même calcul restreint à chaque segment déjà défini par le site.
//
// Usage : node scripts/agreger.mjs [YYYY-MM]   (par défaut : le mois calendaire précédent)
import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { network } from '../src/data/network.ts';

const ROOT = path.join(import.meta.dirname, '..');
const RAW_DIR = path.join(ROOT, 'data', 'raw');
const INDICES_DIR = path.join(ROOT, 'data', 'indices');

function targetMonth(arg) {
	if (arg) return arg;
	const d = new Date();
	d.setUTCDate(1);
	d.setUTCMonth(d.getUTCMonth() - 1);
	return d.toISOString().slice(0, 7);
}

function median(values) {
	if (values.length === 0) return null;
	const sorted = [...values].sort((a, b) => a - b);
	const mid = Math.floor(sorted.length / 2);
	return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

async function readMonthSnapshots(siteId, month) {
	const dir = path.join(RAW_DIR, siteId);
	let files;
	try {
		files = await readdir(dir);
	} catch {
		return [];
	}
	const monthFiles = files.filter((f) => f.startsWith(month) && f.endsWith('.json')).sort();
	const snapshots = [];
	for (const f of monthFiles) {
		try {
			const raw = JSON.parse(await readFile(path.join(dir, f), 'utf8'));
			snapshots.push({ date: f.replace('.json', ''), products: raw.products ?? [] });
		} catch (err) {
			console.error(`[skip] ${siteId}/${f} illisible : ${err.message}`);
		}
	}
	return snapshots;
}

/** Historique par produit sur le mois : jours vus, jours disponible, dernier ratio connu. */
function buildProductHistory(snapshots) {
	const byId = new Map();
	for (const { date, products } of snapshots) {
		for (const p of products) {
			if (!byId.has(p.id)) {
				byId.set(p.id, { id: p.id, brand: p.brand, model: p.model, segment: p.segment, daysSeen: 0, daysAvailable: 0, lastDate: null, lastRatio: null });
			}
			const h = byId.get(p.id);
			h.daysSeen += 1;
			if (p.available) h.daysAvailable += 1;
			if (p.ratio != null && (h.lastDate === null || date > h.lastDate)) {
				h.lastDate = date;
				h.lastRatio = p.ratio;
				h.brand = p.brand;
				h.model = p.model;
				h.segment = p.segment;
			}
		}
	}
	return [...byId.values()];
}

function computeCategoryIndex(history, minDaysAvailable) {
	const eligible = history.filter((h) => h.daysAvailable >= minDaysAvailable && h.lastRatio != null);
	const ratios = eligible.map((h) => h.lastRatio);
	const indice = median(ratios);
	if (indice === null) return null;

	const sortedByRatio = [...eligible].sort((a, b) => a.lastRatio - b.lastRatio);
	const min = sortedByRatio[0];
	const max = sortedByRatio[sortedByRatio.length - 1];

	const bySegment = {};
	for (const seg of new Set(eligible.map((h) => h.segment).filter(Boolean))) {
		const segRatios = eligible.filter((h) => h.segment === seg).map((h) => h.lastRatio);
		bySegment[seg] = { indice: median(segRatios), nb_produits: segRatios.length };
	}

	const totalDaySlots = history.reduce((sum, h) => sum + h.daysSeen, 0);
	const totalDayAvailable = history.reduce((sum, h) => sum + h.daysAvailable, 0);

	return {
		indice,
		nb_produits_suivis: history.length,
		nb_produits_eligibles: eligible.length,
		taux_disponibilite_moyen: totalDaySlots > 0 ? Math.round((totalDayAvailable / totalDaySlots) * 1000) / 1000 : null,
		extremes: {
			min: { ratio: min.ratio ?? min.lastRatio, brand: min.brand, model: min.model },
			max: { ratio: max.ratio ?? max.lastRatio, brand: max.brand, model: max.model },
		},
		segments: bySegment,
	};
}

async function readSeries(siteId) {
	try {
		return JSON.parse(await readFile(path.join(INDICES_DIR, `${siteId}.json`), 'utf8'));
	} catch {
		return [];
	}
}

function monthMinus(month, n) {
	const [y, m] = month.split('-').map(Number);
	const d = new Date(Date.UTC(y, m - 1 - n, 1));
	return d.toISOString().slice(0, 7);
}

async function main() {
	const month = targetMonth(process.argv[2]);
	await mkdir(INDICES_DIR, { recursive: true });

	for (const site of network) {
		const snapshots = await readMonthSnapshots(site.id, month);
		if (snapshots.length === 0) {
			console.log(`[indisponible] ${site.id} : aucun relevé pour ${month}`);
			continue;
		}

		const history = buildProductHistory(snapshots);
		const result = computeCategoryIndex(history, 20);
		if (result === null) {
			console.log(`[indisponible] ${site.id} : aucun produit éligible (≥20 jours) pour ${month}`);
			continue;
		}

		const series = await readSeries(site.id);
		const base100Ref = series[0]?.indice ?? result.indice;
		const prevMonthEntry = series.find((e) => e.mois === monthMinus(month, 1));
		const prevYearEntry = series.find((e) => e.mois === monthMinus(month, 12));

		const entry = {
			mois: month,
			...result,
			base_100: Math.round((result.indice / base100Ref) * 1000) / 10,
			variation_mois_precedent: prevMonthEntry ? Math.round(((result.indice - prevMonthEntry.indice) / prevMonthEntry.indice) * 1000) / 10 : null,
			variation_annee_precedente: prevYearEntry ? Math.round(((result.indice - prevYearEntry.indice) / prevYearEntry.indice) * 1000) / 10 : null,
			genere_le: new Date().toISOString(),
		};

		const withoutMonth = series.filter((e) => e.mois !== month);
		const updated = [...withoutMonth, entry].sort((a, b) => a.mois.localeCompare(b.mois));
		await writeFile(path.join(INDICES_DIR, `${site.id}.json`), JSON.stringify(updated, null, 2));
		console.log(`[ok] ${site.id} : indice ${month} = ${result.indice} ${site.metricLabel} (${result.nb_produits_eligibles}/${result.nb_produits_suivis} produits éligibles)`);
	}
}

main();
