# Batch 01: artefacts from Africa and the Americas (proposal, not merged)

48 proposed items: 23 from Africa, 25 from the Americas. Mostly artefacts, from 73,000 years ago
to 1545. They fill the largest gaps in v1, which has no item from Central, East or (almost) West Africa
and only two items from the Americas before 1500.

**Status:** the items are in `data/proposed/batch-01/` (one JSON file each), not in `data/items/`,
so the site doesn't show them. They pass `scripts/validate.py`.

**How to review:**
1. Read the table. To drop an item, delete its file in `data/proposed/batch-01/`, or just strike it here.
   To swap one, tell me the replacement.
2. To see the batch *on the site*, locally, without changing anything:
   ```bash
   python3 scripts/build.py --preview data/proposed/batch-01   # downloads the 48 images once (slow: Wikimedia limits)
   cd tests/out/preview && python3 -m http.server 8000         # open http://localhost:8000
   ```
3. When you're happy: `git mv data/proposed/batch-01/*.json data/items/`, then `python3 scripts/build.py`.

**What I checked:** each image is on Wikimedia Commons with a free licence (public domain, CC0,
CC BY or CC BY-SA), its credit is stored, and I looked at every thumbnail. Places are where the
object was **found** or the site **is**, set by hand (Wikidata often gives the museum).
Descriptions are mine, 3 sentences each, neutral; please read the ones you know best.

**Points for you:**
- *Monuments as artefacts:* Great Pyramid, Meroë, Great Zimbabwe, Lalibela, Machu Picchu,
  Teotihuacan, Cahokia, etc. are typed `artefact` (physical remains). Alternative: a fourth type "Site".
- *Contested objects* carry a `note` shown in the image view: Rosetta Stone, Benin Bronzes, Nok terracotta.
- *Dates are ranges* where unsure (e.g. Nok "c. 900 BC – AD 1", Serpent Mound "c. 300 BC or c. AD 1070").
  Deep-time items use "years ago" labels (Blombos, Ishango, Apollo 11 Cave, Clovis).
- *Credits:* for photos of objects the credit is the photographer ("Photo: …"), as CC BY needs.

## The items

