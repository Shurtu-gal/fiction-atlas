# Fiction Atlas

Read [INITIAL-PROMPT.md](INITIAL-PROMPT.md) at the start of every redesign session. Keep it as the original brief. Follow the user's latest instructions and [current phase order](docs/redesign.md) for what to do next. Check [HANDOFF.md](HANDOFF.md), the current branch and working tree before changing anything. Files under `docs/archive/` record previous plans. Their budgets, approvals and deadlines are historical.

The reader runs locally. Keep the private books, research archive, reference images and review captures out of Git and the reader bundle. Save work in small conventional commits.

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
