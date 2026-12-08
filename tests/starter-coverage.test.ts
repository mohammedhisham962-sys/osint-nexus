import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { runMigrations } from '../server/src/db/migrate.ts';
import { seedCategories, seedTools } from '../server/src/db/seed.ts';
import { closeDb } from '../server/src/db/database.ts';
import { queryTools } from '../server/src/services/catalogService.ts';

let db: DatabaseSync;
let tmpDbPath = '';

const REQUIRED_STARTER_SLUGS = [
  'sherlock', 'maigret', 'blackbird', 'whatsmyname', 'social-analyzer', 'instaloader',
  'yt-dlp', 'tgstat', 'telemetr-io', 'theharvester', 'holehe', 'hunter-io', 'emailrep',
  'have-i-been-pwned', 'h8mail', 'epieos', 'phonebook-cz', 'phoneinfoga', 'amass',
  'subfinder', 'findomain', 'assetfinder', 'dnsx', 'httpx', 'crt-sh', 'securitytrails',
  'recon-ng', 'spiderfoot', 'shodan', 'censys', 'fofa', 'netlas', 'ipinfo', 'ripestat',
  'greynoise', 'abuseipdb', 'wireshark', 'nmap', 'wappalyzer', 'builtwith', 'web-check',
  'urlscan-io', 'wayback-machine', 'cloudlist', 'trufflehog', 'gitleaks', 'google-lens',
  'tineye', 'exiftool', 'forensically', 'opencv', 'imagemagick', 'invid-weverify',
  'ffmpeg', 'whisper', 'whisperx', 'audacity', 'qgis', 'google-earth', 'openstreetmap',
  'mapillary', 'kartaview', 'copernicus-browser', 'nasa-worldview', 'usgs-earthexplorer',
  'overpass-turbo', 'nasa-firms', 'opencorporates', 'sec-edgar', 'companies-house',
  'gleif', 'icij-offshore-leaks', 'opensanctions', 'occrp-aleph', 'misp', 'opencti',
  'intelowl', 'virustotal', 'urlhaus', 'threatfox', 'malwarebazaar', 'alienvault-otx',
  'hybrid-analysis', 'any-run', 'yara', 'sigma', 'nvd', 'epss', 'intelx', 'ahmia',
  'tor-browser', 'leakix', 'hudson-rock', 'socradar', 'etherscan', 'blockchair',
  'blockstream-explorer', 'arkham-intelligence', 'breadcrumbs', 'graphsense', 'dune',
  'defillama', 'ads-b-exchange', 'opensky-network', 'flightradar24', 'flightaware',
  'marinetraffic', 'vesselfinder', 'global-fishing-watch', 'openrailwaymap', 'gdelt',
  'acled', 'reliefweb', 'un-digital-library', 'world-bank-data', 'courtlistener',
  'eur-lex', 'global-forest-watch', 'openalex', 'crossref', 'semantic-scholar',
  'openaire', 'europe-pmc', 'pubmed', 'arxiv', 'orcid', 'github', 'gitlab', 'grep-app',
  'sourcegraph', 'osv-dev', 'deps-dev', 'mobsf', 'jadx', 'apktool', 'hunchly',
  'archiveweb-page', 'webrecorder', 'browsertrix', 'apache-tika', 'autopsy', 'timesketch',
  'cyberchef', 'aleapp', 'ileapp', 'google-fact-check-explorer', 'claimreview',
  'media-cloud', 'newsguard', 'thingsboard', 'the-things-network', 'sensor-community',
  'openaq', 'purpleair', 'noaa', 'openai-agents-sdk', 'langgraph', 'crewai', 'autogen',
  'n8n', 'dify', 'flowise', 'ollama', 'open-webui', 'mcp', 'crawl4ai', 'firecrawl',
  // India-specific resources
  'data-gov-in', 'mca-india', 'irinn', 'india-code', 'election-commission-of-india',
  'rbi-india', 'isro', 'bhuvan', 'imd-india', 'census-of-india',
];

before(() => {
  tmpDbPath = path.join(os.tmpdir(), `zyvera-coverage-test-${Date.now()}.db`);
  db = runMigrations(tmpDbPath);
  seedCategories(db);
  seedTools(db);
});

after(() => {
  closeDb();
  for (const suffix of ['', '-wal', '-shm']) {
    const target = `${tmpDbPath}${suffix}`;
    if (fs.existsSync(target)) fs.unlinkSync(target);
  }
});

describe('Starter Tool & Indian Public Resource Coverage', () => {
  it('contains all 177 starter tools and Indian OSINT resources without omissions', () => {
    const { items } = queryTools(db, { limit: 500, page: 1 });
    const slugSet = new Set(items.map((t) => t.slug));
    const missing = REQUIRED_STARTER_SLUGS.filter((s) => !slugSet.has(s));
    assert.deepEqual(missing, [], `Missing starter slugs: ${missing.join(', ')}`);
  });
});
