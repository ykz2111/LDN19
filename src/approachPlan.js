// Dated, confidence-rated plan for the four Jubilee street approaches that
// join Thames Walk at Bond Street, Green Park, Bermondsey and Canada Water.
// The full source register and reuse limits live in docs/LONDON_REFERENCE_PACK.md.
//
// Coordinates are local east/north metres from the Westminster anchor used by
// thamesPlan.js: e = round(-55 + (lon + 0.124861) * 69400),
// n = round(-8 + (51.50132 - lat) * 111250). World x = -11000 - e and
// world s = 6800 + n. Building footprints come from the OpenStreetMap snapshot
// (ODbL, 2026-12-30); heights and decorative elevations are estimates unless a
// heritage record fixes them.

export const APPROACH_SOURCE_IDS = [
  'tfl-stoppoint',
  'tfl-elizabeth-bond-2022',
  'he-ritz-1226499',
  'he-ra-1226676',
  'he-burlington-arcade-1066338',
  'he-st-james-piccadilly-1226621',
  'he-handel-25-brook-1066382',
  'he-green-park-1000806',
  'he-st-jamess-park-1000483',
  'he-southwark-park-1000838',
  'royal-parks-green-park',
  'royal-parks-st-jamess-park',
  'sjp-history',
  'handel-history',
  'ra-visit',
  'fortnum-piccadilly',
  'westminster-conservation',
  'osm-odbl-2026',
  'cw-library-plans',
  'cw-library-scrutiny-2010',
  'cw-library-czwg',
  'cw-library-bbc-2011',
  'cw-library-southwark',
  'cw-theatre-southwark',
  'cw-masterplan',
  'cw-181604-2020',
  'cw-dockside-2021',
  'southwark-park-southwark'
];

