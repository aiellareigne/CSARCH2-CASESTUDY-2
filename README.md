# CSARCH2-Title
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

[WILL ADD SCREENSHOTS]

| Test Sequence | Direct Mapped Hit Rate | Fully Associative + MRU Hit Rate | Avg Access Time (Non-Load-Through) | Avg Access Time (Load-Through) |
| :--- | :--- | :--- | :--- | :--- |
| **Sequential** (`0..31` twice, 64 accesses) | **0.00%** (0 / 64) | **43.75%** (28 / 64) | DM: `162.00 ns` vs. FA+MRU: `91.56 ns` | DM: `11.00 ns` vs. FA+MRU: `6.63 ns` |
| **Mid-Repeat** (160 accesses) | **20.00%** (32 / 160) | **42.50%** (68 / 160) | DM: `129.80 ns` vs. FA+MRU: `93.55 ns` | DM: `9.00 ns` vs. FA+MRU: `6.75 ns` |
| **Random** (64 accesses) | ~**0.00% – 3.13%** | ~**0.00% – 3.13%** | ~`162.00 ns` | ~`11.00 ns` |

- **Sequential Sequence:** Direct Mapped gets **0% hits** because blocks `16..31` overwrite blocks `0..15` via modulo conflicts right before the second pass starts. Fully Associative + MRU achieves **43.75% hits** because it repeatedly evicts only the last line (`line 15`), keeping blocks `0..14` available for the second pass.
- **Mid-Repeat Sequence:** Fully Associative + MRU more than doubles Direct Mapped's hit rate (**42.50% vs. 20.00%**) by avoiding modulo conflicts during the repeated `2N` sweeps and reversed segments.
- **Random Sequence:** Because 64 blocks are picked randomly out of 1,024 possible blocks, very few blocks repeat, resulting in mostly cold misses for both configurations.
- **Load-Through vs. Non-Load-Through:** Both policies produce the exact same hit and miss counts, but **Load-Through** lowers the miss penalty from `162 ns` down to `11 ns` (at 16 words per block), drastically cutting average CPU wait times across every workload.

## Lessons Learned

- **Why Cache Mapping Matters:** Building the simulator helped us see the trade-off between **Direct Mapping** and **Full Associative Mapping**. Direct mapping is simple because every block has one fixed slot (`block mod N`), but it causes frequent conflict misses when different blocks map to the same line. Full associative mapping avoids those conflicts by letting blocks go into any available slot.
- **When MRU Actually Works Well:** At first, evicting the **Most Recently Used (MRU)** block seemed backward compared to LRU. However, testing the **Sequential** and **Mid-Repeat** sequences showed us that when a loop accesses slightly more blocks than the cache can hold, MRU keeps the earlier blocks in the cache instead of wiping everything out—giving a much higher hit rate than Direct Mapping.
- **How Load-Through Speeds Up Misses:** Even though **Load-Through** and **Non-Load-Through** result in the exact same hits and misses, forwarding the needed word straight to the CPU during a miss cuts down the miss penalty (`M`) and lowers the overall average access time (`Tavg`).
- **Connecting Theory to Code:** Translating Sensei Uy's trace tables and formulas into working JavaScript modules—and checking our engine against the lecture examples—made concepts like valid bits, tag matching, and miss penalties much easier to understand than doing them on paper alone.

### References
- NLec 24: Cache Memory** — Memory hierarchy, locality of reference, valid bits, read policies (load-through vs. non-load-through), and average memory access time (`Tavg`).
- NLec 25: Cache Memory Mapping Function** — Direct mapping (`block mod N`) and full associative mapping bit partitions.
- NLec 26: Cache Memory Replacement Algorithm** — Most Recently Used (MRU) eviction rules and worked comparison benchmarks.

--------------------------------------------------
## Development Documentation
--------------------------------------------------

### System Architecture & Modules
- **`src/cache-geometry.mjs`:** Validates power-of-two cache sizes ($\ge 4$) and block sizes ($\ge 2$), enforces the 1,024-block main memory limit, and handles word-to-block address calculations.
- **`src/direct-mapped.mjs`:** Implements the Direct Mapped cache algorithm, modulo line indexing, tag matching, block replacement, and per-step state snapshots.
- **`src/fully-associative.mjs`:** Implements the Fully Associative cache lookup, tracks the most recently accessed line index, handles MRU evictions, and generates step snapshots.
- **`src/access-sequences.mjs`:** Generates the **Sequential** ($4N$ accesses), **Mid-Repeat** ($10N$ accesses across 6 forward and reverse segments), and **Random** (64 block accesses) test workloads.
- **`src/simulation-engine.mjs`:** Runs both cache algorithms in lockstep on the shared sequence, applies the selected read policy timings, and computes all seven required statistics.
- **`index.html`:** Provides the responsive web interface, input validation, playback controls, side-by-side cache tables, charts, and trace log viewer.

### Running Tests
To run the automated unit and integration tests using Node.js:
```bash
node --test tests/*.test.mjs
