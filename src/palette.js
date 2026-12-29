// Colour record for the London layer, taken from the Wembley Park / Baker Street
// research baseline (docs/world-audit.md §1.3, docs/implementation-map.md).
//
// Each family groups the four or five values that actually distinguish a
// building from its neighbours: the wall or cladding, the trim or stone band,
// the window frame, the glazing and the accent. Geometry reads these instead of
// inventing a hex on every call, so a family can be corrected once when better
// reference imagery arrives.
//
// These are sampled reference values, not measured paint specifications, and
// several are labelled as estimates in the audit.

export const STYLE_FAMILIES = Object.freeze({
  // 1. Wembley Park modern (2010s–2020s): cream render or panel cladding,
  // anthracite frames in white reveals, darker base storey, glazed ground floor.
  wembleyModern: Object.freeze({
    wall: 0xede7dc,
    reveal: 0xffffff,
    frame: 0x1e2a3a,
    glazing: 0x8fa4ae,
    base: 0x4c5661,
    accent: 0x2e6fb7
  }),
  // 2. Metro-land suburban (1930s): low terraces, pitched roofs, London stock.
  metroland: Object.freeze({
    wall: 0x8a5a44,
    trim: 0xd8d2c4,
    frame: 0xf2efe8,
    glazing: 0x768b99,
    roof: 0x5c534e
  }),
  // 3. Wembley civic and venue: bowl red, steel arch, 1934 concrete Arena.
  wembleyCivic: Object.freeze({
    seats: 0xa61d24,
    steel: 0xe6eaef,
    concrete1934: 0xb3aca0,
    paving: 0x9aa0a6
  }),
  // 4. Marylebone Georgian / Regency mansion blocks: brown brick, white-painted
  // stone surrounds, iron balconies, dark shopfronts with gilded lettering.
  maryleboneGeorgian: Object.freeze({
    brick: 0x76503f,
    brickDark: 0x6b4a3a,
    stone: 0xd8d2c4,
    iron: 0x1b1d20,
    shopfront: 0x1b1a17,
    gilt: 0xb9965c
  }),
  // 5. Portland-stone Neoclassical (Chiltern Court, 1927–29): rusticated plinth
  // with round-headed openings, ashlar shaft, slate mansard attic.
  portlandStone: Object.freeze({
    stone: 0xc9c3b4,
    recess: 0x8e8879,
    sash: 0xf4f1e9,
    iron: 0x22262b,
    slate: 0x4a4c4e,
    metalRail: 0x2a2f33
  }),
  // 6. Edwardian Beaux-Arts institutional (309 Regent Street, 1910–12).
  edwardianStone: Object.freeze({
    stone: 0xd6cdbb,
    bronze: 0x6f5a3c,
    glazing: 0x4d5a60,
    marbleRose: 0xb98793,
    marbleVerdigris: 0x6e7c74,
    oak: 0x8a6438,
    seatOlive: 0x8e8b4e
  }),
  // 7. 1960s–70s institutional: white rendered base, teal solar glazing, bronze
  // bands (35 Marylebone Road); ribbed precast fins with dark glass (115 New
  // Cavendish Street).
  institutional1960s: Object.freeze({
    white: 0xe4e1da,
    tealGlass: 0x3e6e62,
    bronze: 0x5a4a3c,
    concrete: 0xa8a49b,
    darkGlass: 0x1e2a2e,
    ribbedFins: 0xb6b1a7,
    // Ambika P3, the converted construction hall: yellow-ochre portal frames.
    portalSteel: 0xc9a227
  }),
  // 8. 2000s–2010s faceted office glass (55 Baker Street, 2008 wrap).
  facetedOffice2000s: Object.freeze({
    silver: 0xb8bcc0,
    graphiteGlass: 0x2a2f35,
    mullion: 0x7e858c,
    retainedStone: 0xc4c0b6,
    retainedRibbon: 0x35393c
  })
});

// Operator and civic accents. These are the fastest visual tell that a lobby
// belongs to a particular residence, so they are kept apart from the façade
// families above.
export const PALETTE = Object.freeze({
  iqMint: 0x9fd6c8,
  iqLime: 0x9acb2c,
  iqGreen: 0x325e1c,
  iqOakSlat: 0xa9803f,
  iqBlue: 0x2e6fb7,
  iqTableTennis: 0x2255a4,

  scapeTeal: 0x1f5a56,
  scapeOrange: 0xe0641f,
  scapeConcrete: 0x9c9a94,
  scapeBanquette: 0x2f6f68,

  yugoPurple: 0x5b3f86,
  yugoGreen: 0x9fb24a,
  yugoCharcoal: 0x33363b,

  harrowSage: 0xbfc7ab,
  harrowBrick: 0x8a5f4b,
  harrowSkyBlueDoor: 0x3f6790,

  tflRed: 0xe1251b,
  tflBlue: 0x102c5c,
  victoriaStone: 0xdad6cc,
  bronzeDark: 0x3f4a3e
});

// Retrofit hint for façades whose storey count is an estimate in the record.
// Keeping this in one place stops a guessed floor count spreading silently
// through a massing model.
export const EVIDENCE = Object.freeze({
  verified: 'verified',
  dateStamped: 'date-stamped',
  estimated: 'estimate'
});