// Runtime subset of the reference pack. Every record is dated, graded for
// whether it proves a November 2019 condition, and carries a reuse limit.
export const APPROACH_SOURCES = {
  'tfl-stoppoint': {
    title: 'TfL Unified API StopPoint records (stations, entrances, bus station)',
    url: 'https://api.tfl.gov.uk/StopPoint/940GZZLUBND',
    date: 'Live API, accessed 2026-12-30',
    proves2019: 'partial',
    provesNote: 'Station identity and Underground line service are long-standing; entrance coordinates and the Elizabeth line children are present-day. Each 2019 entrance is not individually dated.',
    supports: 'Station centres, Tube/Overground entrance coordinates and Canada Water bus station position.',
    confidence: 'high for current coordinates; medium for 2019 entrance configuration',
    reuse: 'TfL data; factual use only, no map tiles or logos; API terms apply.'
  },
  'tfl-elizabeth-bond-2022': {
    title: 'TfL press release: Bond Street’s new Elizabeth line station now open',
    url: 'https://tfl.gov.uk/info-for/media/press-releases/2022/october/bond-street-s-new-elizabeth-line-station-now-open',
    date: '23 October 2022 (opened 24 October 2022)',
    proves2019: 'no',
    provesNote: 'Shows the Elizabeth line station and its Davies Street / Hanover Square entrances post-date November 2019.',
    supports: 'Exclusion of the two Elizabeth line entrances from the 2019 Bond Street approach.',
    confidence: 'high',
    reuse: 'TfL press material; factual reference only.'
  },
  'he-ritz-1226499': {
    title: 'Historic England list entry 1226499: The Ritz Hotel',
    url: 'https://historicengland.org.uk/listing/the-list/list-entry/1226499',
    date: 'Listed 10 March 1965; building 1906',
    proves2019: 'yes',
    provesNote: 'Listed fabric of 1906 existed in November 2019; listing does not prove 2019 hotel operation.',
    supports: 'Identity, Grade II* status, Piccadilly corner position, storeys and mansard character.',
    confidence: 'high for identity and listed fabric; medium for dimensions',
    reuse: 'List text © Historic England, Open Government Licence v3.0; no map artwork reused.'
  },
  'he-ra-1226676': {
    title: 'Historic England list entry 1226676: Royal Academy including Burlington House',
    url: 'https://historicengland.org.uk/listing/the-list/list-entry/1226676',
    date: 'Listed 5 February 1970; amended 6 September 2000 and 2018',
    proves2019: 'yes',
    provesNote: 'The Burlington House complex and galleries existed in November 2019.',
    supports: 'Identity, Grade II* status, entrance hall, staircase, main galleries and octagon layout.',
    confidence: 'high for identity and described plan sequence; medium for visitor circulation',
    reuse: 'List text © Historic England, OGL v3.0; no images or drawings reused.'
  },
  'he-burlington-arcade-1066338': {
    title: 'Historic England list entry 1066338: 1–72 Burlington Arcade and 51 Piccadilly',
    url: 'https://historicengland.org.uk/listing/the-list/list-entry/1066338',
    date: 'Listed 24 February 1958; built 1818–19',
    proves2019: 'yes',
    provesNote: 'The arcade structure and its 1954 restoration existed in November 2019.',
    supports: 'Covered arcade form, two-shop bays, glazed roof-lights, Piccadilly and Burlington Gardens portals.',
    confidence: 'high for identity and form; medium for dimensions',
    reuse: 'List text © Historic England, OGL v3.0; no tenant names or photographs reused.'
  },
  'he-st-james-piccadilly-1226621': {
    title: 'Historic England list entry 1226621: Church of St James’s Piccadilly',
    url: 'https://historicengland.org.uk/listing/the-list/list-entry/1226621',
    date: 'Listed 24 February 1958; church 1676–84, restored 1947–54',
    proves2019: 'yes',
    provesNote: 'The post-war restored church and 1968 spire existed in November 2019.',
    supports: 'Grade I status, Wren plan, brick and Portland dressings, gallery columns, barrel vault, Gibbons reredos.',
    confidence: 'high for listed identity and interior elements; medium for dimensions',
    reuse: 'List text © Historic England, OGL v3.0; no images reused.'
  },
  'he-handel-25-brook-1066382': {
    title: 'Historic England list entry 1066382: No. 25 Brook Street',
    url: 'https://historicengland.org.uk/listing/the-list/list-entry/1066382',
    date: 'Listed 24 February 1958; house c.1725',
    proves2019: 'yes',
    provesNote: 'Handel’s house fabric existed in November 2019.',
    supports: 'Grade I status, four-storey red-brick terrace form, three-window bays and pilasters.',
    confidence: 'high for listed form; medium for museum fit-out',
    reuse: 'List text © Historic England, OGL v3.0; no images reused.'
  },
  'he-green-park-1000806': {
    title: 'Historic England list entry 1000806: Green Park',
    url: 'https://historicengland.org.uk/listing/the-list/list-entry/1000806',
    date: 'First listed 1 October 1987; amended 2 August 2011',
    proves2019: 'yes',
    provesNote: 'Registered landscape, Ritz Gate, Queen’s Walk and Broad Walk predate November 2019; the 2011 note records station reconstruction at that date.',
    supports: 'Park extent, public open space status, entrances, paths and 20.6 ha boundary.',
    confidence: 'high for park identity and named features; medium for path widths',
    reuse: 'List text © Historic England, OGL v3.0; map © Crown copyright and/or database right 2026 OS; not reproduced.'
  },
  'he-st-jamess-park-1000483': {
    title: 'Historic England list entry 1000483: St James’s Park',
    url: 'https://historicengland.org.uk/listing/the-list/list-entry/1000483',
    date: 'First listed 1 October 1987; minor enhancement 24 May 2023',
    proves2019: 'yes',
    provesNote: 'Registered landscape, lake, stone bridge, Storey’s Gate and path network predate November 2019.',
    supports: 'Grade I park, c.32 ha boundary, Storey’s Gate entrance, lake and bridge crossing.',
    confidence: 'high for park identity and layout; medium for exact path line',
    reuse: 'List text © Historic England, OGL v3.0; no map or photo reused.'
  },
  'he-southwark-park-1000838': {
    title: 'Historic England list entry 1000838: Southwark Park',
    url: 'https://historicengland.org.uk/listing/the-list/list-entry/1000838',
    date: 'First listed 1 October 1987',
    proves2019: 'yes',
    provesNote: 'Registered park opened 9 June 1869 and existed in November 2019.',
    supports: 'Grade II park, c.26 ha, Jamaica Road entrances (Christ Church Gate, Paradise Gate) and north boundary.',
    confidence: 'high for identity and gates; medium for present-day path alignment',
    reuse: 'List text © Historic England, OGL v3.0; no map or photo reused.'
  },
  'royal-parks-green-park': {
    title: 'The Royal Parks: The Green Park visitor page',
    url: 'https://www.royalparks.org.uk/visit/parks/green-park',
    date: 'Live page, accessed 2026-12-30',
    proves2019: 'partial',
    provesNote: 'Current opening note (some pedestrian gates 5am–midnight) is not a 2019 record; park status is long-standing.',
    supports: 'Public park access, war memorials, simplicity of landscape.',
    confidence: 'medium for 2019 access terms; high for park identity',
    reuse: 'Royal Parks page; factual reference only, no images reused.'
  },
  'royal-parks-st-jamess-park': {
    title: 'The Royal Parks: St. James’s Park visitor page',
    url: 'https://www.royalparks.org.uk/visit/parks/st-jamess-park',
    date: 'Live page, accessed 2026-12-30',
    proves2019: 'partial',
    provesNote: 'Describes present visitor features; lake, pelicans and The Mall are long-standing.',
    supports: 'Public park destination, lake and ceremonial setting.',
    confidence: 'medium',
    reuse: 'Royal Parks page; factual reference only, no images reused.'
  },
  'sjp-history': {
    title: 'St James’s Church Piccadilly: Explore our history',
    url: 'https://www.sjp.org.uk/history/',
    date: 'Live page, accessed 2026-12-30',
    proves2019: 'partial',
    provesNote: 'Long-standing parish since 1684 and post-1940 rebuilding; current events are not 2019 history.',
    supports: 'Grade I church, Wren attribution, post-war rebuild, public courtyard and Southwood Garden.',
    confidence: 'medium–high for church existence and use; medium for 2019 opening pattern',
    reuse: 'Parish page; factual reference only, no images reused.'
  },
  'handel-history': {
    title: 'Handel Hendrix House: Our History',
    url: 'https://handelhendrix.org/about-us/our-history',
    date: 'Live page, accessed 2026-12-30',
    proves2019: 'yes',
    provesNote: 'Museum opened 8 November 2001; phase one lift access and visitor facilities opened February 2016; the Hallelujah Project construction began in 2021, after November 2019.',
    supports: 'Museum existence in 2019, lift access and visitor use of 25 Brook Street before the 2021 works.',
    confidence: 'high for 2001–2019 status; medium for 2019 room layout',
    reuse: 'Trust page; factual reference only, no images or logos reused.'
  },
  'ra-visit': {
    title: 'Royal Academy of Arts: Plan your visit',
    url: 'https://www.royalacademy.org.uk/visit',
    date: 'Live page, accessed 2026-12-30',
    proves2019: 'partial',
    provesNote: 'Current opening hours and the 2026–27 Burlington Gardens closure are not 2019 conditions; the Burlington House entrance and public galleries are long-standing.',
    supports: 'Public Burlington House entrance on Piccadilly, free displays, cafés and Green Park tube access.',
    confidence: 'medium',
    reuse: 'RA page; factual reference only, no building map or artwork reused.'
  },
  'fortnum-piccadilly': {
    title: 'Fortnum & Mason: Piccadilly flagship',
    url: 'https://www.fortnumandmason.com/piccadilly',
    date: 'Live page, accessed 2026-12-30 (rendered page is script-driven)',
    proves2019: 'partial',
    provesNote: 'Current store page confirms the long-standing 181 Piccadilly address; present fit-out and trading hours are not 2019 proof.',
    supports: 'Flagship store position at 181 Piccadilly (OSM footprint), public department-store use.',
    confidence: 'medium for 2019 operation; high for address',
    reuse: 'Official store page; factual reference only, no brands, logos or photographs reproduced.'
  },
  'westminster-conservation': {
    title: 'Westminster City Council: Conservation areas and St James’s Conservation Area Audit SPG',
    url: 'https://www.westminster.gov.uk/planning-building-control-and-environmental-regulations/design-and-heritage/conservation-areas',
    date: 'Council page updated 13 January 2023; audit record dated 21 February 2008',
    proves2019: 'partial',
    provesNote: 'Conservation designations and audit characterisation predate 2019; the page is current.',
    supports: 'West End conservation-area context, street grain and building-height restraint for illustrative blocks.',
    confidence: 'medium',
    reuse: 'Westminster City Council / OGL where stated; audit maps not reproduced.'
  },
  'osm-odbl-2026': {
    title: 'OpenStreetMap contributors: street centrelines and building footprints',
    url: 'https://www.openstreetmap.org/copyright',
    date: 'API snapshot 30 December 2026',
    proves2019: 'partial',
    provesNote: 'Contemporary geometry; long-standing streets and listed buildings predate 2019, but individual footprints and road layouts are not a 2019 survey.',
    supports: 'Street alignments, building polygons, park and water extents, TfL-coordinate cross-checks.',
    confidence: 'high for current topology; medium for 2019 condition',
    reuse: '© OpenStreetMap contributors, Open Database License 1.0 (attribution and share-alike for derived data).'
  },
  'cw-library-plans': {
    title: 'Southwark Council planning register: Canada Water Library (07/AP/1174; 10/AP/2203; 17/AP/2697)',
    url: 'https://planning.southwark.gov.uk/online-applications/applicationDetails.do?activeTab=documents&keyVal=ZZZV1UKBWR282',
    date: 'Permission 07/AP/1174 dated 21 August 2007; 10/AP/2203 decided 21 October 2010; 17/AP/2697 decided 29 September 2017',
    proves2019: 'yes',
    provesNote: 'Library construction permission 2007, 2010 general-arrangement/plaza amendments and 2017 front and rear entrance works were all in place before November 2019.',
    supports: 'Library site on Surrey Quays Road, plaza and crossing works, front and rear entrances, plan drawing titles C252-1 D1000/D1001 (held in register; drawings not extracted).',
    confidence: 'high for planning history and entrance count; medium for plan dimensions (documents not downloaded)',
    reuse: 'Southwark Council planning register, OGL where stated; drawings not reproduced.'
  },
  'cw-library-scrutiny-2010': {
    title: 'Southwark Council Regeneration and Leisure Scrutiny Sub-Committee: Canada Water Library update',
    url: 'https://moderngov.southwark.gov.uk/mgAi.aspx?ID=10497',
    date: '29 June 2010',
    proves2019: 'yes',
    provesNote: 'Records construction begun June 2009 and completion due 2011, so the building opened before November 2019.',
    supports: 'Tube entrance combined with library floor, lifts to all floors, toilets, adult changing, café, Wi-Fi, library and learning use.',
    confidence: 'high for design programme and access provision; medium for final built detail',
    reuse: 'Southwark Council committee minutes; factual reference only.'
  },
  'cw-library-czwg': {
    title: 'CZWG Architects: Canada Water Library project page',
    url: 'https://czwg.com/projects/community-and-public-use/canada-water-library/',
    date: 'Live page, accessed 2026-12-30; building completed 2011',
    proves2019: 'yes',
    provesNote: 'Completed 2011; records 3,000 m² library, performance space and café, inverted pyramid form, 60° overhang, bronze anodised perforated aluminium cladding and integration with the tube/bus station and basin.',
    supports: 'Library massing and material description, ground-floor entrance relationship and public programme.',
    confidence: 'high for built form and programme; medium for dimensions',
    reuse: 'CZWG project text and drawings © CZWG; factual reference only, no images or PDF reproduced.'
  },
  'cw-library-bbc-2011': {
    title: 'BBC News: “Super library” in Southwark opens its doors',
    url: 'https://www.bbc.co.uk/news/uk-england-london-15912616',
    date: '28 November 2011',
    proves2019: 'yes',
    provesNote: 'Dated opening report proves the library was operating well before November 2019.',
    supports: 'Opened 2011, 40,000 items, theatre performances and courses, Tube entrance part of the building.',
    confidence: 'high',
    reuse: 'BBC News © BBC; factual reference only.'
  },
  'cw-library-southwark': {
    title: 'Southwark Council: Canada Water Library page',
    url: 'https://www.southwark.gov.uk/culture-and-sport/libraries/find-library/canada-water-library',
    date: 'Live page, accessed 2026-12-30',
    proves2019: 'partial',
    provesNote: 'Current hours, activities and 41 study spaces are present-day; the café/ground-floor browsing, lift to all floors and toilets are consistent with the 2010–2011 records.',
    supports: 'Ground-floor café and quick-pick function, lift to all floors, ground and first-floor toilets, accessible facilities.',
    confidence: 'medium for 2019 detail; high for address 21 Surrey Quays Road',
    reuse: 'Southwark Council page; factual reference only, no logos reused.'
  },
  'cw-theatre-southwark': {
    title: 'Southwark Council: Canada Water Theatre',
    url: 'https://www.southwark.gov.uk/culture-and-sport/arts-and-culture/find-creative-workspace/canada-water-theatre-0',
    date: 'Live page, accessed 2026-12-30',
    proves2019: 'partial',
    provesNote: 'Current management (Theatre Peckham) post-dates 2019; a 150-seat venue inside the library is supported by the 2011 opening reports.',
    supports: '150-seat community performance venue housed within Canada Water Library.',
    confidence: 'medium',
    reuse: 'Southwark Council page; factual reference only.'
  },
  'cw-masterplan': {
    title: 'Southwark Council: Canada Water Masterplan',
    url: 'https://www.southwark.gov.uk/planning-environment-and-building-control/current-and-future-development/canada-water-masterplan',
    date: 'Live page, accessed 2026-12-30; Master Development Agreement 2018',
    proves2019: 'no',
    provesNote: 'A 15-year plan agreed 2018 and under construction after 2019; its consented buildings are not 2019 built fabric.',
    supports: 'Masterplan boundary and programme, confirmation that delivery lies after November 2019.',
    confidence: 'high for plan status; not evidence of 2019 buildings',
    reuse: 'Southwark Council page and 2018 agreement; factual reference only, no masterplan images reproduced.'
  },
  'cw-181604-2020': {
    title: 'Southwark Council planning permission 18/AP/1604 (hybrid permission dated 29 May 2020)',
    url: 'https://planning.southwark.gov.uk/online-applications/applicationDetails.do?keyVal=THR3DAKBHNE00&activeTab=summary',
    date: 'Hybrid permission dated 29 May 2020 (referenced by later Southwark applications)',
    proves2019: 'no',
    provesNote: 'Granted six months after November 2019; none of its consented demolition or new buildings can be shown as 2019 fabric.',
    supports: 'Exclusion of masterplan demolitions and new buildings from the 2019 Canada Water scene.',
    confidence: 'high for date; medium for detailed scope',
    reuse: 'Southwark Council planning register; factual reference only.'
  },
  'cw-dockside-2021': {
    title: 'Southwark Council: Canada Water Dockside outline permission 21/AP/2655',
    url: 'https://planning.southwark.gov.uk/online-applications/applicationDetails.do?activeTab=summary&keyVal=RQUMN7KBLV800',
    date: 'Application 2021; outline permission granted 18 January 2023 (per 2025 planning statement)',
    proves2019: 'no',
    provesNote: 'The 2021 Dockside permission post-dates November 2019 and must not be depicted as already built.',
    supports: 'Exclusion of Dockside offices and the consented redevelopment of the retail park from 2019.',
    confidence: 'high for post-2019 consent; medium for exact grant date from secondary statement',
    reuse: 'Southwark Council planning register; factual reference only.'
  },
  'southwark-park-southwark': {
    title: 'Southwark Council: Southwark Park',
    url: 'https://www.southwark.gov.uk/culture-and-sport/parks-and-open-spaces/find-park/southwark-park',
    date: 'Live page, accessed 2026-12-30',
    proves2019: 'partial',
    provesNote: 'Describes the present park, café and galleries; the park opened 1869 and its boundary is confirmed by the registered entry.',
    supports: 'Park boundary, Jamaica Road gates, public park use, 63 acres, lake and gardens.',
    confidence: 'medium–high',
    reuse: 'Southwark Council page; factual reference only, no images reused.'
  }
};

