// ============================================================================
// Р’СЃС‚СЂРѕРµРЅРЅС‹Р№ РЅР°Р±РѕСЂ С„РѕС‚Рѕ-Р·Р°РіР»СѓС€РµРє РјРµСЃС‚/СЂР°Р№РѕРЅРѕРІ РђСЂС…Р°РЅРіРµР»СЊСЃРєР°.
// РњР°РїРїРёРЅРі В«РјРµСЃС‚Рѕ в†’ С„Р°Р№Р» С„РѕС‚РѕВ» + РєР»СЋС‡РµРІС‹Рµ СЃР»РѕРІР° РґР»СЏ РѕРїСЂРµРґРµР»РµРЅРёСЏ РїРѕ РЅР°Р·РІР°РЅРёСЋ
// РѕСЃС‚Р°РЅРѕРІРєРё. Р Р°СЃРїРѕР»Р°РіР°РµС‚СЃСЏ СЂСЏРґРѕРј СЃ РєР°СЂС‚РѕС‡РєРѕР№ Рё РїРѕРґРєР»СЋС‡Р°РµС‚СЃСЏ РєР°Рє СЂРµСЃСѓСЂСЃ.
//
// Р¤Р°Р№Р»С‹: <placeholder>/www/ytransport/photos/
// (РІ HA вЂ” /local/ytransport/photos/)
// ============================================================================

// Р‘Р°Р·РѕРІС‹Р№ РїСѓС‚СЊ РґРѕ РїР°РїРєРё СЃ С„РѕС‚Рѕ. РљР°СЂС‚РѕС‡РєР° РјРѕР¶РµС‚ РїРµСЂРµРѕРїСЂРµРґРµР»РёС‚СЊ С‡РµСЂРµР· РєРѕРЅС„РёРі.
const YB_PHOTOS_BASE = (typeof window !== 'undefined' && window.YB_PHOTOS_BASE) || '/ytransport/photos/';

// РњР°РїРїРёРЅРі РјРµСЃС‚Рѕ -> РєР»СЋС‡РµРІС‹Рµ СЃР»РѕРІР° (РїРѕРёСЃРє РїРѕ РЅР°Р·РІР°РЅРёСЋ РѕСЃС‚Р°РЅРѕРІРєРё, СЂРµРіРёСЃС‚СЂРѕРЅРµР·Р°РІРёСЃРёРјРѕ).
// РџРѕСЂСЏРґРѕРє РІР°Р¶РµРЅ: РїРµСЂРІС‹Рµ Р·Р°РїРёСЃРё РїРµСЂРµРєСЂС‹РІР°СЋС‚ Р±РѕР»РµРµ РѕР±С‰РёРµ.
const YB_DISTRICT_MAP = [
  { id: 'solombala',      file: 'solombala.jpg',      words: ['СЃРѕР»РѕРјР±Р°Р»', 'СЃРѕР»РѕРјР±Р°'],          label: 'РЎРѕР»РѕРјР±Р°Р»Р°' },
  { id: 'mayskaya-gorka', file: 'mayskaya-gorka.jpg', words: ['РјР°Р№СЃРє'],                         label: 'РњР°Р№СЃРєР°СЏ РіРѕСЂРєР°' },
  { id: 'varavino',       file: 'varavino.jpg',       words: ['РІР°СЂР°РІРёРЅРѕ', 'С„Р°РєС‚РѕСЂРёСЏ'],          label: 'Р’Р°СЂР°РІРёРЅРѕ-Р¤Р°РєС‚РѕСЂРёСЏ' },
  { id: 'isakogorka',     file: 'isakogorka.jpg',     words: ['РёСЃР°РєРѕРіРѕСЂ'],                      label: 'РСЃР°РєРѕРіРѕСЂРєР°' },
  { id: 'tsiglomen',      file: 'tsiglomen.jpg',      words: ['С†РёРіР»РѕРјРµРЅ'],                      label: 'Р¦РёРіР»РѕРјРµРЅСЊ' },
  { id: 'krasnoflotsky',  file: 'krasnoflotsky.jpg',  words: ['РєСЂР°СЃРЅРѕС„Р»РѕС‚', 'РѕСЃС‚СЂРѕРІ', 'РѕСЃС‚СЂРѕРІР°'], label: 'РљСЂР°СЃРЅРѕС„Р»РѕС‚СЃРєРёР№' },
  { id: 'lomonosovsky',   file: 'lomonosovsky.jpg',   words: ['Р»РѕРјРѕРЅРѕСЃРѕРІ', 'С‚СЂРѕРёС†Рє'],           label: 'Р›РѕРјРѕРЅРѕСЃРѕРІСЃРєРёР№' },
  { id: 'pomorskaya',     file: 'pomorskaya.jpg',     words: ['РїРѕРјРѕСЂСЃРє', 'РѕРєС‚СЏР±СЂСЊСЃРє'],          label: 'РћРєС‚СЏР±СЂСЊСЃРєРёР№' },
  { id: 'center',         file: 'center.jpg',         words: ['РіРѕСЃС‚РёРЅ', 'РїР»РѕС‰Р°РґСЊ Р»РµРЅРёРЅР°'],            label: 'Р¦РµРЅС‚СЂ' },
  { id: 'naberezhnaya',   file: 'naberezhnaya.jpg',   words: ['РЅР°Р±РµСЂРµР¶РЅ', 'СЃРµРІРµСЂРЅ', 'СЂРµС‡РЅ'],     label: 'РќР°Р±РµСЂРµР¶РЅР°СЏ' },
  { id: 'vokzal',         file: 'vokzal.jpg',         words: ['РІРѕРєР·Р°Р»', 'Р¶/Рґ'],                 label: 'Р’РѕРєР·Р°Р»' },
  { id: 'aeroport',       file: 'aeroport.jpg',       words: ['Р°СЌСЂРѕРїРѕСЂС‚', 'С‚Р°Р»Р°Рі'],             label: 'РђСЌСЂРѕРїРѕСЂС‚' },
  { id: 'dvinskoi',       file: 'dvinskoi.jpg',       words: ['РґРІРёРЅСЃРє', 'Р±РµСЂРµР·РЅРёРє'],            label: 'Р”РІРёРЅСЃРєРѕР№' },
  { id: 'novoeflat',      file: 'novoeflat.jpg',      words: ['РЅРѕРІС‹С…', 'РјРёРєСЂРѕСЂР°Р№РѕРЅ'],           label: 'РќРѕРІС‹Рµ РєРІР°СЂС‚Р°Р»С‹' },
];

