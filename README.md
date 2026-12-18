# AppleSpace

Web Technologies 2 (Back End) · Assignment 2 · Web Application Architecture with Express

AppleSpace is an electronics catalog built with Express 5 and JavaScript ES modules. The dashboard manages products and categories, tracks inventory and highlights products with five or fewer units left. Prices are in Kazakhstani tenge (₸).

## Run locally

Use Node.js 20.11 or newer and npm. Run these commands from the project root.

```sh
npm ci
npm start
```

- [Catalog](http://localhost:3000/) — search, filter, sort and edit records.
- [API Explorer](http://localhost:3000/explorer) — send HTTP requests and inspect responses. Changes made here affect the same data as the catalog.

Use `npm run dev` to restart the server automatically when source files change. The default port is 3000. Set `PORT` to change it or `HOST=127.0.0.1` to restrict access to the local machine.

## Architecture

| Component | Responsibility |
| --- | --- |
| `server.js` | Starts the HTTP listener using the configured host and port. |
| `app.js` | Sets up Express, JSON parsing, static files, API routes and error handling. |
| `router.js` and `*.routes.js` | Mount resource routers and connect HTTP methods to middleware and controllers. |
| `*.controller.js` | Reads request parameters and sends HTTP responses. |
| `*.service.js` | Applies business rules, including category lookup and deletion restrictions. |
| `*.repository.js` | Retrieves, filters and saves records. |
| `modules/middleware/` | Logs requests, validates input and handles errors. |
| `public/` | Provides the dashboard and API Explorer. |

Express replaced three pieces of the original HTTP server. `express.json()` parses request bodies, `express.static()` serves the front end, and `Router` matches methods and paths while exposing route parameters through `req.params`.

The server reads and writes `resources/database/products.json` and `resources/database/categories.json` asynchronously. Writes are queued within one process and use a temporary file followed by a rename. Run one server per data directory. Request logs are stored in `logs/requests.log`.

## REST API

Use either `/api/products` or `/api/categories` as the collection path. Send JSON bodies with `Content-Type: application/json`.

| Method | Path | Success |
| --- | --- | --- |
| GET | Collection | 200 with `data` and `pagination` |
| GET | Collection + `/:id` | 200 with one record |
| POST | Collection | 201 with the created record |
| PUT | Collection + `/:id` | 200 with the replacement record |
| PATCH | Collection + `/:id` | 200 with the updated record |
| DELETE | Collection + `/:id` | 204 with an empty body |

### Products

POST and PUT require a name, brand, non-negative price, non-negative integer stock and an existing category. Supply the category as a numeric ID or a unique category name. The server stores its numeric ID.

```json
{
  "name": "Magic Trackpad",
  "brand": "Apple",
  "price": 74990,
  "stock": 8,
  "category": "Accessories"
}
```

On POST and PUT, omitted `isActive` and `keywords` default to `true` and `[]`. PUT replaces all editable fields, including resetting omitted optional fields to those defaults. To change only the stock, send `{"stock": 4}` with PATCH. Other fields retain their values.

### Categories

POST and PUT require all four editable fields.

```json
{
  "name": "Displays",
  "description": "External monitors",
  "keywords": ["screen", "monitor"],
  "isActive": true
}
```

Move products to another category before deleting their category. For both resources, PATCH requires at least one editable field. The server manages `id`, `createdAt` and `lastEditAt`.

### Search and pagination

Try [a filtered product query](http://localhost:3000/api/products?category=Accessories&search=magic&sort=price&order=desc&page=1&limit=5). Search uses case-insensitive partial matches. The API filters and sorts before selecting the requested page.

- Both resources support `search`, `name`, `isActive`, `sort`, `order`, `page` and `limit`.
- Products also support `category`, `brand`, `inStock`, `minPrice`, `maxPrice`, `minStock` and `maxStock`.
- Sort either resource by `id`, `name`, `createdAt` or `lastEditAt`. Products also support `brand`, `price` and `stock`. Categories also support `description`.
- Defaults are `sort=id`, `order=asc`, `page=1` and `limit=20`. Use `order=desc` to reverse the order.

A search with no matches returns HTTP 200 and an empty array.

```json
{
  "data": [],
  "pagination": { "page": 1, "limit": 20, "totalItems": 0, "totalPages": 0 }
}
```

### Additional operations

Both resources support PATCH on `/:id/activate` and `/:id/deactivate`. Products also support the following operations under `/api/products`.

| Method | Path | Action |
| --- | --- | --- |
| POST | `/bulk` | Create an array of products |
| GET | `/active` or `/inactive` | List products by status |
| POST | `/:id/keywords` | Add a keyword using `{"keyword":"wireless"}` |
| DELETE | `/:id/keywords/remove` | Remove a keyword using the same body |
| DELETE | `/:id/keywords` | Clear all keywords |

## Error handling

Errors include `error`, `message` and `requestId`. Validation errors can include field-level `details`. Match the request ID to the server log when investigating a failed request.

| Status | Meaning |
| --- | --- |
| 400 | Invalid JSON, fields or query values |
| 404 | Unknown record or route |
| 405 | Unsupported method on a known endpoint |
| 409 | Category still contains products |
| 500 | Unexpected failure, including malformed stored JSON |

## Manual checks

1. In the catalog, select **Low stock** and check that all results have at most five units. Reset the filters.
2. In API Explorer, create a product with the example body and note the returned ID.
3. PATCH the product with `{"isActive":false,"keywords":["demo"]}`. PUT the original example body to the same ID. Check that the ID and creation time stay unchanged and the optional fields return to their defaults.
4. Restart the server, retrieve the same ID and delete the sample product. A subsequent GET should return 404.
