# TikTok Shop Discovery API

A RESTful API that surfaces the **most discoverable** TikTok Shop products by computing a normalised engagement score for each item and returning results as a scored, filtered, paginated feed.

---

## Table of Contents

- [Architecture](#architecture)
- [Scoring Algorithm](#scoring-algorithm)
- [Getting Started](#getting-started)
- [API Reference](#api-reference)
- [Testing](#testing)
- [Project Structure](#project-structure)

---

## Architecture

```
Request → Route → Controller → Service → Repository → Mock Data
                     ↕              ↕
               ZodValidator   ScoringService
```

| Layer | Responsibility |
|---|---|
| **Route** | URL mapping |
| **Controller** | HTTP parsing, serialisation, error conversion |
| **Service** | Business logic — filtering, scoring, pagination |
| **Repository** | Data access (mock or DB) |
| **ScoringService** | Catalogue-relative engagement score |
| **Utils** | Pure functions — `calculateScore`, `paginate` |

---

## Scoring Algorithm

Each product receives a **discovery score** in `[0, 100]` computed as a weighted average of five normalised engagement metrics:

| Metric | Weight |
|---|---|
| `sales` | 30 % |
| `rating` | 25 % |
| `likes` | 20 % |
| `shares` | 15 % |
| `videoViews` | 10 % |

Each metric is normalised relative to the catalogue maximum:

```
normalisedMetric = value / max(metric across all products)
score = Σ (normalisedMetric × weight) × 100
```

This ensures scores reflect *relative* performance rather than absolute numbers.

---

## Getting Started

### Prerequisites

- Node.js ≥ 18
- npm ≥ 9

### Installation

```bash
cd tiktok-shop-discovery
npm install
```

### Environment

Copy the example env file and adjust if needed:

```bash
cp .env.example .env
```

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | HTTP port |
| `NODE_ENV` | `development` | `development` / `production` / `test` |
| `PAGE_SIZE_DEFAULT` | `10` | Default items per page |
| `PAGE_SIZE_MAX` | `100` | Maximum items per page |

### Development

```bash
npm run dev
```

Server starts at `http://localhost:3000` with hot-reload via `ts-node-dev`.

### Production Build

```bash
npm run build
npm start
```

---

## API Reference

### Base URL

```
http://localhost:3000/api
```

---

### `GET /health`

Health check.

**Response 200**
```json
{ "status": "ok", "env": "development", "timestamp": "2024-06-01T12:00:00.000Z" }
```

---

### `GET /api/products`

Returns scored, filtered, and paginated products ordered by discovery score (highest first).

**Query Parameters**

| Parameter | Type | Default | Description |
|---|---|---|---|
| `page` | integer ≥ 1 | `1` | Page number |
| `pageSize` | integer 1–100 | `10` | Items per page |
| `category` | string | — | Filter by category (case-insensitive) |
| `minPrice` | number ≥ 0 | — | Minimum price (USD) |
| `maxPrice` | number ≥ 0 | — | Maximum price (USD) |
| `minRating` | number 0–5 | — | Minimum star rating |
| `search` | string | — | Keyword search in name & category |

**Response 200**
```json
{
  "success": true,
  "data": [
    {
      "id": "prod-006",
      "name": "Collagen Face Mask Pack (10pcs)",
      "category": "Beauty",
      "price": 12.99,
      "sales": 45000,
      "rating": 4.9,
      "score": 97.43,
      ...
    }
  ],
  "meta": {
    "page": 1,
    "pageSize": 10,
    "total": 15,
    "totalPages": 2,
    "hasNextPage": true,
    "hasPreviousPage": false
  }
}
```

**Response 400** — invalid query params
```json
{
  "success": false,
  "error": "Invalid query parameters",
  "details": { "pageSize": ["Number must be less than or equal to 100"] }
}
```

---

### `GET /api/products/categories`

Returns all unique category names in alphabetical order.

**Response 200**
```json
{ "success": true, "data": ["Beauty", "Electronics", "Fashion", "Kitchen", "Sports"] }
```

---

### `GET /api/products/:id`

Returns a single product enriched with its discovery score (computed relative to the full catalogue).

**Response 200**
```json
{ "success": true, "data": { "id": "prod-001", "score": 72.15, ... } }
```

**Response 404**
```json
{ "success": false, "error": "Product with id \"xyz\" not found." }
```

---

## Testing

```bash
# All tests
npm test

# Unit tests only
npm run test:unit

# Integration tests only
npm run test:integration

# With coverage report
npm run test:coverage
```

### Test Coverage

| Suite | What it tests |
|---|---|
| `calculateScore.test.ts` | Pure scoring function edge cases |
| `scoringService.test.ts` | Score enrichment and sort order |
| `productService.test.ts` | Filter, search, paginate, findById |
| `productRoutes.test.ts` | Full HTTP request/response cycle |

---

## Project Structure

```
tiktok-shop-discovery/
├── src/
│   ├── config/env.ts            # Typed env config
│   ├── controllers/             # HTTP layer
│   ├── data/mockProducts.ts     # 15 seeded products
│   ├── middlewares/             # error handler, 404, validator
│   ├── models/Product.ts        # Domain types
│   ├── repositories/            # Data access
│   ├── routes/                  # Express routers
│   ├── services/                # Business logic + scoring
│   ├── utils/                   # calculateScore, paginate
│   ├── app.ts                   # Express app factory
│   └── server.ts                # HTTP server entry point
└── tests/
    ├── unit/                    # Pure function & service tests
    └── integration/             # Supertest HTTP tests
```
