/**
 * AZMEUS - Game Title Canonicalization & Smart Deduplication
 */

GameLinkerApp.prototype.cleanGameTitle = function(title) {
  if (!title) return '';
  let cleaned = String(title);

  // 0. Normalização de aspas tipográficas e traços
  cleaned = cleaned.replace(/[\u2018\u2019\u201A\u201B`]/g, "'");
  cleaned = cleaned.replace(/[\u2013\u2014\u2015]/g, "-");

  // 1. Remove extensões de arquivo
  cleaned = cleaned.replace(/\.(iso|bin|cue|rar|zip|7z|nsp|nsz|xci|pkg|cso|chd|wbfs|rvz|torrent|nro|cia)$/i, '');

  // 2. Se palavras estão unidas por pontos ou underscores sem espaços (ex: Marvels.Spider-Man.Miles.Morales.MULTi22.REPACK-KaOs)
  if (!cleaned.includes(' ') && (cleaned.includes('.') || cleaned.includes('_'))) {
    cleaned = cleaned.replace(/[._]/g, ' ');
  }

  // 3. Remove colchetes inteiros [FitGirl Repack], [v1.0], [RUS text / EUR] ANTES de dividir por barra
  cleaned = cleaned.replace(/\[.*?\]/g, ' ');

  // 4. Divisão de títulos bilíngues russo / inglês (preferir o segmento latino)
  if (cleaned.includes(' / ')) {
    const parts = cleaned.split(/\s+\/\s+/).map(p => p.trim()).filter(Boolean);
    const latin = parts.filter(p => !/[\u0400-\u04FF]/u.test(p));
    cleaned = (latin.length > 0 ? latin[0] : parts[parts.length - 1]) || cleaned;
  }

  // 5. Remove parênteses com metadados, anos, etc.
  cleaned = cleaned.replace(/\(.*?\)/g, ' ');

  // 6. Corta após pipe | (ex: | RePack by xatab, | Лицензия)
  cleaned = cleaned.replace(/\|.*$/g, ' ');

  // 7. Corta após + com DLCs, patches ou updates (ex: + 2 DLCs, + Update 1.5, + All DLCs)
  cleaned = cleaned.replace(/\s*\+\s*.*$/g, ' ');

  // 8. Separa palavras unidas por traços (ex: REPACK-KaOs ou MULTi22-ElAmigos)
  cleaned = cleaned.replace(/(?<=[a-zA-Z0-9])-(?=[a-zA-Z0-9])/g, ' ');

  // 9. Remove tags comuns de download e tipo
  cleaned = cleaned.replace(/\b(free download|full game|direct play|portable|multiplayer|online-?fix|co-?op)\b/gi, ' ');

  // 10. Edições unificadas (Remastered, Remaster, Deluxe, GOTY, Definitive, etc.)
  cleaned = cleaned.replace(/\b(deluxe edition|digital deluxe|deluxe|ultimate edition|gold edition|premium edition|collector'?s? edition|special edition|limited edition|launch edition|day one edition|royal edition|legacy edition|legendary edition|enhanced edition|director'?s? cut|definitive edition|anniversary edition|game of the year edition|game of the year|goty edition|goty|complete edition|complete collection|prepare to die edition|standard edition|remastered edition|remastered|remaster|edition|bundle|collection|standard)\b/gi, ' ');

  // 11. Grupos de release, repackers e tags de scene
  cleaned = cleaned.replace(/\b(repack|rip|dodi|fitgirl|xatab|kaoskrew|kaos|tinyrepack|elamigos|codex|skidrow|reloaded|cpy|empress|goldberg|rune|tenoke|decepticon|fpkg|ampr|exfat|steamrip|rexagames|paradox|golden leon|freeboot|god|backport|unlocker)\b/gi, ' ');

  // 12. Regiões, línguas e identificadores de disco
  cleaned = cleaned.replace(/\b(portugu[eê]s|pt-br|usa|eur|jpn|rus|eng|update|dlc|steam|direct|crack|multi\d*|pal|ntsc|slus|sles)\b/gi, ' ');
  cleaned = cleaned.replace(/\b(france|germany|italy|spain|japan|korea|australia|brazil|russia|world|europe)\b/gi, ' ');

  // 13. Versões e números de build
  cleaned = cleaned.replace(/\b(?:build|update|patch|hotfix|version|v\.?)\s*#?\d+(\.\d+)*\b/gi, ' ');
  cleaned = cleaned.replace(/\b\d+(\.\d+){1,4}\b/g, ' ');

  // 14. Limpeza de caracteres cirílicos remanescentes
  cleaned = cleaned.replace(/[\u0400-\u04FF]+/gu, ' ');

  // 15. Limpeza de pontuação solta e caracteres repetidos
  cleaned = cleaned.replace(/[-+._\s]{2,}/g, ' ');
  cleaned = cleaned.replace(/^[\s:\-_—–.,'\"\\\/|+[\]()]+|[\s:\-_—–.,'\"\\\/|+[\]()]+$/g, '');
  cleaned = cleaned.replace(/\s+/g, ' ').trim();

  return cleaned || title;
};

GameLinkerApp.prototype.canonicalGameTitle = function(title) {
  return this.cleanGameTitle(title);
};

GameLinkerApp.prototype.canonicalGameKey = function(title) {
  const clean = this.cleanGameTitle(title);
  return clean.toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/['’]s\b/g, 's')
    .replace(/\bmarvels\b/g, 'marvels')
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};
