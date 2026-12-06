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