// Supported landmark buildings selected only after the records above supported
// them. Polygons are simplified OSM footprints (ODbL); heights and decorative
// elevations are illustrative estimates except where the listing fixes storeys.
export const APPROACH_BUILDINGS = [
  {
    id: 'ritz', name: 'The Ritz Hotel', kind: 'ritz', height: 24.5, roof: 5.5,
    sources: ['he-ritz-1226499', 'osm-odbl-2026'], status: 'supported',
    confidence: 'high identity; estimated dimensions',
    polygon: [[-1255,-638],[-1251,-641],[-1195,-678],[-1175,-644],[-1193,-634],[-1197,-631],[-1201,-638],[-1217,-628],[-1240,-613]],
    note: 'Grade II* 1906 Mewés and Davis hotel; six storeys plus two dormer tiers in a steep mansard per listing; modelled height and facade rhythm are estimates.'
  },
  {
    id: 'royal-academy', name: 'Royal Academy of Arts · Burlington House', kind: 'royal-academy', height: 16.5,
    sources: ['he-ra-1226676', 'osm-odbl-2026', 'ra-visit'], status: 'supported',
    confidence: 'high identity and plan sequence; estimated dimensions',
    polygon: [[-1129,-897],[-1072,-931],[-1062,-927],[-1052,-901],[-1045,-895],[-1056,-889],[-1054,-886],[-1046,-891],[-1040,-883],[-1048,-879],[-1050,-876],[-1057,-869],[-1068,-863],[-1076,-857],[-1084,-853],[-1089,-853],[-1093,-854],[-1094,-852],[-1098,-849]],
    note: 'Grade II* Burlington House and galleries; Piccadilly entrance, forecourt and gallery interior are representative estimates from the list description.'
  },
  {
    id: 'royal-academy-gardens', name: 'Royal Academy · 6 Burlington Gardens', kind: 'royal-academy', height: 14,
    sources: ['he-ra-1226676', 'osm-odbl-2026'], status: 'supported',
    confidence: 'high identity; estimated dimensions',
    polygon: [[-1095,-975],[-1155,-940],[-1142,-919],[-1135,-924],[-1129,-914],[-1086,-940],[-1075,-942],[-1087,-943],[-1082,-954]],
    note: 'Rear Burlington Gardens building linked to Burlington House; shown as a simple listed-stone massing north of the main galleries.'
  },
  {
    id: 'burlington-arcade', name: 'Burlington Arcade', kind: 'arcade', height: 9.5,
    sources: ['he-burlington-arcade-1066338', 'osm-odbl-2026'], status: 'supported',
    confidence: 'high form; estimated dimensions',
    corridor: [[-1072,-788],[-1167,-938]], width: 4.6,
    note: 'Grade II 1818–19 Samuel Ware arcade; 179 m corridor and two-shop bay rhythm from the listing and OSM centreline; width, height and roof detail are estimates.'
  },
  {
    id: 'fortnum', name: 'Fortnum & Mason · 181 Piccadilly', kind: 'fortnum', height: 21,
    sources: ['fortnum-piccadilly', 'osm-odbl-2026'], status: 'supported',
    confidence: 'medium identity and address; estimated elevation',
    polygon: [[-974,-808],[-987,-802],[-1006,-790],[-1001,-780],[-987,-748],[-983,-747],[-951,-764]],
    note: 'Long-standing flagship store at 181 Piccadilly; current store page is not proof of 2019 trading hours or interior fit-out. Facade and clock are illustrative.'
  },
  {
    id: 'st-james-church', name: 'St James’s Church · Piccadilly', kind: 'church', height: 13.5, tower: 22,
    sources: ['he-st-james-piccadilly-1226621', 'sjp-history', 'osm-odbl-2026'], status: 'supported',
    confidence: 'high identity; estimated dimensions',
    polygon: [[-863,-842],[-869,-839],[-886,-828],[-886,-811],[-884,-807],[-880,-809],[-877,-810],[-852,-821]],
    note: 'Grade I Wren church 1676–84, restored 1947–54 with 1968 spire; brick body, Doric porch, tower and interior are representative estimates.'
  },
  {
    id: 'handel-house', name: 'Handel & Hendrix House · 25 Brook Street', kind: 'handel', height: 13,
    sources: ['he-handel-25-brook-1066382', 'handel-history', 'osm-odbl-2026'], status: 'supported',
    confidence: 'high listed form; estimated elevation',
    polygon: [[-1517,-1315],[-1519,-1314],[-1517,-1293],[-1511,-1296]],
    note: 'Grade I c.1725 four-storey brick house; museum opened 2001 with lift access from 2016; 2021 works excluded from the 2019 view.'
  },
  {
    id: 'canada-water-library', name: 'Canada Water Library', kind: 'library', height: 19.5,
    sources: ['cw-library-plans', 'cw-library-scrutiny-2010', 'cw-library-czwg', 'cw-library-bbc-2011', 'cw-library-southwark', 'cw-theatre-southwark', 'osm-odbl-2026'],
    status: 'supported', confidence: 'high form and programme; estimated dimensions',
    polygon: [[5184,380],[5195,376],[5228,388],[5228,397],[5228,400],[5228,408],[5188,420],[5182,417],[5177,413]],
    note: 'Opened 2011 inverted pyramid, 3,000 m² library/performance/café; Tube entrance integrated; geometry and floor layout are representative estimates.'
  },
  {
    id: 'canada-water-bus-station', name: 'Canada Water Bus Station', kind: 'bus', height: 4.2,
    sources: ['tfl-stoppoint', 'osm-odbl-2026'], status: 'supported',
    confidence: 'medium for 2019 form; estimated canopy',
    polygon: [[5098,318],[5124,318],[5124,398],[5098,398]],
    note: 'TfL interchange bus station west of the library; enclosed concourse massing and canopy are illustrative estimates.'
  },
  {
    id: 'southwark-park-pavilion', name: 'Southwark Park Pavilion · Café & Lake Gallery', kind: 'park-pavilion', height: 6.2,
    sources: ['he-southwark-park-1000838', 'southwark-park-southwark'], status: 'supported',
    confidence: 'medium–high for park café & gallery facilities; estimated footprint and dimensions',
    polygon: [[4691,344],[4717,344],[4717,374],[4691,374]],
    note: 'Representative larch-and-brick lakeside park pavilion housing the park café and Lake Gallery exhibition space; dimensions and layout are estimates.'
  }
];

