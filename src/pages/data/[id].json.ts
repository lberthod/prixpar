import type { APIRoute, GetStaticPaths } from 'astro';
import { network } from '../../data/network';
import { readIndiceSeries } from '../../lib/indices';

// Export JSON de la série d'un indice : généré seulement pour les catégories ayant au moins un mois publié.
export const getStaticPaths: GetStaticPaths = () =>
	network.filter((site) => readIndiceSeries(site.id).length > 0).map((site) => ({ params: { id: site.id }, props: { site } }));

export const GET: APIRoute = ({ props }) => {
	const { site } = props as { site: (typeof network)[number] };
	const body = {
		source: 'PrixPar — https://prixpar.fr',
		licence: 'Réutilisation libre avec attribution « PrixPar » et lien vers prixpar.fr',
		categorie: site.category,
		metrique: site.metricLabel,
		comparateur: site.url,
		serie: readIndiceSeries(site.id),
	};
	return new Response(JSON.stringify(body, null, 2), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
