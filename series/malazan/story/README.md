# Reading records

Use one JSON object per volume, with keys from `library.ts`. Each value contains an array of observation rows. This is an invented example of the format.

```json
{
  "prologue": [
    {"s":1,"p":8,"end":18,"site":"An inn by the quay","at":"malaz-city","when":"Spring","order":1001,"seen":["A traveller","Renn"],"units":["Harbour guard"],"aff":{"Renn":"Pilot"},"route":"Quay to the inn","text":"Renn walks up from the quay and meets a traveller. Two guards stand near the inn."},
    {"s":1,"p":25,"site":"A ridge","when":"The previous evening","order":990,"reports":["Renn"],"text":"A messenger places Renn on the ridge earlier."}
  ]
}
```

Every row requires **s** (scene numbered from 1 following printed scene breaks), **p** (first source paragraph, all body p elements in omnibus section), **site** (specific known setting or a plain unresolved description), **text** (short original observation, no quotes). Optional **end** is inclusive. Use tight spans. A single row may combine multiple co-present subjects. Group multiple rows for a scene if needed.

**at** is an optional, exact existing ID in series/malazan/geography.ts only if the scene is unquestionably set at that site, not a destination or nearby city. Omit if unknown. Never infer an anchor. **seen** is an array of people directly witnessed, **units** is an array of forces actually present (defaults to members), **reports** is for people reported only, **reportedUnits** for reported forces, **mentions** and **mentionedUnits** for named only. All optional. References in reports refer to the reported site. For a report only, never use at. **aff** maps a name on the row to a short affiliation, only when supported. Optional **route** is the short display name of a journey actually made or supported connection, with details in **text**. Use **reportedRoute** for a reported route instead. Distinguish destinations in text. **when** is concise story time if known. Optional **order** overrides normal chronology when necessary, e.g. flashbacks. Default is section index (prologue 0, chapter N = N) × 100000 plus paragraph. Use negative values for early historical scenes and explicitly explain chronology in when. For simultaneous groups, keep names consistent with disclosure so far, no predictive aliases.

Apply `"partial":true` on the first row of any section with known gaps or sample-only coverage. Any unverified section must be absent. A broad setting with no named character can have only site and text. Use real names with punctuation from the local text. Don't include code or key spoilers outside the JSON. Write a valid JSON object after every batch.

Regional lettering guides in `regional-guides.ts` can serve as broad areas. Never use their centres as pins. When the text establishes that two characters are one person, use `"link":{"Renn":"The Pilot"}` on the row containing Renn. This joins existing histories or adds an alias at disclosure. Use `rename` to change a display name and `aliases` for additional spellings. Neither earlier checkpoints nor other novels inherit the link.

Read the source with `python3 scripts/read-story.py 2 prologue 1-30`, or use chapter numbers, e.g. `python3 scripts/read-story.py 5 1 1-25 48 89-101`. Use `--summary` for paragraph styles, section breaks and paragraph previews, `--find 'river|inn'` for filtered lines, and `--limit 150` to truncate each line. There is no need to store raw text. Deadline for delegated work is 02:40 IST December 17 2026.
