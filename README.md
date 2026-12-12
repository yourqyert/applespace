# AppleSpace

Web Technologies 2 — Assignment 1. Electronics Shop Catalog.

A framework-free Node.js HTTP server with a JSON-backed product catalog and category management. No npm dependencies.

## Run

Use a current Node.js LTS release. From the project root:

```sh
npm start
```

Open http://localhost:3000. `npm run dev` enables watch mode. Set `PORT` to override the port or `HOST=127.0.0.1` to bind only to loopback.

Open **API Explorer** from the catalog or visit `/explorer`. Choose a product or category operation, fill in its parameters and click **Send request**. The response panel shows the HTTP status, elapsed time, body and headers. **Edit as custom** lets you change the method, path, query or raw JSON to test error responses. Requests use the same database as the catalog.

Run `npm test` for HTTP integration checks against a temporary database.

## Architecture

`server.js` starts the HTTP server and attaches the logger and router. `router.js` serves static files and dispatches API requests. Each resource has routes, a controller, a service, a repository and a validator. Shared HTTP and storage helpers live in `modules/utils`. Data is stored in `resources/database`. `logs/requests.log` is generated automatically.

## Required API

- `GET /api/products` — list products.
- `GET /api/products?category=0` or `?category=Laptops` — category filter.
- `GET /api/products/0` — product details.
- `POST /api/products` — create a product. Example body:

```json
{"name":"iPhone 16","brand":"Apple","price":449990,"stock":5,"category":1}
```

`isActive` defaults to true and `keywords` defaults to an empty array. IDs and timestamps are generated on the server. Product writes accept either a numeric category ID or a unique existing category name (case-insensitive). Stored records and responses use the numeric ID. The project ideas sheet suggests a string for this field.

## Additional API

| Operation | Products | Categories |
| --- | --- | --- |
| List | `GET /api/products` | `GET /api/categories` |
| Search | `GET /api/products?search=mac` | `GET /api/categories?search=laptop` |
| Read one | `GET /api/products/:id` | `GET /api/categories/:id` |
| Create | `POST /api/products` | `POST /api/categories` |
| Update | `PUT /api/products/:id` | `PUT /api/categories/:id` |
| Update selected fields | `PATCH /api/products/:id` | `PATCH /api/categories/:id` |
| Delete | `DELETE /api/products/:id` | `DELETE /api/categories/:id` |

Search matches a substring in the name, brand or keywords for products, and in the name, description or keywords for categories. PATCH accepts a non-empty JSON object of editable fields, such as `{"stock":5}`. The server preserves omitted fields and rejects changes to IDs and timestamps. A successful DELETE by ID returns 204 with an empty body.

Products support PUT and DELETE by ID, bulk POST at `/api/products/bulk`, GET `/api/products/active` and `/inactive`, PATCH `/:id/activate` and `/:id/deactivate`, POST `/:id/keywords`, DELETE `/:id/keywords` and DELETE `/:id/keywords/remove` (JSON body `{"keyword":"mac"}`). Categories support GET, POST, PUT, DELETE and activation/deactivation. A category referenced by products cannot be deleted.

Product query filters: `name`, `brand`, `category`, `minPrice`, `maxPrice`, `minStock`, `maxStock`, `inStock`, `isActive`, `search`, `sortBy`, `sortOrder`, `page`, `limit`.

## Error handling

API errors use `{"error":"..."}`. Invalid JSON and invalid product data return 400, unknown resources 404, unsupported API methods 405 (with Allow), and unexpected errors 500. Missing data files are initialized as empty arrays. A malformed data file returns 500 instead of being overwritten.

## Limitations

Demo prices and inventory are fictional. Run one server process per database directory. It serializes mutations and replaces each JSON file atomically. Numeric IDs based on the maximum existing ID can be reused after deletion. The assignment also requires a separate PDF report with screenshots (including the Postman error cases), a ZIP of the project and a defense.