| Title | Region | Era · date | Type | Commons file | Licence | Thumbnail | Why it belongs |
|---|---|---|---|---|---|---|---|
| Blombos Cave | Southern Africa | Prehistory · c. 73,000 years ago | artefact | [Blombos.jpg](https://commons.wikimedia.org/wiki/File:Blombos.jpg) | CC BY-SA 3.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Blombos.jpg?width=400) | One of the oldest known signs of symbolic thinking; deep time for Africa. |
| Ishango Bone | Central Africa | Prehistory · c. 20,000 years ago | artefact | [Ishango bone (cropped).jpg](https://commons.wikimedia.org/wiki/File:Ishango_bone_%28cropped%29.jpg) | CC BY-SA 4.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Ishango_bone_%28cropped%29.jpg?width=400) | Oldest candidate for a counting tool; the only Central African item so far. |
| Painted Stones of Apollo 11 Cave | Southern Africa | Prehistory · c. 27,500–25,500 years ago | artefact | [Apollo 11 Cave painting 1.jpg](https://commons.wikimedia.org/wiki/File:Apollo_11_Cave_painting_1.jpg) | CC BY-SA 4.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Apollo_11_Cave_painting_1.jpg?width=400) | Oldest known figurative art in Africa. |
| Rock Art of Tassili n'Ajjer | North Africa & Nile | Prehistory · c. 8000 BC onwards | artefact | [The Tanzoumaitak cave painting in Tassili n'ajje](https://commons.wikimedia.org/wiki/File:The_Tanzoumaitak_cave_painting_in_Tassili_n%27ajjer.jpg) | CC BY-SA 4.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/The_Tanzoumaitak_cave_painting_in_Tassili_n%27ajjer.jpg?width=400) | Records the Green Sahara turning into desert; Saharan peoples, not just Egypt. |
| Rock Paintings of Laas Geel | East Africa & Horn | Prehistory · c. 3500–2500 BC | artefact | [Laas Geel.jpg](https://commons.wikimedia.org/wiki/File:Laas_Geel.jpg) | CC BY-SA 3.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Laas_Geel.jpg?width=400) | Early herders of the Horn of Africa; first item from that region. |
| Narmer Palette | North Africa & Nile | Prehistory · c. 3100 BC | artefact | [Narmer Palette.jpg](https://commons.wikimedia.org/wiki/File:Narmer_Palette.jpg) | Public domain | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Narmer_Palette.jpg?width=400) | The founding image of the Egyptian state; some of the earliest hieroglyphs. |
| Great Pyramid of Giza | North Africa & Nile | Ancient · c. 2560 BC | artefact | [Great Pyramid of Giza - Pyramid of Khufu.jpg](https://commons.wikimedia.org/wiki/File:Great_Pyramid_of_Giza_-_Pyramid_of_Khufu.jpg) | CC BY-SA 4.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Great_Pyramid_of_Giza_-_Pyramid_of_Khufu.jpg?width=400) | The oldest Wonder of the Ancient World; engineering of an early state. |
| Mask of Tutankhamun | North Africa & Nile | Ancient · c. 1323 BC | artefact | [CairoEgMuseumTaaMaskMostlyPhotographed.jpg](https://commons.wikimedia.org/wiki/File:CairoEgMuseumTaaMaskMostlyPhotographed.jpg) | Public domain | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/CairoEgMuseumTaaMaskMostlyPhotographed.jpg?width=400) | The best-known object of ancient Egypt; the 1922–25 discovery. |
| Rosetta Stone | North Africa & Nile | Ancient · 196 BC | artefact | [Rosetta Stone.JPG](https://commons.wikimedia.org/wiki/File:Rosetta_Stone.JPG) | CC BY-SA 4.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Rosetta_Stone.JPG?width=400) | The key to Egyptian hieroglyphs. |
| Ruins of Kerma | North Africa & Nile | Ancient · c. 2500–1500 BC | artefact | [Kerma city.JPG](https://commons.wikimedia.org/wiki/File:Kerma_city.JPG) | CC BY-SA 4.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Kerma_city.JPG?width=400) | First great kingdom of Nubia, a rival of Egypt; Sudan was missing. |
| Pyramids of Meroë | North Africa & Nile | Ancient · c. 300 BC – AD 350 | artefact | [NubianMeroePyramids30sep2005(2).jpg](https://commons.wikimedia.org/wiki/File:NubianMeroePyramids30sep2005%282%29.jpg) | Public domain | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/NubianMeroePyramids30sep2005%282%29.jpg?width=400) | The Kingdom of Kush; more pyramids than Egypt. |
| Nok Terracotta Sculpture | West Africa | Ancient · c. 900 BC – AD 1 | artefact | [Africa Nok Male Figure Kimbell.jpg](https://commons.wikimedia.org/wiki/File:Africa_Nok_Male_Figure_Kimbell.jpg) | Public domain | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Africa_Nok_Male_Figure_Kimbell.jpg?width=400) | Oldest figurative sculpture south of the Sahara; early iron. |
| Obelisk of Aksum | East Africa & Horn | Ancient · 4th century | artefact | [Aksum, stele 2 (stele di roma) 07.jpg](https://commons.wikimedia.org/wiki/File:Aksum%2C_stele_2_%28stele_di_roma%29_07.jpg) | CC BY 3.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Aksum%2C_stele_2_%28stele_di_roma%29_07.jpg?width=400) | The Aksumite Kingdom, a trading power between Rome and India. |
| Garima Gospels | East Africa & Horn | Ancient · c. 5th–7th century | artefact | [Illumination-from-Abba-Garima-gospel.jpg](https://commons.wikimedia.org/wiki/File:Illumination-from-Abba-Garima-gospel.jpg) | Public domain | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Illumination-from-Abba-Garima-gospel.jpg?width=400) | Among the oldest illustrated Christian books anywhere. |
| Igbo-Ukwu Bronzes | West Africa | Medieval · 9th–10th century | artefact | [Bronze ornamental staff head, 9th century, Igbo-](https://commons.wikimedia.org/wiki/File:Bronze_ornamental_staff_head%2C_9th_century%2C_Igbo-Ukwu.JPG) | CC BY-SA 3.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Bronze_ornamental_staff_head%2C_9th_century%2C_Igbo-Ukwu.JPG?width=400) | Oldest bronze casting in West Africa; long-distance trade. |
| Ife Head | West Africa | Medieval · 12th–15th century | artefact | [Arte yoruba, nigeria, testa da ife, 12-15mo seco](https://commons.wikimedia.org/wiki/File:Arte_yoruba%2C_nigeria%2C_testa_da_ife%2C_12-15mo_secolo.JPG) | CC BY-SA 3.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Arte_yoruba%2C_nigeria%2C_testa_da_ife%2C_12-15mo_secolo.JPG?width=400) | Yoruba court art; overturned colonial prejudice about African art. |
| Great Zimbabwe | Southern Africa | Medieval · c. 1100–1450 | artefact | [Conical Tower - Great Enclosure III (33736918448](https://commons.wikimedia.org/wiki/File:Conical_Tower_-_Great_Enclosure_III_%2833736918448%29.jpg) | CC BY-SA 2.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Conical_Tower_-_Great_Enclosure_III_%2833736918448%29.jpg?width=400) | Capital of a Shona kingdom; a country named after it. |
| Golden Rhinoceros of Mapungubwe | Southern Africa | Medieval · c. 1220–1290 | artefact | [UP rhino.JPG](https://commons.wikimedia.org/wiki/File:UP_rhino.JPG) | CC BY-SA 4.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/UP_rhino.JPG?width=400) | Symbol of the first kingdom of southern Africa. |
| Church of Saint George, Lalibela | East Africa & Horn | Medieval · c. 1200 | artefact | [Lalibela, san giorgio, esterno 24.jpg](https://commons.wikimedia.org/wiki/File:Lalibela%2C_san_giorgio%2C_esterno_24.jpg) | CC BY 3.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Lalibela%2C_san_giorgio%2C_esterno_24.jpg?width=400) | Rock-hewn 'New Jerusalem'; medieval Ethiopia. |
| Ruins of Kilwa Kisiwani | East Africa & Horn | Medieval · 12th–15th century | artefact | [Great Mosque Kilwa Interior.jpg](https://commons.wikimedia.org/wiki/File:Great_Mosque_Kilwa_Interior.jpg) | CC BY-SA 4.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Great_Mosque_Kilwa_Interior.jpg?width=400) | Swahili coast: the Indian Ocean trade network. |
| Timbuktu Manuscripts | West Africa | Medieval · c. 13th–19th century | artefact | [Timbuktu-manuscripts-astronomy-mathematics.jpg](https://commons.wikimedia.org/wiki/File:Timbuktu-manuscripts-astronomy-mathematics.jpg) | Public domain | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Timbuktu-manuscripts-astronomy-mathematics.jpg?width=400) | A long written scholarly tradition in West Africa (Mali, Songhai). |
| Benin Bronzes | West Africa | Early modern · 16th–17th century | artefact | [Benin brass plaque 03 (cropped).jpg](https://commons.wikimedia.org/wiki/File:Benin_brass_plaque_03_%28cropped%29.jpg) | CC BY-SA 3.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Benin_brass_plaque_03_%28cropped%29.jpg?width=400) | Court art of the Kingdom of Benin; the central restitution case. |
| Akan Goldweights | West Africa | Medieval · c. 1400–1900 | artefact | [Ashanti goldweights.JPG](https://commons.wikimedia.org/wiki/File:Ashanti_goldweights.JPG) | CC BY-SA 4.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Ashanti_goldweights.JPG?width=400) | A trading economy measured in gold; proverbs in brass. |
| Clovis Points | North America | Prehistory · c. 13,000 years ago | artefact | [Clovis spearpoints - Cleveland Museum of Natural](https://commons.wikimedia.org/wiki/File:Clovis_spearpoints_-_Cleveland_Museum_of_Natural_History.jpg) | CC BY-SA 2.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Clovis_spearpoints_-_Cleveland_Museum_of_Natural_History.jpg?width=400) | Early people in the Americas; deep time for North America. |
| Cueva de las Manos | South America | Prehistory · c. 7300 BC – AD 700 | artefact | [SantaCruz-CuevaManos-P2210651b.jpg](https://commons.wikimedia.org/wiki/File:SantaCruz-CuevaManos-P2210651b.jpg) | Public domain | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/SantaCruz-CuevaManos-P2210651b.jpg?width=400) | One of the oldest art traditions of South America. |
| Sacred City of Caral | South America | Ancient · c. 2600–2000 BC | artefact | [Mayor Pyramid and circular enclosure. Caral, Per](https://commons.wikimedia.org/wiki/File:Mayor_Pyramid_and_circular_enclosure._Caral%2C_Peru.jpg) | CC BY-SA 2.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Mayor_Pyramid_and_circular_enclosure._Caral%2C_Peru.jpg?width=400) | Oldest city of the Americas, as old as the Egyptian pyramids. |
| Olmec Colossal Heads | Mesoamerica & Caribbean | Ancient · c. 1200–900 BC | artefact | [San Lorenzo Monument 4 crop.jpg](https://commons.wikimedia.org/wiki/File:San_Lorenzo_Monument_4_crop.jpg) | CC BY-SA 2.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/San_Lorenzo_Monument_4_crop.jpg?width=400) | Mesoamerica's first civilisation. |
| Lanzón of Chavín de Huántar | South America | Ancient · c. 900–500 BC | artefact | [Chavin lanzon stela2 cyark.jpg](https://commons.wikimedia.org/wiki/File:Chavin_lanzon_stela2_cyark.jpg) | CC BY-SA 3.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Chavin_lanzon_stela2_cyark.jpg?width=400) | The religious centre of the early Andes. |
| Paracas Textile | South America | Ancient · c. 300–100 BC | artefact | [Paracas textile, British Museum.jpg](https://commons.wikimedia.org/wiki/File:Paracas_textile%2C_British_Museum.jpg) | CC BY-SA 4.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Paracas_textile%2C_British_Museum.jpg?width=400) | Andean weaving, among the finest textiles of the ancient world. |
| Nazca Lines | South America | Ancient · c. 500 BC – AD 500 | artefact | [Líneas de Nazca, Nazca, Perú, 2015-07-29, DD 49.](https://commons.wikimedia.org/wiki/File:L%C3%ADneas_de_Nazca%2C_Nazca%2C_Per%C3%BA%2C_2015-07-29%2C_DD_49.JPG) | CC BY-SA 4.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/L%C3%ADneas_de_Nazca%2C_Nazca%2C_Per%C3%BA%2C_2015-07-29%2C_DD_49.JPG?width=400) | Giant geoglyphs; one of the brief's named examples. |
| Moche Portrait Vessel | South America | Ancient · c. AD 100–700 | artefact | [Moche portrait ceramic Quai Branly 71.1930.19.16](https://commons.wikimedia.org/wiki/File:Moche_portrait_ceramic_Quai_Branly_71.1930.19.162_n1.jpg) | CC BY 3.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Moche_portrait_ceramic_Quai_Branly_71.1930.19.162_n1.jpg?width=400) | Faces of a society without writing. |
| Teotihuacan | Mesoamerica & Caribbean | Ancient · c. AD 100–550 | artefact | [ZA77 Teotihuacán edo de mex Herberto de la rosa.](https://commons.wikimedia.org/wiki/File:ZA77_Teotihuac%C3%A1n_edo_de_mex_Herberto_de_la_rosa.jpg) | CC BY-SA 4.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/ZA77_Teotihuac%C3%A1n_edo_de_mex_Herberto_de_la_rosa.jpg?width=400) | One of the largest cities in the world around AD 400. |
| Gateway of the Sun, Tiwanaku | South America | Medieval · c. AD 500–1000 | artefact | [PUERTA DEL SOL TIWANAKU.jpg](https://commons.wikimedia.org/wiki/File:PUERTA_DEL_SOL_TIWANAKU.jpg) | CC BY-SA 4.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/PUERTA_DEL_SOL_TIWANAKU.jpg?width=400) | A state at almost 3,850 metres; Bolivia was missing. |
| Stela H, Copán | Mesoamerica & Caribbean | Medieval · 730 | artefact | [Copan-18-Stele H-1980-gje.jpg](https://commons.wikimedia.org/wiki/File:Copan-18-Stele_H-1980-gje.jpg) | CC BY-SA 4.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Copan-18-Stele_H-1980-gje.jpg?width=400) | Classic Maya kingship and sculpture; Honduras was missing. |
| Dresden Codex | Mesoamerica & Caribbean | Medieval · c. 1200–1250 | artefact | [Dresden Codex pp.58-62 78.jpg](https://commons.wikimedia.org/wiki/File:Dresden_Codex_pp.58-62_78.jpg) | Public domain | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Dresden_Codex_pp.58-62_78.jpg?width=400) | Oldest surviving book of the Americas; Maya astronomy. |
| Cahokia | North America | Medieval · c. 1050–1350 | artefact | [Monks Mound - Summer 2024.jpg](https://commons.wikimedia.org/wiki/File:Monks_Mound_-_Summer_2024.jpg) | CC BY 4.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Monks_Mound_-_Summer_2024.jpg?width=400) | Largest city north of Mexico before Columbus. |
| Cliff Palace, Mesa Verde | North America | Medieval · c. 1190–1260 | artefact | [Cliff Palace-Colorado-Mesa Verde NP.jpg](https://commons.wikimedia.org/wiki/File:Cliff_Palace-Colorado-Mesa_Verde_NP.jpg) | CC BY-SA 4.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Cliff_Palace-Colorado-Mesa_Verde_NP.jpg?width=400) | Ancestral Puebloans; daily life and climate. |
| Chan Chan | South America | Medieval · c. 850–1470 | artefact | [Chan chan view1.jpg](https://commons.wikimedia.org/wiki/File:Chan_chan_view1.jpg) | CC BY-SA 3.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Chan_chan_view1.jpg?width=400) | Chimú kingdom: largest adobe city of the Americas. |
| Muisca Raft | South America | Medieval · c. 1300–1400 | artefact | [Balsa Muisca BOG 03 2018 8506.jpg](https://commons.wikimedia.org/wiki/File:Balsa_Muisca_BOG_03_2018_8506.jpg) | CC BY-SA 4.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Balsa_Muisca_BOG_03_2018_8506.jpg?width=400) | Origin of the El Dorado legend; Colombia was missing. |
| Machu Picchu | South America | Medieval · c. 1450 | artefact | [Machu Picchu, 2023 (012).jpg](https://commons.wikimedia.org/wiki/File:Machu_Picchu%2C_2023_%28012%29.jpg) | CC BY-SA 4.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Machu_Picchu%2C_2023_%28012%29.jpg?width=400) | The Inca Empire at its height. |
| Inca Quipu | South America | Medieval · c. 1400–1532 | artefact | [Inca Quipu.jpg](https://commons.wikimedia.org/wiki/File:Inca_Quipu.jpg) | CC BY-SA 3.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Inca_Quipu.jpg?width=400) | Record-keeping of an empire without writing. |
| Coyolxauhqui Stone | Mesoamerica & Caribbean | Medieval · c. 1473 | artefact | [Mexico-3980 - Coyolxauhqui Stone (2508259597).jp](https://commons.wikimedia.org/wiki/File:Mexico-3980_-_Coyolxauhqui_Stone_%282508259597%29.jpg) | CC BY-SA 2.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Mexico-3980_-_Coyolxauhqui_Stone_%282508259597%29.jpg?width=400) | Found in 1978, it led to the excavation of the Aztec main temple. |
| Aztec Sun Stone | Mesoamerica & Caribbean | Early modern · c. 1502–1521 | artefact | [Monolito de la Piedra del Sol.jpg](https://commons.wikimedia.org/wiki/File:Monolito_de_la_Piedra_del_Sol.jpg) | CC BY-SA 3.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Monolito_de_la_Piedra_del_Sol.jpg?width=400) | Aztec cosmology and calendar; a named example in the brief. |
| Codex Borgia | Mesoamerica & Caribbean | Medieval · before 1500 | artefact | [Codex Borgia page 71.jpg](https://commons.wikimedia.org/wiki/File:Codex_Borgia_page_71.jpg) | Public domain | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Codex_Borgia_page_71.jpg?width=400) | A pre-conquest Mexican book that survived. |
| Codex Mendoza | Mesoamerica & Caribbean | Early modern · c. 1541 | art | [CodexMendoza01.jpg](https://commons.wikimedia.org/wiki/File:CodexMendoza01.jpg) | Public domain | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/CodexMendoza01.jpg?width=400) | Aztec history and tribute in their own pictorial style. |
| Lienzo de Tlaxcala | Mesoamerica & Caribbean | Early modern · c. 1550s | art | [Lienzo de tlaxcala full SD.jpg](https://commons.wikimedia.org/wiki/File:Lienzo_de_tlaxcala_full_SD.jpg) | Public domain | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Lienzo_de_tlaxcala_full_SD.jpg?width=400) | The conquest of Mexico seen by Indigenous allies of the Spanish. |
| Great Serpent Mound | North America | Ancient · c. 300 BC or c. AD 1070 | artefact | [Serpent Mound, Peebles, Ohio 04.jpg](https://commons.wikimedia.org/wiki/File:Serpent_Mound%2C_Peebles%2C_Ohio_04.jpg) | CC BY-SA 4.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Serpent_Mound%2C_Peebles%2C_Ohio_04.jpg?width=400) | The largest serpent effigy in the world; Eastern Woodlands cultures. |
| Cerro Rico of Potosí | South America | Early modern · 1545 | artefact | [Vista de la Villa Imperial de Potosí.jpg](https://commons.wikimedia.org/wiki/File:Vista_de_la_Villa_Imperial_de_Potos%C3%AD.jpg) | CC BY-SA 4.0 | [thumb](https://commons.wikimedia.org/wiki/Special:FilePath/Vista_de_la_Villa_Imperial_de_Potos%C3%AD.jpg?width=400) | Silver that financed the Spanish Empire; forced labour (mita). |

## Balance before (v1, 100 items)

| Region | Prehistory | Ancient | Medieval | Early modern | Modern | Since 1945 | Total | Art | Photo | Artefact |
|---|---|---|---|---|---|---|---|---|---|---|
| North Africa & Nile | · | · | · | · | · | 1 | 1 | · | 1 | · |
| West Africa | · | · | · | · | 1 | · | 1 | 1 | · | · |
| East Africa & Horn | · | · | · | · | · | · | · | · | · | · |
| Central Africa | · | · | · | · | · | · | · | · | · | · |
| Southern Africa | · | · | · | · | 1 | · | 1 | 1 | · | · |
| West Asia & Mesopotamia | · | 2 | · | · | · | · | 2 | 2 | · | · |
| Central Asia & Steppe | · | · | · | · | · | 1 | 1 | · | 1 | · |
| South Asia | · | · | · | · | · | · | · | · | · | · |
| East Asia | · | · | · | · | · | 3 | 3 | · | 3 | · |
| Southeast Asia | · | · | · | · | · | · | · | · | · | · |
| Europe | · | 5 | 5 | 11 | 19 | 6 | 46 | 31 | 15 | · |
| North America | · | · | 1 | 4 | 8 | 10 | 23 | 6 | 17 | · |
| Mesoamerica & Caribbean | · | · | 1 | · | 1 | · | 2 | 2 | · | · |
| South America | · | · | · | · | 1 | 2 | 3 | · | 3 | · |
| Oceania & Pacific | · | · | · | · | · | · | · | · | · | · |
| Australia | · | · | · | · | · | · | · | · | · | · |
| Global & Space | · | · | · | · | 1 | 16 | 17 | · | 17 | · |
| **All** | · | 7 | 7 | 15 | 32 | 39 | 100 | 43 | 57 | · |

100 items; Europe 46%


## Balance after this batch (148 items)

| Region | Prehistory | Ancient | Medieval | Early modern | Modern | Since 1945 | Total | Art | Photo | Artefact |
|---|---|---|---|---|---|---|---|---|---|---|
| North Africa & Nile | 2 | 5 | · | · | · | 1 | 8 | · | 1 | 7 |
| West Africa | · | 1 | 4 | 1 | 1 | · | 7 | 1 | · | 6 |
| East Africa & Horn | 1 | 2 | 2 | · | · | · | 5 | · | · | 5 |
| Central Africa | 1 | · | · | · | · | · | 1 | · | · | 1 |
| Southern Africa | 2 | · | 2 | · | 1 | · | 5 | 1 | · | 4 |
| West Asia & Mesopotamia | · | 2 | · | · | · | · | 2 | 2 | · | · |
| Central Asia & Steppe | · | · | · | · | · | 1 | 1 | · | 1 | · |
| South Asia | · | · | · | · | · | · | · | · | · | · |
| East Asia | · | · | · | · | · | 3 | 3 | · | 3 | · |
| Southeast Asia | · | · | · | · | · | · | · | · | · | · |
| Europe | · | 5 | 5 | 11 | 19 | 6 | 46 | 31 | 15 | · |
| North America | 1 | 1 | 3 | 4 | 8 | 10 | 27 | 6 | 17 | 4 |
| Mesoamerica & Caribbean | · | 2 | 5 | 3 | 1 | · | 11 | 4 | · | 7 |
| South America | 1 | 5 | 5 | 1 | 1 | 2 | 15 | · | 3 | 12 |
| Oceania & Pacific | · | · | · | · | · | · | · | · | · | · |
| Australia | · | · | · | · | · | · | · | · | · | · |
| Global & Space | · | · | · | · | 1 | 16 | 17 | · | 17 | · |
| **All** | 8 | 23 | 26 | 20 | 32 | 39 | 148 | 45 | 57 | 46 |

148 items; Europe 31%


Next batches I'd suggest (§4.5): Asia (South, Southeast, Central and the steppe), then Oceania & Australia,
then art beyond Europe, then photographs beyond Europe and the US.