// Walkable approach paths added to the Thames network (east/north metres).
// width is the half-width used by collision, routing and plan checks.
export const APPROACH_PATHS = [
  {
    id: 'burlington-arcade', name: 'Burlington Arcade', kind: 'arcade', width: 2.3,
    points: [[-1072,-774],[-1072,-788],[-1167,-938]],
    sources: ['he-burlington-arcade-1066338', 'osm-odbl-2026'], estimated: false,
    note: 'Covered public arcade corridor following the OSM centreline; 4.6 m clear width assumed.'
  },
  {
    id: 'royal-academy-forecourt', name: 'Royal Academy forecourt', kind: 'forecourt', width: 5.2,
    points: [[-1057,-781],[-1068,-858]],
    sources: ['he-ra-1226676'], estimated: true,
    note: 'Estimated ceremonial forecourt from Piccadilly to the Burlington House entrance; depth not surveyed.'
  },
  {
    id: 'st-james-church-forecourt', name: 'St James’s Church forecourt', kind: 'forecourt', width: 5.2,
    points: [[-884,-871],[-872,-869],[-872,-846]],
    sources: ['he-st-james-piccadilly-1226621', 'sjp-history'], estimated: true,
    note: 'Estimated paved approach from Piccadilly to the church porch and courtyard.'
  },
  {
    id: 'green-park-forecourt', name: 'Green Park station forecourt', kind: 'plaza', width: 13,
    points: [[-1299,-634],[-1300,-610],[-1310,-590],[-1324,-581]],
    sources: ['tfl-stoppoint', 'he-green-park-1000806'], estimated: true,
    note: 'TfL entrance positions define the paved forecourt; paving extent and radius are estimated.'
  },
  {
    id: 'green-park-path', name: 'Green Park · Ritz Gate path', kind: 'path', width: 5,
    points: [[-1310,-590],[-1290,-560],[-1255,-545],[-1235,-575],[-1275,-605],[-1300,-628],[-1299,-634]],
    sources: ['he-green-park-1000806', 'royal-parks-green-park'], estimated: true,
    note: 'Estimated short loop from the Ritz Gate into the park corner; not a full park path survey.'
  },
  {
    id: 'bond-station-north', name: 'Bond Street station · north entrances', kind: 'plaza', width: 4.5,
    points: [[-1780,-1452],[-1758,-1468],[-1740,-1476]],
    sources: ['tfl-stoppoint'], estimated: true,
    note: 'Estimated station forecourt linking the TfL Underground entrance coordinates to Oxford Street.'
  },
  {
    id: 'bond-station-south', name: 'Bond Street station · south entrances', kind: 'plaza', width: 4.5,
    points: [[-1780,-1452],[-1775,-1430],[-1737,-1423]],
    sources: ['tfl-stoppoint'], estimated: true,
    note: 'Estimated paved link to the TfL entrance coordinates south of the station point.'
  },
  {
    id: 'bond-station-davies', name: 'Bond Street station · Davies Street entrance link', kind: 'plaza', width: 3.6,
    points: [[-1775,-1430],[-1795,-1394]],
    sources: ['tfl-stoppoint'], estimated: true,
    note: 'Estimated access to the TfL entrance at 4900ZZLUBND4; the 2022 Elizabeth line entrance is excluded.'
  },
  {
    id: 'southwark-park-path', name: 'Southwark Park · north gardens path', kind: 'path', width: 5,
    points: [[4624,253],[4626,300],[4626,338]],
    sources: ['he-southwark-park-1000838', 'southwark-park-southwark'], estimated: true,
    note: 'Estimated gate path from Jamaica Road into the registered park north gardens.'
  },
  {
    id: 'southwark-park-loop', name: 'Southwark Park · garden loop', kind: 'path', width: 5,
    points: [[4626,338],[4656,350],[4656,382],[4626,372],[4626,338]],
    sources: ['he-southwark-park-1000838'], estimated: true,
    note: 'Estimated garden loop inside Jamaica Road gates linking to the bandstand lawn and lakeside pavilion.'
  },
  {
    id: 'southwark-park-bandstand-walk', name: 'Southwark Park · bandstand & Ada Salter walk', kind: 'path', width: 4.5,
    points: [[4626,372],[4604,398],[4626,418],[4656,382]],
    sources: ['he-southwark-park-1000838', 'southwark-park-southwark'], estimated: true,
    note: 'Estimated park walk framing the 1884 octagonal bandstand and Ada Salter flower beds.'
  },
  {
    id: 'southwark-park-pavilion-walk', name: 'Southwark Park · lakeside pavilion terrace', kind: 'forecourt', width: 4.8,
    points: [[4656,350],[4684,356],[4684,388],[4656,382]],
    sources: ['he-southwark-park-1000838', 'southwark-park-southwark'], estimated: true,
    note: 'Estimated paved terrace serving the Southwark Park Café, Lake Gallery and boating lake.'
  },
  {
    id: 'canada-water-library-plaza', name: 'Canada Water Library plaza', kind: 'plaza', width: 7,
    points: [[5147,355],[5168,362],[5179,392]],
    sources: ['cw-library-plans', 'cw-library-czwg', 'cw-library-bbc-2011', 'tfl-stoppoint'], estimated: true,
    note: 'Estimated paved plaza between the TfL station entrance, bus station and library entrance; footprint and entrance positions from records.'
  },
  {
    id: 'canada-water-north', name: 'Surrey Quays Road · station north entrance', kind: 'plaza', width: 3.6,
    points: [[5147,355],[5166,343],[5188,300]],
    sources: ['tfl-stoppoint', 'osm-odbl-2026'], estimated: true,
    note: 'Estimated pavement link to the TfL entrance 4900CNDAW2 on Surrey Quays Road; not the library-integrated entrance 4900CNDAW3.'
  },
  {
    id: 'canada-water-terrace', name: 'Canada Water · library terrace and basin edge', kind: 'terrace', width: 5.4,
    points: [[5147,355],[5180,365],[5170,410],[5170,424],[5185,432],[5240,440],[5272,452]],
    sources: ['cw-library-plans', 'osm-odbl-2026'], estimated: true,
    note: 'Estimated terrace along the library west side to a basin viewpoint; shoreline is illustrative, no 2020–2021 masterplan works shown.'
  }
];

