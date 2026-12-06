# CacheLab - CSARCH Case Study #2
**Project: Direct Mapped vs. Fully Associative + MRU Cache Memory Simulator**

**Section** S05
**Members:** 
* Custodio, Justin Miguel
* Evangelista, Aiella
* Garcia, Hadjj
* Ocampo, Jericho
* Doctora, Justin

* ## Project Overview
This project explores how CPU cache memory speeds up data retrieval by placing a small, fast layer of SRAM between the processor and slower main memory. Using **CacheLab**, users can simulate and compare two different cache designs, **Direct Mapped** and **Fully Associative with Most Recently Used (MRU) replacement**, side by side on the exact same sequence of memory requests, making it easy to see how hits, misses, evictions, and read policies affect overall access times.

* ## The Tech Stack
- HTML5 & CSS3
- Vanilla JavaScript
- Node.js
- Vercel

## Website Deployment Link
https://csarch2casestudy2.vercel.app/

## Youtube System Demo Link
https://youtu.be/Ipi298DUUJY

## Interactive Element: Side by Side Cache Simulator

To make the concepts easier to visualize, we built **CacheLab** as an interactive step-by-step workspace. Instead of only looking at static tables, users configure their own cache geometry, pick a workload, and watch both caches process every memory block request simultaneously.

Here is a breakdown of what users can interact with inside the simulator:

- **Simulation Configuration:** Users set the number of cache blocks (powers of two, minimum 4), words per block (powers of two, minimum 2), cache and memory access times in nanoseconds, and either a Non-Load-Through or Load-Through read policy against a fixed 1,024-block main memory.
- **Memory Access Sequences:** Users can run the three required preset patterns: Sequential, Mid-Repeat, and Random (64 blocks), or type in their own custom list of block numbers.
- **Step-by-Step & Final Snapshot Controls:** Users can play, pause, adjust animation speed, step forward or backward one request at a time, reset the run, or jump straight to the Final Snapshot of both caches.
- **Color-Coded Cache Tables & Trace Logs:** Every cache line displays its valid bit, tag, and stored block, lighting up in green for hits, red for misses, and orange for replacements, paired with a live trace log explaining why each hit or eviction happened.
- **Results & Comparison Charts:** The simulator automatically tracks and compares all seven required statistics—total accesses, hit count, miss count, hit rate, miss rate, average access time, and total access time—using donut indicators and bar charts.


## Concepts to be discussed

Each core cache memory concept from Module 8 is demonstrated directly in the simulator:

- **Cache Organization & Locality:** Because main memory (1,024 blocks) is much larger than cache memory, the cache divides storage into lines that hold a valid bit (`0` when empty, `1` when loaded), a tag, and a block of $2^w$ words. When a miss occurs, the entire block is fetched into the cache to take advantage of spatial and temporal locality.
- **Direct Mapped Cache:** Each main memory block can only go into one specific cache line, calculated using modulo arithmetic (`block mod N`, where `N` is the number of cache lines), with the tag identifying which block is currently sitting there (`floor(block / N)`). While simple and fast, it easily suffers from conflict misses when multiple active blocks map to the same line.
- **Fully Associative + MRU Cache:** A memory block can be placed into any empty cache line, using the full block number as its tag. When the cache is full and a miss occurs, the Most Recently Used (MRU) replacement algorithm evicts whichever line was accessed last.
- **Read Policies & Access Time ($T_{\text{avg}} = hC + (1 - h)M$):** On a cache hit, both policies take the cache access time ($C$). On a miss,*Non-Load-Through waits for the entire block to load into the cache before sending the requested word to the CPU ($M = C + \text{Block Size} \times T + C$), whereas **Load-Through** forwards the needed word directly to the CPU as soon as it arrives from memory ($M = C + T$).

## Mobile Responsive Layout

On mobile devices, the simulation configuration and playback controls sit at the top of the screen, while the memory access sequence, cache visualizations, and performance results stack cleanly below them. Users can adjust cache parameters, pick a sequence, and tap through each simulation step smoothly without having to zoom or scroll horizontally across the page.

When viewed on narrower screens below 860px, the side by side panels for Configuration A (Direct Mapped) and Configuration B (Fully Associative + MRU) automatically stack into a single vertical column, along with their statistics cards and comparison charts. As the simulation progresses, the active request chip, cache line rows, and trace log automatically scroll into view and highlight in real time, while wide tables remain horizontally scrollable inside their own containers so all data stays easy to read on any screen size.

