#!/usr/bin/env node
// AlterTrack - Génère l'icône, les variantes et l'écran de démarrage à partir
// du symbole seul (sans le texte) du logo. Cahier des charges, évolution 4.
//   node scripts/generate-icons.js
//
// Source : apps/mobile/assets/logo.png. Le symbole occupe les colonnes 0 à 480,
// le texte « AlterTrack » commence vers la colonne 529.
// sharp est fourni par l'outillage Expo (dépendance transitive).
const path = require('path');
const sharp = require('sharp');

const ASSETS = path.join(__dirname, '..', 'apps', 'mobile', 'assets');
const SOURCE = path.join(ASSETS, 'logo.png');
const MARK_AREA = { left: 0, top: 0, width: 500, height: 381 };
const BACKGROUND = '#0B0F19'; // Fond de l'app (et backgroundColor de l'icône adaptative).
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 };

// Android : calque de 108 dp rendu en 432 px ; seul le cercle central de 66 dp
// (264 px) est garanti visible. 200 px de large → diagonale ≈ 255 px.
const ANDROID_LAYER = 432;
const ANDROID_MARK_WIDTH = 200;
// iOS : 1024 px, symbole à ~62 % de la largeur.
const IOS_SIZE = 1024;
const IOS_MARK_WIDTH = 640;
// Écran de démarrage Android 12+ : l'image est masquée par un cercle de 2/3 du
// côté (≈ 682 px sur 1024). 500 px de large → diagonale ≈ 638 px.
const SPLASH_SIZE = 1024;
const SPLASH_MARK_WIDTH = 500;
const FAVICON_SIZE = 48;
const FAVICON_MARK_WIDTH = 44;

async function loadMark() {
  const cropped = await sharp(SOURCE).extract(MARK_AREA).png().toBuffer();
  return sharp(cropped).trim({ threshold: 1 }).png().toBuffer();
}

async function placeOnCanvas(mark, { size, markWidth, background = TRANSPARENT }) {
  const resized = await sharp(mark).resize({ width: markWidth, kernel: 'lanczos3' }).png().toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background } })
    .composite([{ input: resized, gravity: 'centre' }])
    .png();
}

// Silhouette blanche : la couleur est ignorée, seule l'opacité du symbole compte.
async function silhouette(mark) {
  const { width, height } = await sharp(mark).metadata();
  const alpha = await sharp(mark).ensureAlpha().extractChannel('alpha').toBuffer();
  return sharp({ create: { width, height, channels: 3, background: '#FFFFFF' } })
    .joinChannel(alpha)
    .png()
    .toBuffer();
}

async function main() {
  const mark = await loadMark();
  const white = await silhouette(mark);
  const grey = await sharp(mark).grayscale().linear(1.6, 0).png().toBuffer();
  const ios = { size: IOS_SIZE, markWidth: IOS_MARK_WIDTH };
  const android = { size: ANDROID_LAYER, markWidth: ANDROID_MARK_WIDTH };

  const outputs = {
    // iOS clair et source principale : fond plein, sans transparence (Apple arrondit lui-même).
    'icon.png': (await placeOnCanvas(mark, { ...ios, background: BACKGROUND })).flatten({ background: BACKGROUND }).removeAlpha(),
    // iOS 18+ : fond transparent, le système fournit le fond sombre ou la teinte.
    'ios-icon-dark.png': await placeOnCanvas(mark, ios),
    'ios-icon-tinted.png': await placeOnCanvas(grey, ios),
    'android-icon-foreground.png': await placeOnCanvas(mark, android),
    'android-icon-monochrome.png': await placeOnCanvas(white, android),
    'splash-icon.png': await placeOnCanvas(mark, { size: SPLASH_SIZE, markWidth: SPLASH_MARK_WIDTH }),
    'favicon.png': await placeOnCanvas(mark, { size: FAVICON_SIZE, markWidth: FAVICON_MARK_WIDTH }),
  };

  for (const [name, image] of Object.entries(outputs)) {
    const info = await image.toFile(path.join(ASSETS, name));
    console.log(`✅ ${name} (${info.width}×${info.height})`);
  }
}

main().catch((error) => {
  console.error('✖ Génération des icônes impossible :', error.message);
  process.exit(1);
});
