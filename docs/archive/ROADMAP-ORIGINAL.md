Three textures are just samples. We're going to need a **shared material and architectural library** that can grow with every fictional world.

> Historical record. The [current handoff](../../HANDOFF.md) supersedes these goals, budgets and deadlines.

## 1. Shared asset library

| Category | Materials and assets |
|---|---|
| Architecture | Limestone, sandstone, brick, marble, plaster, timber |
| Roofs | Terracotta, slate, thatch, copper, wooden shingles |
| Terrain | Grasslands, mud, sand, gravel, rock, snow, volcanic ground |
| Water | Oceans, rivers, lakes, waterfalls, shoreline foam |
| Vegetation | Forests, individual trees, shrubs, reeds, farmland |
| Infrastructure | Bridges, walls, towers, gates, docks, roads |
| Atmosphere | Clouds, mist, lighting, shadows, atmospheric depth |
| Characters | Travellers, infantry, cavalry, formations, banners |

We'll source high-quality assets as needed and develop reusable shaders. Each series will have its own architectural identity, colour palette and construction rules.

Darujhistan, Minas Tirith and King's Landing should remain distinguishable even with their textures disabled.

## 2. Proposed implementation roadmap

Each numbered phase becomes **one independent goal**, with its own acceptance checks and working build.

### Group A — Perfect Malazan

| Goal | Deliverable |
|---|---|
| **1. Reliable navigation** | Fix camera, rotation, zoom, misplaced labels, chapter selection, clouds and spoiler protection. |
| **2. Visual transformation** | Establish the shared material library and completely redesign Darujhistan from world view to street level. |
| **3. Complete Malazan** | Apply the improvements across all ten books, develop distinct cities, improve terrain, and deepen geographical and story coverage. |

### Group B — Build the universal Fiction Atlas

| Goal | Deliverable |
|---|---|
| **4. Shared engine** | Separate the renderer, navigation, materials and reading system from Malazan-specific information. |
| **5. Intelligent book importer** | Import an EPUB and its maps, have GPT extract source-backed information, validate it and generate a usable series folder. |

### Group C — Expand the library

| Goal | Deliverable |
|---|---|
| **6. Inheritance Cycle** | Four core novels, with *Eragon* as the proposed first import trial. |
| **7. The Lord of the Rings** | Three volumes, distinct architecture, parallel journeys and chronology. |
| **8. A Song of Ice and Fire** | Five numbered novels, viewpoint chapters, armies, territories and changing political control. |

I've confirmed that your library contains the numbered EPUBs for all three series.

### Group D — Optimisation

| Goal | Deliverable |
|---|---|
| **9. Performance and polish** | Efficient asset loading, memory management, smooth navigation, rendering quality and regression testing across worlds. |

Performance will still be measured during every earlier phase.

## 3. Proposed future architecture

```text
fiction-atlas/
├── engine/
│   ├── renderer/
│   ├── camera/
│   ├── terrain/
│   ├── cities/
│   ├── spoiler-control/
│   └── search/
├── assets/
│   ├── materials/
│   ├── shaders/
│   ├── vegetation/
│   └── architecture/
├── importer/
├── series/
│   ├── malazan/
│   ├── inheritance/
│   ├── middle-earth/
│   └── asoiaf/
└── tests/
```

Each series supplies its geography, characters, routes, armies, chronology, art direction and sources. The engine handles how everything works.

I've incorporated this into the [Fiction Atlas · Malazan and future series brief](https://chatgpt.com/space/page_4bda860561bc81919ac6303a50b5cd04).

---

## Let's settle Group A first

The main decision is whether you want the first goal to produce an immediately better-looking atlas alongside the bug fixes.

### Where should Goal 1 finish?

1. **Reliability and one exceptional city**
   _Fix navigation, clouds and spoilers, then deliver a fully redesigned Darujhistan as proof of the visual direction._

2. **Reliability only**
   _Finish all functional fixes first. Keep the complete visual transformation as Goal 2._

3. **Reliability and complete world overview**
   _Fix the bugs and redesign the entire world and regional landscape first. Detailed cities follow in Goal 2._