### Comparative Performance Analysis (Default Config: 16 Cache Blocks, 16 Words/Block, 1 ns Cache, 10 ns Memory)

![Sequential Non-Load-Through](tests/screenshots/sequential-nlt.png)
![Mid-Repeat Non-Load-Through](tests/screenshots/mid-repeat-nlt.png)
![Random Non-Load-Through](tests/screenshots/random-nlt.png)
![Sequential Load-Through](tests/screenshots/sequential-lt.png)
![Invalid Input Handling](tests/screenshots/invalid-input.png)

| Test Sequence | Direct Mapped Hit Rate | Fully Associative + MRU Hit Rate | Avg Access Time (Non-Load-Through) | Avg Access Time (Load-Through) |
| :--- | :--- | :--- | :--- | :--- |
| **Sequential** (`0..31` twice, 64 accesses) | **0.00%** (0 / 64) | **43.75%** (28 / 64) | DM: `162.00 ns` vs. FA+MRU: `91.56 ns` | DM: `11.00 ns` vs. FA+MRU: `6.63 ns` |
| **Mid-Repeat** (160 accesses) | **20.00%** (32 / 160) | **42.50%** (68 / 160) | DM: `129.80 ns` vs. FA+MRU: `93.55 ns` | DM: `9.00 ns` vs. FA+MRU: `6.75 ns` |
| **Random** (64 accesses) | ~**0.00% – 3.13%** | ~**0.00% – 3.13%** | ~`162.00 ns` | ~`11.00 ns` |

- **Sequential Sequence:** Direct Mapped gets **0% hits** because blocks `16..31` overwrite blocks `0..15` via modulo conflicts right before the second pass starts. Fully Associative + MRU achieves **43.75% hits** because it repeatedly evicts only the last line (`line 15`), keeping blocks `0..14` available for the second pass.
- **Mid-Repeat Sequence:** Fully Associative + MRU more than doubles Direct Mapped's hit rate (**42.50% vs. 20.00%**) by avoiding modulo conflicts during the repeated `2N` sweeps and reversed segments.
- **Random Sequence:** Because 64 blocks are picked randomly out of 1,024 possible blocks, very few blocks repeat, resulting in mostly cold misses for both configurations.
- **Load-Through vs. Non-Load-Through:** Both policies produce the exact same hit and miss counts, but **Load-Through** lowers the miss penalty from `162 ns` down to `11 ns` (at 16 words per block), drastically cutting average CPU wait times across every workload.

--------------------------------------------------
## Development Documentation
--------------------------------------------------

### Choosing the Technology Stack
After discussing different web technologies and deployment options, we selected the following:
- **HTML5 & CSS3** for building a clean, responsive layout with custom dark-mode styling, animated cache line highlights, and mobile-friendly scrolling containers.
- **Vanilla JavaScript (ES2022 Modules)** for implementing the core cache algorithms (`DirectMappedCache` and `FullyAssociativeCache`), sequence generators, and simulation engine with zero third-party dependencies.
- **Node.js (`node:test`)** as our local testing environment to run automated unit and integration tests against lecture benchmarks before deploying.
- **Vercel** for fast static hosting and instant live preview updates.

### Structuring the Simulation & UI
One of our main discussions centered on how the frontend should run and display both cache configurations.

**Option 1:** Compute cache states directly inside the UI button handlers as the user clicks through steps.
- **Pros**
  - Fewer files to organize initially.
  - Direct DOM updates on each click.
- **Cons**
  - Harder to support stepping backward (`Previous step`) or jumping straight to the `Final snapshot`.
  - Risk of mixing cache math with UI display logic, making unit testing difficult.

**Final Decision**
We decoupled the simulation engine (`src/simulation-engine.mjs`) from the interface (`index.html`). The engine processes the shared memory sequence in lockstep and emits immutable step-by-step snapshots and trace logs, allowing the UI to smoothly play, pause, step forward/backward, or render the final snapshot without duplicating any cache logic.

### AI Usage Declaration
Artificial intelligence (AI) tools and large language models (LLMs) were used in the development of this project in the following ways:
- Code debugging assistance and edge-case verification
- UI layout refinement and text formatting
- Documentation structuring and comparative analysis drafting
