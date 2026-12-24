# Historical reader trial for the tabbed pilot

The [current two-map comparison](../.review/world-reader-protocol.md) compares the preserved single-world baseline and the illustrated redesign. The questions below belong to the earlier tabbed pilot.

Run after the reader finishes Chapter 1. Set the original and redesigned atlas to **Before Chapter 2**. Start the redesigned atlas at the world overview and the original at its own initial view for that checkpoint.

The original pilot is saved in `.comparison/pilot` in this workspace. Run `npm run preview:pilot` from the project directory and open [the original atlas](http://127.0.0.1:4175/). Use [the redesign](http://127.0.0.1:4173/) in the other browser tab.

Give one question at a time. Start the timer when the reader sees the question and stop when they give their answer. Allow normal search or page turning. Record seconds and whether both parts of each answer are correct. Keep the key with the observer until all four lookups are finished.

| Order | Tool | Question | Seconds | Correct |
|---|---|---|---|---|
| 1 | Redesign | Where is the Mouse Quarter relative to the harbour, and what connects them? | | |
| 2 | Original | Where is Gerrom relative to the coast, and which road leads there? | | |
| 3 | Original | Where did Paran see the Bridgeburners in the opening scene, and how many did he see? | | |
| 4 | Redesign | Where did Paran last see Laseen by the end of Chapter 1, and who accompanied him there? | | |

For a second reader, swap the versions for all four questions. Compare correct answers and median lookup time for each version. The redesign passes this small trial if accuracy holds and median lookup time drops.

Finally, ask the reader to find the coastal road from the redesigned overview, explain how it crosses the terrain, and return to the same world view without coaching. Record whether the reader describes the crest, dip and rise, and whether they find their way back.

## Answer key

1. The Mouse is on the inland edge of Malaz City. The river runs through it down to the harbour. Prologue, scene 1, paragraph 7.
2. Gerrom is inland, a league and a half along the Old Kan Road. Chapter 1, scene 5, paragraph 236.
3. Two Bridgeburners are seen on the wall at Mock’s Hold. Prologue, scene 1, paragraphs 9–10 and 25.
4. The Hall of the Throne in Unta. Paran came through with Topper. Chapter 1, scene 7, paragraphs 324–330.