// Public destinations added around the four approaches.
export const APPROACH_STOPS = [
  {
    id: 'ritz', name: 'The Ritz Hotel · Piccadilly', at: [-1215,-677], yaw: 2.07,
    sources: ['he-ritz-1226499'], note: 'Grade II* 1906 hotel overlooking Green Park; exterior only.'
  },
  {
    id: 'burlington-arcade', name: 'Burlington Arcade · Piccadilly', at: [-1075,-773], yaw: 2.0,
    sources: ['he-burlington-arcade-1066338'], note: 'Grade II 1818–19 covered arcade; walk through to Burlington Gardens.'
  },
  {
    id: 'royal-academy', name: 'Royal Academy of Arts · Burlington House', at: [-1068,-856], yaw: -3.007,
    sources: ['he-ra-1226676', 'ra-visit'], note: 'Grade II* gallery; representative public interior from Piccadilly forecourt.'
  },
  {
    id: 'fortnum', name: 'Fortnum & Mason · 181 Piccadilly', at: [-982,-823], yaw: 2.05,
    sources: ['fortnum-piccadilly'], note: 'Long-standing Piccadilly store; exterior only.'
  },
  {
    id: 'st-james-church', name: 'St James’s Church · Piccadilly', at: [-872,-854], yaw: 0,
    sources: ['he-st-james-piccadilly-1226621', 'sjp-history'], note: 'Grade I Wren church; representative public interior.'
  },
  {
    id: 'handel-hendrix', name: 'Handel & Hendrix House · 25 Brook Street', at: [-1517,-1323], yaw: -1.19,
    sources: ['he-handel-25-brook-1066382', 'handel-history'], note: 'Grade I house and museum; 2019 condition before the 2021 works; exterior stop.'
  },
  {
    id: 'green-park-corner', name: 'Green Park · Ritz Gate (est. path)', at: [-1290,-560], yaw: 0.588,
    sources: ['he-green-park-1000806', 'royal-parks-green-park'], note: 'Park edge loop only; estimated path.'
  },
  {
    id: 'st-james-park', name: 'St James’s Park · Blue Bridge', at: [-720,-226], yaw: 0.77,
    sources: ['he-st-jamess-park-1000483', 'royal-parks-st-jamess-park'], note: 'Registered Grade I park crossing; bridge and path line estimated.'
  },
  {
    id: 'southwark-park', name: 'Southwark Park · north gardens (est. path)', at: [4641,344], yaw: 1.19,
    sources: ['he-southwark-park-1000838', 'southwark-park-southwark'], note: 'Registered Grade II park; estimated path inside the Jamaica Road gates.'
  },
  {
    id: 'southwark-bandstand', name: 'Southwark Park · 1884 Bandstand & Ada Salter Garden', at: [4604,398], yaw: 1.85,
    sources: ['he-southwark-park-1000838', 'southwark-park-southwark'], note: 'Victorian octagonal iron-and-timber bandstand and formal flower beds; estimated placement.'
  },
  {
    id: 'southwark-pavilion', name: 'Southwark Park Pavilion · Café & Lake Gallery', at: [4684,358], yaw: -1.57,
    sources: ['he-southwark-park-1000838', 'southwark-park-southwark'], note: 'Representative park café, gallery interior and lakeside terrace.'
  },
  {
    id: 'canada-water-library', name: 'Canada Water Library', at: [5173,376], yaw: 0.351,
    sources: ['cw-library-plans', 'cw-library-czwg', 'cw-library-bbc-2011', 'cw-library-southwark'], note: 'Opened 2011 library and performance venue; representative public interior.'
  },
  {
    id: 'canada-water-plaza', name: 'Canada Water · library plaza & basin (est. plaza)', at: [5212,436], yaw: 1.426,
    sources: ['cw-library-plans', 'osm-odbl-2026'], note: 'Estimated public terrace overlooking Canada Water basin; no masterplan buildings shown.'
  }
];

