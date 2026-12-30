'use strict';

const fs = require('fs');
const path = require('path');
const { buildEncryptedScript } = require('./encrypt');

const vdSrcPath = fs.existsSync('private_src/violence_district.lua')
  ? 'private_src/violence_district.lua'
  : 'violence_district.lua';
const v1SrcPath = fs.existsSync('private_src/v1.src.lua')
  ? 'private_src/v1.src.lua'
  : 'v1';

const vd = fs.readFileSync(vdSrcPath, 'utf8');
const v1 = fs.readFileSync(v1SrcPath, 'utf8');

const v1Lines = v1.split('\n');
const vdLines = vd.split('\n');

const vdModuleStartInV1 = v1Lines.findIndex(l => l.trim() === 'local ViolenceTab = nil');
const vdModuleEndInV1 = v1Lines.findIndex(
  (l, i) => i > vdModuleStartInV1 && l.trim() === 'do' && v1Lines[i + 1] && v1Lines[i + 1].includes('DiscordTab')
);

console.log('vdModuleStartInV1:', vdModuleStartInV1 + 1);
console.log('vdModuleEndInV1:', vdModuleEndInV1 + 1);

if (vdModuleStartInV1 === -1 || vdModuleEndInV1 === -1) {
  console.error('Failed to locate boundaries in ' + v1SrcPath + '!');
  process.exit(1);
}

const vdStartIdx = vdLines.findIndex(l => l.trim() === 'local ViolenceTab = nil');
const vdToEmbed = vdLines.slice(vdStartIdx).join('\n');

const combinedV1 =
  v1Lines.slice(0, vdModuleStartInV1).join('\n') +
  '\n' +
  vdToEmbed +
  '\n\n' +
  v1Lines.slice(vdModuleEndInV1).join('\n');

if (fs.existsSync('private_src')) {
  fs.writeFileSync('private_src/v1.src.lua', combinedV1, 'utf8');
}

const verMatch = combinedV1.match(/local\s+RIEL_VERSION\s*=\s*"(\d+\.\d{2})"/);
const version = verMatch ? verMatch[1] : '1.00';

let buildKey = process.env.RIEL_KEY ? process.env.RIEL_KEY.trim() : '';
if (!buildKey && fs.existsSync('.riel_key')) {
  buildKey = fs.readFileSync('.riel_key', 'utf8').trim();
}
if (!buildKey) {
  console.error('ERROR: Missing encryption key! Set RIEL_KEY env var or create local .riel_key.');
  process.exit(1);
}

const encryptedV1 = buildEncryptedScript({
  plainSource: combinedV1,
  password: buildKey,
  version,
  isModule: false,
  testMode: false,
});

const encryptedVD = buildEncryptedScript({
  plainSource: vd,
  password: buildKey,
  version,
  isModule: true,
  testMode: false,
});

fs.writeFileSync('v1', encryptedV1, 'utf8');
fs.writeFileSync('v1.lua', encryptedV1, 'utf8');
fs.writeFileSync('violence_district.lua', encryptedVD, 'utf8');

console.log(`Successfully synchronized & encrypted Riel Private v${version} -> v1, v1.lua, violence_district.lua!`);
