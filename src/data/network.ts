export interface NetworkSite {
	id: string;
	name: string;
	domain: string;
	url: string;
	metricLabel: string;
	metricUnit: string;
	category: string;
	description: string;
	/** Pages du site à mettre en avant depuis le hub (liens internes au réseau). */
	keyPages?: { label: string; url: string }[];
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
			'Comparateur de kits solaires de balcon prêts à brancher, classés par prix au watt-crête (€/Wc).',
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
			'Comparateur de glacières électriques et frigos portables à compression, classés par prix au litre de contenance.',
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
			'Comparateur de bornes de recharge domestiques pour véhicules électriques (7, 11 et 22 kW), classées par prix au kW de puissance.',
		keyPages: [
			{ label: 'Temps de recharge par voiture électrique', url: 'https://prixparkw.fr/temps-de-charge/' },
			{ label: 'SUV électriques qui rechargent le plus vite', url: 'https://prixparkw.fr/temps-de-charge/classement/suv/' },
			{ label: 'Temps de recharge Renault Mégane E-Tech', url: 'https://prixparkw.fr/temps-de-charge/renault-megane-e-tech-ev60/' },
			{ label: 'Wallbox Schneider 7 kW', url: 'https://prixparkw.fr/fiches/schneider-electric-wallbox-schneider-charge-7-4kw/' },
		],
	},
];