// Walkable TfL entrance markers (2019 Underground / station entrances).
// The two 2022 Elizabeth line entrances at Bond Street are recorded separately
// so they can be excluded from the November 2019 depiction.
export const APPROACH_ENTRANCES = {
  bond: {
    open: [
      { id: '4900ZZLUBND1', at: [-1740,-1476] },
      { id: '4900ZZLUBND2', at: [-1723,-1462] },
      { id: '4900ZZLUBND3', at: [-1753,-1459] },
      { id: '4900ZZLUBND4', at: [-1795,-1394] },
      { id: '4900ZZLUBND5', at: [-1737,-1423] },
      { id: '4900ZZLUBND6', at: [-1776,-1455] }
    ],
    excluded: [
      { id: '4900BONDST0', at: [-1719,-1354], note: 'Elizabeth line entrance, opened 2022' },
      { id: '4900BONDST1', at: [-1425,-1428], note: 'Elizabeth line entrance, opened 2022' }
    ]
  },
  'green-park': {
    open: [
      { id: '4900ZZLUGPK1', at: [-1296,-610] },
      { id: '4900ZZLUGPK2', at: [-1324,-581] },
      { id: '4900ZZLUGPK3', at: [-1302,-622] },
      { id: '4900ZZLUGPK4', at: [-1312,-623] },
      { id: '4900ZZLUGPK5', at: [-1308,-587] }
    ],
    excluded: []
  },
  bermondsey: {
    open: [{ id: '4900ZZLUBMY1', at: [4194,346] }],
    excluded: []
  },
  'canada-water': {
    open: [
      { id: '4900CNDAW1', at: [5147,355] },
      { id: '4900CNDAW2', at: [5188,300] },
      { id: '4900CNDAW3', at: [5185,407], integrated: 'library' }
    ],
    excluded: []
  }
};

