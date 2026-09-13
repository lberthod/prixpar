#!/usr/bin/env node
// Cron quotidien : récupère le snapshot public de chaque site du réseau et
// l'archive tel quel. Un site en panne ne bloque pas les autres — il est
// simplement absent du jour dans data/raw/<site>/.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { network } from '../src/data/network.ts';

const RAW_DIR = path.join(import.meta.dirname, '..', 'data', 'raw');
const today = new Date().toISOString().slice(0, 10);

async function fetchSnapshot(site) {
	const url = `${site.url}/data/snapshot.json`;
	const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
	if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
	return res.json();
}

async function main() {
	const results = await Promise.allSettled(
		network.map(async (site) => {
			const snapshot = await fetchSnapshot(site);
			const dir = path.join(RAW_DIR, site.id);
			await mkdir(dir, { recursive: true });
			await writeFile(path.join(dir, `${today}.json`), JSON.stringify(snapshot, null, 2));
			return site.id;
		})
	);

	for (const [i, result] of results.entries()) {
		const site = network[i];
		if (result.status === 'fulfilled') {
			console.log(`[ok] ${site.id} (${site.domain})`);
		} else {
			console.error(`[fail] ${site.id} (${site.domain}) : ${result.reason?.message ?? result.reason}`);
		}
	}

	if (results.every((r) => r.status === 'rejected')) {
		process.exitCode = 1;
	}
}

main();
