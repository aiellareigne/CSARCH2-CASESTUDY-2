# CSARCH2 CacheLab Contributor Guide
[![Node.js](https://img.shields.io/badge/Node.js-6DA55F?logo=node.js&logoColor=white)](#) [![JavaScript](https://img.shields.io/badge/JavaScript%20ES2022-F7DF1E?logo=javascript&logoColor=black)](#) [![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)](#) [![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)](#) [![Vercel](https://img.shields.io/badge/Vercel-000000?logo=vercel&logoColor=white)](#)


## Table of Contents

- [Setup Guide](#setup-guide)
  - [1. Template Overview](#1-template-overview)
  - [2. Getting Started](#2-getting-started)
  - [3. Project Structure](#3-project-structure)
  - [4. Adding Your Cache Algorithm](#4-adding-your-cache-algorithm)
  - [5. Connecting to the Simulation Engine & UI](#5-connecting-to-the-simulation-engine--ui)
- [ES Modules and Testing Guide](#es-modules-and-testing-guide)
  - [6. What are ES Modules and `node:test`?](#6-what-are-es-modules-and-nodetest)
  - [7. Writing a Unit Test File](#7-writing-a-unit-test-file)
  - [8. Running Your Simulation & Tests](#8-running-your-simulation--tests)

---

# Setup Guide

## 1. Template Overview

This document is a guide on how to set up the **CacheLab** repository, implement cache mapping and replacement modules, and write unit tests using JavaScript ES Modules and Node.js.

---

## 2. Getting Started
1. Fork or clone the repository. In the top-right corner of the GitHub page, click the **Fork** button if working on a personal copy, or clone the team repository directly.
2. Clone the repository to your machine:
```
```bash
git clone [https://github.com/your-username/CSARCH2-CASESTUDY2.git](https://github.com/your-username/CSARCH2-CASESTUDY2.git)
cd CSARCH2-CASESTUDY2
```
3. Verify your Node.js installation (Node.js v18+ is required; no external npm install packages are needed):
```
node -v
```
5. Run the test suite to verify the baseline setup:
```
node --test tests/*.test.mjs
```

---

## 3. Project Structure
```
├── index.html
├── README.md
├── CONTRIBUTING.md
├── src/
│   ├── access-sequences.mjs
│   ├── cache-geometry.mjs
│   ├── direct-mapped.mjs
│   ├── fully-associative.mjs
│   └── simulation-engine.mjs
└── tests/
    ├── access-sequences.test.mjs
    ├── direct-mapped.test.mjs
    ├── fully-associative.test.mjs
    └── simulation-engine.test.mjs
```

| Path | Description |
|---|---|
| `src/` | Place all core cache algorithms, geometry validators, sequence generators, and simulation engine modules here. |
| `tests/` | Automated unit and integration test files (`.test.mjs`) executed by Node's built-in test runner. |
| `index.html` | Self-contained frontend interface, responsive CSS layout, simulation controls, charts, and trace log viewer. |
| `README.md` | Project overview, system specifications, comparative analysis, and deployment link. |

---

## 4. Adding Your Cache Algorithm

1. Create a `.mjs` file inside `src/` named after your cache configuration (e.g. `direct-mapped.mjs` or `fully-associative.mjs`).
2. Import the geometry and address validators from `./cache-geometry.mjs`.
3. Implement `accessBlock(block, offset)` and `snapshot()` using the module structure below.

---

### Module Contract

Include this class structure in your `src/*.mjs` module so the simulation engine can run it in lockstep with other cache configurations:

```js
import { decodeWordAddress, validateBlockAccess, validateGeometry } from "./cache-geometry.mjs";

export class CustomCache {
  constructor({ cacheBlocks, blockSize }) {
    validateGeometry(cacheBlocks, blockSize);
    // Initialize cache lines and step counter
  }

  accessWord(address) {
    const { block, offset } = decodeWordAddress(address, this.blockSize);
    return this.accessBlock(block, offset);
  }

  accessBlock(block, offset = 0) {
    validateBlockAccess(block, offset, this.blockSize);
    // Perform tag lookup, handle hits/misses/evictions, and return trace record + snapshot()
  }

  snapshot() {
    // Return an array of length cacheBlocks containing { block, tag } or null
  }
}

The geometry helpers enforce all project constraints automatically: cache capacity must be a power of two of at least 4, block size must be a power of two of at least 2, and main memory is fixed at 1,024 blocks (`0` to `1023`).

---

## 5. Connecting to the Simulation Engine & UI

`src/simulation-engine.mjs` coordinates both cache models against a shared memory access sequence, applies read-policy timings (`non-load-through` or `load-through`), and calculates all seven required statistics.

Create a runner script or import `SimulationEngine` directly:
```js
import { SimulationEngine } from "./src/simulation-engine.mjs";
import { generateSequentialSequence } from "./src/access-sequences.mjs";

const engine = new SimulationEngine({
  cacheBlocks: 16,
  blockSize: 16,
  readPolicy: "non-load-through",
  cacheAccessTime: 1,
  memoryAccessTime: 10,
  sequence: generateSequentialSequence(16),
});

const finalState = engine.run();
console.log(finalState.directMapped.statistics);
console.log(finalState.fullyAssociative.statistics);
```

### 5.1 Syncing with `index.html`

`index.html` runs directly in the browser without a build step or bundler. Whenever you update logic in `src/*.mjs`, copy the updated functions or classes into the `<script type="module">` block inside `index.html` so the live Vercel deployment stays in sync.

1. Update the module logic inside `index.html`:
```html
<script type="module">
  // Paste updated cache-geometry, algorithm, sequence, and simulation-engine code here
</script>
```

2. Test the UI locally in your browser before opening a Pull Request to `main`.

> **Note on engine state:** All trace records and snapshots returned by `SimulationEngine` are frozen with `Object.freeze()`. The frontend reads these snapshots directly to render `Previous step`, `Next step`, and `Final snapshot` views without mutating engine history.
>
> | Method | Behavior |
> |---|---|
> | `engine.step()` | Processes one memory block request and returns step snapshots for both caches |
> | `engine.run()` | Processes all remaining requests and returns the final simulation state |
> | `engine.reset()` | Clears both caches, traces, and statistics while preserving parameters and sequence |

---

# ES Modules and Testing Guide

## 6. What are ES Modules and `node:test`?

### ES Modules (`.mjs`)
- ES Modules (`import` / `export`) are the standard JavaScript module format supported natively by modern browsers and Node.js.
- Using `.mjs` files lets our simulation core run with zero external dependencies or bundlers.
- For more information: https://nodejs.org/api/esm.html

### `node:test`
- `node:test` is Node.js's built-in test runner for writing automated unit and integration tests without installing third-party libraries.
- Paired with `node:assert/strict`, it verifies hit/miss counts, eviction ordering, and invalid input handling.
- For more information: https://nodejs.org/api/test.html

---

## 7. Writing a Unit Test File

Place your `.test.mjs` files inside `tests/`. Node's test runner discovers them automatically.

```
└── tests/
    └── feature-name.test.mjs  <--- your unit test file
```

Example test structure:
```js
import test from "node:test";
import assert from "node:assert/strict";
import { DirectMappedCache } from "../src/direct-mapped.mjs";

test("cold miss loads block into expected cache line", () => {
  const cache = new DirectMappedCache({ cacheBlocks: 4, blockSize: 2 });
  const result = cache.accessBlock(0);
  assert.equal(result.hit, false);
  assert.deepEqual(result.snapshot, [{ block: 0, tag: 0 }, null, null, null]);
});
```

---

## 8. Running Your Simulation & Tests

Node.js executes `.test.mjs` files directly without any configuration files.

1. Run the automated test suite:
```bash
node --test tests/*.test.mjs
```

2. Start a local static server to preview `index.html`:
```bash
python3 -m http.server 8080
```

3. Visit the simulator at `http://localhost:8080` to verify your changes before pushing to GitHub.