// Public interiors reachable from the approaches. Doors are converted to the
// world x/s frame that the interiors manager uses.
export const RIVER_DOORS = [
  {
    id: 'canada-water-library', label: 'Canada Water Library',
    address: '21 Surrey Quays Road · Representative interior · Estimated layout',
    at: [5179,392], radius: 2.6,
    sources: ['cw-library-plans', 'cw-library-czwg', 'cw-library-bbc-2011', 'cw-library-southwark']
  },
  {
    id: 'royal-academy', label: 'Royal Academy of Arts',
    address: 'Burlington House · Representative gallery · Estimated layout',
    at: [-1068,-859], radius: 2.6,
    sources: ['he-ra-1226676', 'ra-visit']
  },
  {
    id: 'st-james-church', label: 'St James’s Church',
    address: '197 Piccadilly · Representative nave · Estimated layout',
    at: [-872,-847], radius: 2.4,
    sources: ['he-st-james-piccadilly-1226621', 'sjp-history']
  },
  {
    id: 'southwark-park-pavilion', label: 'Southwark Park Pavilion · Café & Gallery',
    address: 'Southwark Park · Representative café & gallery · Estimated layout',
    at: [4686,358], radius: 2.6,
    sources: ['he-southwark-park-1000838', 'southwark-park-southwark']
  }
].map(door => {
  const x = -11000 - door.at[0], s = 6800 + door.at[1];
  return { ...door, x, s, river: true };
});

