import type { APIRoute, GetStaticPaths } from 'astro';
import { network } from '../../data/network';
import { readIndiceSeries } from '../../lib/indices';

// Export CSV de la série d'un indice : généré seulement pour les catégories ayant au moins un mois publié.
export const getStaticPaths: GetStaticPaths = () =>
	network.filter((site) => readIndiceSeries(site.id).length > 0).map((site) => ({ params: { id: site.id }, props: { site } }));

const cell = (v: unknown) => (v === null || v === undefined ? '' : String(v));

export const GET: APIRoute = ({ props }) => {
	const { site } = props as { site: (typeof network)[number] };
	const header = ['mois', `indice_eur_par_${site.metricUnit.toLowerCase()}`, 'base_100', 'variation_mois_precedent_pct', 'variation_annee_precedente_pct', 'nb_produits_eligibles', 'nb_produits_suivis', 'taux_disponibilite_moyen'];
	const lines = readIndiceSeries(site.id).map((m) =>
		[m.mois, m.indice, m.base_100, m.variation_mois_precedent, m.variation_annee_precedente, m.nb_produits_eligibles, m.nb_produits_suivis, m.taux_disponibilite_moyen].map(cell).join(',')
	);
	return new Response([header.join(','), ...lines].join('\n') + '\n', { headers: { 'Content-Type': 'text/csv; charset=utf-8' } });
};
