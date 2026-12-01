#!/usr/bin/env node
/**
 * One-time dev script: downloads full Arabic Quran text (quran-simple) and
 * English translation (en.sahih) from alquran.cloud into data/.
 *
 * Usage: node scripts/download-quran-arabic.js
 *
 * After these files exist, the app works 100% offline for Quran text and translations.
 */

const https = require('https');
const fs = require('fs');
const path = require('path');

const TARGETS = [
  {
    edition: 'quran-simple',
    output: path.join(__dirname, '..', 'data', 'quran-arabic.json'),
  },
  {
    edition: 'en.sahih',
    output: path.join(__dirname, '..', 'data', 'quran-meal-en.json'),
  },
];

function get(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => resolve(data));
      res.on('error', reject);
    }).on('error', reject);
  });
}

async function downloadEdition({ edition, output }) {
  const url = `https://api.alquran.cloud/v1/quran/${edition}`;
  console.log(`Downloading ${edition} from alquran.cloud...`);
  const raw = await get(url);
  const json = JSON.parse(raw);

  if (json.code !== 200 || !json.data?.surahs) {
    throw new Error(`Unexpected API response for ${edition}: ` + JSON.stringify(json).slice(0, 200));
  }

  const result = {};
  for (const surah of json.data.surahs) {
    for (const ayah of surah.ayahs) {
      const key = `${surah.number}:${ayah.numberInSurah}`;
      result[key] = ayah.text;
    }
  }

  const count = Object.keys(result).length;
  console.log(`Parsed ${count} ayahs for ${edition}.`);

  if (count < 6000) {
    throw new Error(`Expected ~6236 ayahs for ${edition} but got ${count}. Aborting.`);
  }

  fs.writeFileSync(output, JSON.stringify(result), 'utf8');
  const sizeMB = (fs.statSync(output).size / 1024 / 1024).toFixed(2);
  console.log(`Saved to ${output} (${sizeMB} MB)`);
}

async function main() {
  for (const target of TARGETS) {
    if (!fs.existsSync(target.output)) {
      await downloadEdition(target);
    } else {
      console.log(`Skipping ${target.edition} (already exists at ${target.output})`);
    }
  }
  console.log('Done. Offline Quran files are ready.');
}

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