// Park/landscape surfaces for the geometry builder (all illustrative extents
// unless a registered boundary is cited).
export const APPROACH_SPACES = [
  {
    id: 'green-park-corner', kind: 'lawn', name: 'Green Park corner',
    ellipses: [{ centre: [-1280,-570], rx: 78, rz: 58, colour: 0x5b7d4b }],
    trees: [[-1335,-560],[-1315,-535],[-1255,-520],[-1225,-555],[-1235,-600],[-1262,-620],[-1330,-610],[-1290,-590],[-1268,-560]],
    sources: ['he-green-park-1000806', 'royal-parks-green-park'], note: 'Estimated lawn and tree extents at the park corner; only the Ritz Gate loop is walkable.'
  },
  {
    id: 'st-jamess-park', kind: 'park', name: 'St James’s Park',
    plane: { centre: [-718,-208], w: 720, d: 560, colour: 0x587b4b },
    lake: { centre: [-720,-226], rx: 88, rz: 66, colour: 0x3b6675 },
    bridge: { a: [-778,-279], b: [-662,-182], width: 5.2 },
    trees: [[-990,-400],[-930,-470],[-860,-440],[-800,-380],[-760,-320],[-640,-260],[-600,-200],[-520,-160],[-470,-90],[-420,-40],[-540,-260],[-900,-300],[-830,-200],[-700,-100],[-610,-330]],
    sources: ['he-st-jamess-park-1000483', 'royal-parks-st-jamess-park'], note: 'Registered park boundary and lake from the 1998/2023 record; lawns, trees, water edge and bridge geometry are illustrative estimates.'
  },
  {
    id: 'southwark-park', kind: 'park', name: 'Southwark Park',
    plane: { centre: [4648,358], w: 256, d: 196, colour: 0x567a49 },
    lake: { centre: [4714,412], rx: 30, rz: 20, colour: 0x386676 },
    trees: [[4560,286],[4590,300],[4680,286],[4712,300],[4555,330],[4562,372],[4732,350],[4735,384],[4668,434],[4568,430]],
    railing: { from: [4500,258], to: [4740,258], gap: [4618,4632] },
    sources: ['he-southwark-park-1000838', 'southwark-park-southwark'], note: 'Registered Grade II park; north gardens, 1884 bandstand, Ada Salter flower beds, pavilion and boating lake are illustrative estimates.'
  },
  {
    id: 'canada-water-basin', kind: 'water', name: 'Canada Water basin',
    ellipses: [{ centre: [5310,535], rx: 86, rz: 72, colour: 0x356579 }],
    sources: ['cw-library-plans', 'osm-odbl-2026'], note: 'Historic dock basin; shoreline ellipse and terrace extent are illustrative. No post-2019 masterplan structures shown.'
  }
];

export function insidePolygon(e, n, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ei, ni] = poly[i], [ej, nj] = poly[j];
    if ((ni > n) !== (nj > n) && e < (ej - ei) * (n - ni) / (nj - ni) + ei) inside = !inside;
  }
  return inside;
}

// True when a point falls inside a supported building footprint. The library
// and all listed buildings are solid, so floor() uses this to keep the walker
// outside their walls.
export function approachBuildingAt(e, n) {
  for (const building of APPROACH_BUILDINGS) {
    if (building.polygon && insidePolygon(e, n, building.polygon)) return building;
  }
  return null;
}

export function approachSourceIdsUsed() {
  const used = new Set();
  for (const group of [APPROACH_BUILDINGS, APPROACH_PATHS, APPROACH_STOPS, APPROACH_SPACES, RIVER_DOORS]) {
    for (const item of group) for (const id of item.sources) used.add(id);
  }
  return [...used];
}
