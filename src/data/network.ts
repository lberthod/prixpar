export interface NetworkSite {
	id: string;
	name: string;
	domain: string;
	url: string;
	metricLabel: string;
	metricUnit: string;
	category: string;
	description: string;
}

export const network: NetworkSite[] = [
	{
		id: 'wh',
		name: 'PrixParWh',
		domain: 'prixparwh.fr',
		url: 'https://prixparwh.fr',
		metricLabel: '€/Wh',
		metricUnit: 'Wh',
		category: 'Stations électriques portables',
		description:
			'Comparateur de stations électriques portables classées par prix au watt-heure de capacité.',
	},
	{
		id: 'watt',
		name: 'PrixParWatt',
		domain: 'prixparwatt.fr',
		url: 'https://prixparwatt.fr',
		metricLabel: '€/Wc',
		metricUnit: 'Wc',
		category: 'Panneaux et kits solaires',
		description:
			'Comparateur de panneaux et kits solaires classés par prix au watt-crête installé.',
	},
	{
		id: 'litre',
		name: 'PrixParLitre',
		domain: 'prixparlitre.fr',
		url: 'https://prixparlitre.fr',
		metricLabel: '€/L',
		metricUnit: 'L',
		category: 'Réfrigérateurs et glacières mobiles',
		description:
			'Comparateur de réfrigérateurs et glacières mobiles classés par prix au litre de contenance.',
	},
	{
		id: 'kw',
		name: 'PrixParKw',
		domain: 'prixparkw.fr',
		url: 'https://prixparkw.fr',
		metricLabel: '€/kW',
		metricUnit: 'kW',
		category: 'Bornes de recharge',
		description:
			'Comparateur de bornes de recharge pour véhicules électriques classées par prix au kW de puissance.',
	},
];
