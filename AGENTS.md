# Fiction Atlas

Read [INITIAL-PROMPT.md](INITIAL-PROMPT.md) at the start of every redesign session. Keep it as the original brief. Follow the user's latest instructions and [current roadmap](ROADMAP.md) for what to do next. Check [HANDOFF.md](HANDOFF.md), the current branch and working tree before changing anything. Files under `docs/archive/` record previous plans. Their budgets, approvals and deadlines are historical.

The reader runs locally. Use the committed series data. Leave books and the Books library untouched. Keep raw research, original artwork, review captures and comparison builds out of application branches and the reader bundle. Only the separate private `research-and-review` branch holds the curated archive. Never check it out over ignored originals or merge it into the application. Keep historical captures intact and use a new name for every [review](docs/visual-review.md).

Read the [directory and dependency guide](docs/architecture.md) before moving files. Save work in small conventional commits. Separate formatting from changes in behaviour. Run `npm run check`, build, release checks and relevant unit and browser tests as described in [README](README.md). Verify visual work with matched captures and real navigation. Update [TODO](TODO.md) and the [inventory](docs/landmarks.md) when status changes.

## Choosing models and delegating work

Choose the tool and model for each task before starting or reusing a subagent. Running the main session on Ultra does not make Ultra the default for subagents.

| Work | Preferred approach |
| --- | --- |
| Bulk extraction and validation | Local scripts |
| Repetitive research | Lightweight models |
| Routine implementation | GPT-6.2 Sol with Medium reasoning |
| Complex rendering and architecture | Main model |
| Escalation | Upgrade a subagent when the work warrants it |

Check the available models and reasoning levels before delegating. Select them explicitly when possible. If the preferred model is unavailable, use the closest suitable option or handle the work directly. Check a returning agent's model before assigning it a different task.

Upgrade promptly when a difficult visual judgment, unresolved defect or high-impact design decision would benefit from stronger reasoning. A failed attempt is not required. Keep the assignment focused and pass only the context needed for it.
