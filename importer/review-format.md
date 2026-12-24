# Opening review file

Write `series/<id>/review.json` and `series/<id>/SOURCES.md`. Use the following JSON structure. All identifiers use lowercase ASCII words and digits separated by hyphens. Coordinates are a 1000 × 600 local sheet with north up, x east and y south. Use a manageable region of the actual book map containing the chosen opening rather than extrapolating a whole world. Record the crop and uncertainty. A coast polygon encloses dry land, a lake encloses water. Where there is no coast, omit coasts. Keep names, sheet features and notes neutral and available on the opening plate. Use only material from the chosen edition or previously safe front matter. No later names or spoilers. Do not create exact journeys from two mentions.

```json
{
  "id":"series-id","title":"Series title","space":"map-id","era":"Source era or Undated","calendar":"local name or Unknown",
  "palette":{"land":"#a6ad7b","sea":"#2a596c","mountain":"#8a775c","roof":"#694337"},
  "plates":[{"id":"main","title":"Title on map","file":"full/epub/path/to/image.jpg"}],
  "places":[{"id":"town","name":"Town","kind":"city","at":[100,240],"note":"West of the fork.","plate":"main","approximate":true}],
  "water":[{"id":"example","kind":"river","points":[[60,40],[60,60]],"width":1.5,"plate":"main"}],
  "ridges":[{"id":"ridge","points":[[300,20],[315,56]],"width":15,"height":5,"plate":"main"}],
  "volumes":[{"id":"volume-id","title":"Volume title","epub":"Fiction/Series/01 - Title - Author.epub","sections":[{"id":"prologue","name":"Prologue","file":"OPS/001.xhtml"}]}],
  "events":[{"id":"first-walk","kind":"route","name":"Down to the town","volume":"volume-id","section":"prologue","scene":1,"paragraph":5,"end":8,"text":"Short paraphrase of what was read.","time":"That evening","certainty":"approximate","stops":["a","town"]}]
}
```

Use every key shown except `end` and `stops` which are optional. A place kind is city, region, lake, island, sea, channel or continent. Water kind is coast, river, lake or canal. For coast or lake polygons omit width. No repeated final vertex. Ridge height in 1–12, width in drawing units. Put real archive-relative file paths in file. Each section starts at the indicated spine file. For multiple sections in one file add `first` (one-based first paragraph). Each event has a unique id. Use the chapter file's one-based HTML p element numbers (count even empty p). For a later file in the same section, add `file` on the event. For a sighting use kind character, place or army and `at` equal to the safe place id. For a route use kind route, certainty approximate and stops as place ids in order. Individual certainty values are stated, approximate or reported. A sighting can mention a location without a visit by adding `mention`: true. If the section has no date, keep relative time as text. No quotations, private paths, source books, copied plate art or raw articles in the repository.

For Goal 4 choose about 2–5 sections needed for the first supported journey, 6–14 meaningful physical places, a small handful of water and relief features, and 3–8 well-referenced events demonstrating a place, a route between supported places, and a reveal. Visually check the local plate. For web leads use a relevant fan or publisher source and cite it in SOURCES.md, separate from the local primary source. Explain unreconciled details. Keep the review human-readable.

For a route with multiple legs, optional `via` contains one list of bend coordinates per leg. Leave a leg empty if the source gives no intermediate guidance. A bend changes the approximate drawing only. It never adds a stop, sighting or label. For excerpts, keep references to the last reviewed section within its opening file until the next section boundary has been established.
