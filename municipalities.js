// Static lookup of Finnish municipality numbers (kuntanumero).
// Source: Statistics Finland (Tilastokeskus) — these codes are permanent and never change.
// Add more municipalities here as needed.

export const MUNICIPALITIES = {
  // Varsinais-Suomi
  'turku': 853,
  'åbo': 853,
  'kaarina': 202,
  'lieto': 423,
  'naantali': 529,
  'raisio': 680,
  'rusko': 704,
  'salo': 734,
  'somero': 761,
  'loimaa': 430,
  'uusikaupunki': 895,

  // Uusimaa
  'helsinki': 91,
  'helsingfors': 91,
  'espoo': 49,
  'esbo': 49,
  'vantaa': 92,
  'vanda': 92,
  'kauniainen': 235,
  'grankulla': 235,
  'hyvinkää': 106,
  'järvenpää': 186,
  'kerava': 245,
  'kirkkonummi': 257,
  'kyrkslätt': 257,
  'nurmijärvi': 543,
  'sipoo': 753,
  'sibbo': 753,
  'tuusula': 858,
  'vihti': 927,
  'porvoo': 638,
  'borgå': 638,
  'loviisa': 434,
  'lovisa': 434,
  'raasepori': 710,
  'raseborg': 710,

  // Pirkanmaa
  'tampere': 837,
  'tammerfors': 837,
  'kangasala': 211,
  'lempäälä': 418,
  'nokia': 536,
  'pirkkala': 604,
  'ylöjärvi': 980,
  'valkeakoski': 908,

  // Pohjois-Pohjanmaa
  'oulu': 564,
  'uleåborg': 564,
  'ii': 139,
  'kempele': 244,
  'liminka': 425,
  'muhos': 494,
  'oulunsalo': 567,

  // Keski-Suomi
  'jyväskylä': 179,
  'jämsä': 182,
  'muurame': 500,

  // Päijät-Häme
  'lahti': 398,
  'lahtis': 398,
  'heinola': 111,
  'hollola': 98,
  'nastola': 532,

  // Pohjois-Savo
  'kuopio': 297,
  'siilinjärvi': 749,
  'varkaus': 915,

  // Pohjois-Karjala
  'joensuu': 167,
  'lieksa': 422,
  'nurmes': 541,

  // Satakunta
  'pori': 609,
  'björneborg': 609,
  'rauma': 684,
  'raumo': 684,
  'huittinen': 102,

  // Etelä-Savo
  'mikkeli': 491,
  'st michel': 491,
  'savonlinna': 740,
  'nyslott': 740,

  // Etelä-Karjala
  'lappeenranta': 405,
  'villmanstrand': 405,
  'imatra': 153,

  // Kymenlaakso
  'kotka': 285,
  'kouvola': 286,

  // Kanta-Häme
  'hämeenlinna': 109,
  'tavastehus': 109,
  'forssa': 61,
  'riihimäki': 694,

  // Pohjanmaa
  'vaasa': 905,
  'vasa': 905,
  'seinäjoki': 743,
  'mustasaari': 499,
  'korsholm': 499,
  'pietarsaari': 598,
  'jakobstad': 598,

  // Lappi
  'rovaniemi': 698,
  'kemi': 240,
  'tornio': 851,
  'torneå': 851,

  // Kainuu
  'kajaani': 205,
  'kajana': 205,

  // Etelä-Pohjanmaa
  'kauhajoki': 232,
  'kurikka': 301,

  // Keski-Pohjanmaa
  'kokkola': 272,
  'karleby': 272,

  // Ahvenanmaa / Åland
  'maarianhamina': 478,
  'mariehamn': 478,
};

// Finnish region numbers (maakuntanumero).
// Source: Statistics Finland — permanent official codes.
export const REGIONS = {
  'uusimaa': '01',
  'nyland': '01',
  'varsinais-suomi': '02',
  'egentliga finland': '02',
  'satakunta': '04',
  'kanta-häme': '05',
  'egentliga tavastland': '05',
  'pirkanmaa': '06',
  'birkaland': '06',
  'päijät-häme': '07',
  'päijänne-tavastland': '07',
  'kymenlaakso': '08',
  'kymmenedalen': '08',
  'etelä-karjala': '09',
  'södra karelen': '09',
  'south karelia': '09',
  'etelä-savo': '10',
  'södra savolax': '10',
  'pohjois-savo': '11',
  'norra savolax': '11',
  'pohjois-karjala': '12',
  'norra karelen': '12',
  'north karelia': '12',
  'keski-suomi': '13',
  'mellersta finland': '13',
  'central finland': '13',
  'etelä-pohjanmaa': '14',
  'södra österbotten': '14',
  'pohjanmaa': '15',
  'österbotten': '15',
  'ostrobothnia': '15',
  'keski-pohjanmaa': '16',
  'mellersta österbotten': '16',
  'pohjois-pohjanmaa': '17',
  'norra österbotten': '17',
  'kainuu': '18',
  'kajanaland': '18',
  'lappi': '19',
  'lappland': '19',
  'lapland': '19',
  'ahvenanmaa': '21',
  'åland': '21',
};

/**
 * Resolves a city/municipality name to its Statistics Finland number.
 * Case-insensitive. Returns null if not found.
 */
export function resolveMunicipality(name) {
  const key = name.toLowerCase().trim();
  if (MUNICIPALITIES[key] !== undefined) return MUNICIPALITIES[key];
  // Partial match fallback
  const entry = Object.entries(MUNICIPALITIES).find(
    ([k]) => k.includes(key) || key.includes(k)
  );
  return entry ? entry[1] : null;
}

/**
 * Resolves a region name to its Statistics Finland maakunta number.
 * Case-insensitive. Returns null if not found.
 */
export function resolveRegion(name) {
  const key = name.toLowerCase().trim();
  if (REGIONS[key] !== undefined) return REGIONS[key];
  const entry = Object.entries(REGIONS).find(
    ([k]) => k.includes(key) || key.includes(k)
  );
  return entry ? entry[1] : null;
}