// Р¤РѕР»Р±СЌРє вЂ” РѕР±С‰РёР№ РІРёРґ РіРѕСЂРѕРґР°.
const YB_CITY = { id: 'city', file: 'city.jpg', label: 'РђСЂС…Р°РЅРіРµР»СЊСЃРє' };

// РћРїСЂРµРґРµР»РёС‚СЊ РјРµСЃС‚Рѕ РїРѕ РЅР°Р·РІР°РЅРёСЋ РѕСЃС‚Р°РЅРѕРІРєРё. Р’РѕР·РІСЂР°С‰Р°РµС‚ {id, file, label, full}
// РёР»Рё NULL, РµСЃР»Рё РЅРёС‡РµРіРѕ РЅРµ РїРѕРґРѕС€Р»Рѕ.
function ybMatchDistrict(name) {
  if (!name) return null;
  const n = String(name).toLowerCase();
  for (const d of YB_DISTRICT_MAP) {
    for (const w of d.words) {
      if (n.includes(w.toLowerCase())) {
        return { ...d, full: YB_PHOTOS_BASE + d.file };
      }
    }
  }
  return null;
}

// РџРѕР»СѓС‡РёС‚СЊ URL С„РѕС‚Рѕ РјРµСЃС‚Р°. РЈС‡РёС‚С‹РІР°РµС‚ СЂСѓС‡РЅРѕР№ РѕРІРµСЂСЂР°Р№Рґ СЂР°Р№РѕРЅР° РёР· РєРѕРЅС„РёРіР°.
function ybPlacePhotoUrl(name, districtOverride) {
  // 1. РЇРІРЅС‹Р№ РѕРІРµСЂСЂР°Р№Рґ СЂР°Р№РѕРЅР° (district_override РёР· РєРѕРЅС„РёРіР° РєР°СЂС‚РѕС‡РєРё).
  if (districtOverride) {
    const ov = ybMatchDistrict(districtOverride);
    if (ov) return ov.full;
  }
  // 2. РђРІС‚РѕРѕРїСЂРµРґРµР»РµРЅРёРµ РїРѕ РЅР°Р·РІР°РЅРёСЋ РѕСЃС‚Р°РЅРѕРІРєРё.
  const m = ybMatchDistrict(name);
  if (m) return m.full;
  // 3. Р¤РѕР»Р±СЌРє вЂ” РіРѕСЂРѕРґ.
  return YB_PHOTOS_BASE + YB_CITY.file;
}

// РЎРїРёСЃРѕРє РІСЃРµС… РґРѕСЃС‚СѓРїРЅС‹С… РјРµСЃС‚ (РґР»СЏ РЅР°РіР»СЏРґРЅРѕСЃС‚Рё/РЅР°СЃС‚СЂРѕРµРє).
function ybAllPlaces() {
  return YB_DISTRICT_MAP.map((d) => ({ id: d.id, label: d.label, file: YB_PHOTOS_BASE + d.file }))
    .concat([{ id: YB_CITY.id, label: YB_CITY.label, file: YB_PHOTOS_BASE + YB_CITY.file }]);
}

// Р­РєСЃРїРѕСЂС‚ РґР»СЏ РїРѕРґРєР»СЋС‡РµРЅРёСЏ РєР°Рє ES-РјРѕРґСѓР»СЏ.
if (typeof window !== 'undefined') {
  window.YBDistrictMap = YB_DISTRICT_MAP;
  window.YBPhotosBase = YB_PHOTOS_BASE;
  window.ybMatchDistrict = ybMatchDistrict;
  window.ybPlacePhotoUrl = ybPlacePhotoUrl;
  window.ybAllPlaces = ybAllPlaces;
}

export { YB_DISTRICT_MAP, YB_PHOTOS_BASE, YB_CITY, ybMatchDistrict, ybPlacePhotoUrl, ybAllPlaces };
