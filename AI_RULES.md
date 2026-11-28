# AI_RULES.md: Project Rules for bigbasket (Express + MongoDB)

> **AI assistant: read this file and `FOLDER.STRUCTURE.MD` completely before every task.**
> Follow every rule below. If a rule conflicts with a request, tell me and ask before breaking it.
> If something is unclear, ask a short question instead of guessing.

---

## 1. Project Overview

- **Project:** bigbasket, an e-commerce / multi-vendor marketplace REST API
- **Stack:** Node.js, Express.js, MongoDB with Mongoose, JWT authentication
- **Language:** JavaScript, **CommonJS** (`require` / `module.exports`). Do not use ES modules.
- **Base URL:** `/api/v1`
- **API reference:** the endpoint list and access levels in the API spec are the source of truth. Do not invent, rename, or remove endpoints.

## 2. Folder Structure (strict)

- Follow `FOLDER.STRUCTURE.MD` exactly. Do not create new top-level folders or rename existing ones.
- Every feature lives in `src/modules/<feature>/` with these files:
  `*.model.js`, `*.routes.js`, `*.controller.js`, `*.service.js`, `*.validation.js`
- Shared code goes only in its designated folder:
  - `src/config/`: environment config and third-party setup
  - `src/constants/`: API paths, messages
  - `src/enums/`: fixed value sets (roles, statuses, types)
  - `src/middlewares/`: reusable Express middlewares
  - `src/utils/`: small helper functions
  - `src/services/`: shared third-party integrations (email, SMS, storage, payment gateway)
  - `src/jobs/`: background and scheduled tasks
- Use **lowercase** file names, in the form `feature.type.js` (e.g. `order.service.js`).
- Folder and file names use lowercase letters, with hyphens only if needed. No spaces.

## 3. Layered Architecture (never break this)

### Request flow

```
route → middlewares (authenticate → authorize → validate) → controller → service → model
```

### Layer responsibilities

| Layer           | Does                                                                                                                                               | Must NOT                                                                                                                 |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| **Routes**      | URL, HTTP method, middleware chain                                                                                                                 | Contain logic                                                                                                            |
| **Middlewares** | Run before the controller: authentication, role checks, validation, rate limiting, uploads. Can stop the request early or pass it on with `next()` | Contain business rules, or call the DB for anything beyond what they need (for example, `authenticate` loading the user) |
| **Validation**  | Joi schemas only (executed by the `validate` middleware)                                                                                           | Touch the DB                                                                                                             |
| **Controller**  | Read `req`, call service, send `res`                                                                                                               | Contain business logic or call the DB                                                                                    |
| **Service**     | Business rules, DB access, throw `ApiError`                                                                                                        | Use `req` or `res`                                                                                                       |
| **Model**       | Schema, indexes, model methods                                                                                                                     | Contain request logic                                                                                                    |

### Example route

```js
router.patch(
  ENDPOINTS.USERS.STATUS,
  authenticate, // who are you?
  authorize(ROLE.ADMIN), // are you allowed?
  validate(schema.updateStatus), // is the input valid?
  controller.updateStatus, // handle the request
);
```

### Rules

- Controllers are thin (about 3–10 lines per handler).
- One module may call another module's **service**, never its controller. Avoid reaching into another module's model directly.

## 4. Constants and Enums (no hardcoding)

- **All route paths** come from `src/constants/apiPaths.js` (`API_PREFIX`, `BASE_PATHS`, `ENDPOINTS`). Never type a path string inside a routes file.
- When a new module is added, add its paths to constants first, then import them.
- **All fixed value sets** (roles, order status, payment status, coupon type, etc.) come from `src/enums/`. Never write `'admin'`, `'pending'`, or similar strings in code. Use `ROLE.ADMIN`, `ORDER_STATUS.PENDING`.
- **All reusable messages** come from `src/constants/messages.js`.
- Mongoose `enum` and Joi `.valid()` must use `Object.values(<ENUM>)`.
- Use `Object.freeze` for every enum and constant object.

## 5. API Design Rules

- **REST only.** URLs are nouns, never verbs (no `/add`, `/delete`, `/update`, `/cancel`, `/verify`).
  Model actions as resources: `POST /orders/:id/cancellation`, `PUT /cart/coupon`.
- HTTP methods:
  - `GET` read
  - `POST` create or start a workflow
  - `PUT` replace the whole resource
  - `PATCH` partial update
  - `DELETE` remove
- Plural nouns for collections, lowercase and hyphenated segments (`/password-resets`).
- Filtering, sorting, searching, and pagination use **query parameters**, not new paths.
- Current user's data lives under `/users/me` or `/sellers/me`. Admin-only routes are under `/admin` (unless the spec says otherwise).
- Declare static routes (`/me`, `/current`) **before** dynamic ones (`/:id`).
- Order and payment creation require an `Idempotency-Key` header.

### Response format

```json
{ "success": true, "message": "...", "data": {}, "meta": {} }
```

`meta` appears only on paginated lists (`page`, `limit`, `totalItems`, `totalPages`).

### Error format

```json
{
  "success": false,
  "status": 422,
  "error": "VALIDATION_ERROR",
  "message": "...",
  "data": [{ "field": "email", "message": "must be a valid email" }]
}
```

`data` is optional and carries extra error information, such as per-field validation errors. Use the same `data` key name in success and error responses.

### Status codes

`200` ok · `201` created · `202` accepted (async) · `204` no content · `400` bad request · `401` unauthenticated · `403` forbidden · `404` not found · `409` conflict · `422` validation failed · `429` rate limited

## 6. Middlewares (use them, never inline their logic)

- `authenticate`: verifies the JWT and sets `req.user`
- `authorize(...roles)`: role-based access, with roles from the `ROLE` enum
- `validate(schema, source)`: Joi validation for body, params, or query
- `rateLimiter`: general limiter plus strict limiters for login, password reset, verification
- `idempotency`: for order and payment creation
- `upload`: file uploads (Multer)
- `verifyWebhook`: provider signature check for webhooks
- `notFound` and `errorHandler`: always registered last, in that order
- Wrap every async controller in `asyncHandler`. Never write try/catch in controllers just to forward errors.
- Every non-public route needs `authenticate`. Every role-restricted route needs `authorize`. Every route with input needs `validate`.

### Middleware rules

- A middleware does **one job** (check the token, check the role, validate input).
- It must either call `next()` or end the request with an error. Otherwise the request hangs.
- Order matters: `authenticate` → `authorize` → `validate` → controller.
- Errors go through `ApiError` to the central `errorHandler`.

## 7. Error Handling

- Services throw `new ApiError(statusCode, message, data?)`. Controllers do not catch and reformat errors.
- Only `errorHandler` builds error responses. It must handle: `ApiError`, Mongoose `ValidationError`, `CastError` (invalid ObjectId), duplicate key `11000`, `JsonWebTokenError`, `TokenExpiredError`.
- Never expose stack traces or internal messages in production.
- Authentication failures use **generic** messages (never reveal whether an email exists).

## 8. Security Rules (non-negotiable)

- Never read `process.env` outside `src/config/`. Everything comes from `config`.
- Never hardcode secrets, keys, URLs for third parties, or credentials. Use `.env`.
- Never commit `.env`. Keep `.env.example` updated whenever a new variable is added.
- Never return passwords, token hashes, reset or verification fields, or payment secrets in responses. Use `select: false` and `toJSON` transforms.
- Store reset, verification, and refresh tokens **only as SHA-256 hashes**.
- Hash passwords with bcrypt (cost 12).
- **Whitelist** updatable fields in services (prevent mass assignment). Never accept `role`, `isActive`, `isEmailVerified`, or price or status fields blindly from the request body.
- Enforce **ownership checks**: a user can only access their own cart, orders, addresses, and so on.
- Validate and sanitize all input with Joi (`stripUnknown: true`, `abortEarly: false`).
- Validate every ObjectId in params before querying.
- Verify payment and shipping webhooks by signature before processing.
- Use helmet, CORS with an explicit origin, and a JSON body size limit.
- Never log passwords, tokens, or card data.

## 9. Database Rules (Mongoose)

- Define indexes for fields used in queries, filters, and uniqueness.
- Use `lean()` for read-only queries that return plain objects.
- Use **projection and pagination** on every list query (default `limit` 20, max 100). Never return unbounded lists.
- Use **transactions** for multi-document money or stock operations (orders, payments, inventory, refunds). MongoDB transactions need a **replica set**: a plain standalone local MongoDB will not work, so use Atlas or a single-node replica set in development.
- Always whitelist sortable and filterable fields. Never pass raw query objects to Mongoose (prevents NoSQL injection).
- Prefer `timestamps: true` on every schema.
- Never change stock directly. Record changes through the inventory adjustment flow so movement history stays accurate.

## 10. Code Style

- Follow `.prettierrc` and `.prettierignore`. Run `npx prettier --write .` before finishing.
- Use `const` by default, `let` only when reassigning, never `var`.
- Use `async/await`, not callbacks or long `.then()` chains.
- Keep functions small and single-purpose. Avoid files over about 300 lines; split them.
- Name things clearly: `camelCase` for variables and functions, `PascalCase` for classes and models, `UPPER_SNAKE_CASE` for constants and enum objects.
- No dead code, no leftover `console.log` debugging, no commented-out code blocks (explanatory comments are required, see **Section 11**).
- Add JSDoc `@typedef` interfaces for inputs and outputs of services (e.g. `RegisterInput`, `AuthTokens`, `PaginatedResult<T>`).

## 11. Code Comments and API Testing Comments (mandatory)

**Goal:** every function is easy to understand, and every API route is easy to find, copy, test, and debug on its own.

### Functions and methods

1. **Every** function and method gets a JSDoc comment. This covers controllers, services, middlewares, utils, helpers, and model methods.
2. The comment states what the function does (its purpose), plus `@param`, `@returns`, and `@throws` where relevant.
3. Use inline comments for complex business logic, database queries, and important conditions: explain **why**, not what. Do not comment obvious statements.

### Routes (above every route in `*.routes.js`)

Every route has a comment block directly above it containing:

- HTTP method and the **complete URL** (so it can be pasted into Postman)
- Purpose of the API
- Access level (Public / User / Seller / Admin)
- Middleware chain used (authentication, authorization, validation, upload, rate limit)
- Expected path params, query params, or request body
- A sample request body and a sample success response
- A ready-to-copy `curl` test command

### Example

```js
/**
 * POST http://localhost:5000/api/v1/products
 * Purpose: Create a new product (starts in draft status).
 * Access: Admin / Seller
 * Middleware: authenticate → authorize(ADMIN, SELLER) → validate(schema.create)
 * Request body: { "name": "Organic Tomatoes", "price": 49.5, "categoryId": "<CATEGORY_ID>" }
 * Success response (201):
 *   { "success": true, "message": "Product created", "data": { "_id": "...", "name": "Organic Tomatoes", "status": "draft" } }
 * Test:
 *   curl -X POST http://localhost:5000/api/v1/products \
 *     -H "Authorization: Bearer <ACCESS_TOKEN>" \
 *     -H "Content-Type: application/json" \
 *     -d '{"name":"Organic Tomatoes","price":49.5,"categoryId":"<CATEGORY_ID>"}'
 */
router.post(
  ENDPOINTS.PRODUCTS.ROOT,
  authenticate,
  authorize(ROLE.ADMIN, ROLE.SELLER),
  validate(schema.create),
  controller.create,
);
```

Note: route comments describe the URL as text, but the code itself must still use `ENDPOINTS` constants, `ROLE` enums, and the project's middleware names (`authenticate`, `authorize`, `validate`).

## 12. Dependencies

- Before adding a package, check whether an installed one already does the job.
- Install with npm (`npm i` or `npm i -D`). Never edit `node_modules` or `package-lock.json` by hand.
- Prefer well-maintained, widely used packages. Mention every new dependency in your summary.

## 13. Testing and Verification (required before saying "done")

1. Start the app with `npm run dev`. It must start with no errors.
2. Test each endpoint you built: the success path plus at least one failure (validation, unauthenticated, forbidden, not found).
3. Confirm no sensitive field leaks in responses.
4. Confirm no hardcoded paths, roles, statuses, or messages remain.
5. Confirm every function has JSDoc and every route has its test comment block.
6. Run Prettier and fix any lint errors.
7. If you cannot run something, say so clearly. Never claim it works without testing.

## 14. How the AI Should Work

- **Read first:** this file, `FOLDER.STRUCTURE.MD`, and the existing code in the module before changing anything.
- **Reuse, don't duplicate:** use existing utils, middlewares, constants, and enums.
- **Stay in scope:** change only what the task needs. Do not refactor unrelated code or rename things unasked.
- **Never delete or overwrite** existing files without telling me.
- **Plan large tasks** briefly (list the files you will touch) before coding.
- **Build in order** and confirm each step works:
  utils and middlewares → app.js and routes index → auth and users → catalog (categories, brands, products) → cart and wishlist → addresses → orders and payments → inventory, coupons, shipping → reviews, returns, notifications, sellers, admin.
- **Be honest:** report errors, trade-offs, and assumptions plainly.
- **Be concise in summaries:** list files created or changed, how to run and test, and decisions I should review.

## 15. Definition of Done

A task is done only when all of these are true:

- [ ] Follows `FOLDER.STRUCTURE.MD` and the layered architecture
- [ ] All paths come from constants and all fixed values from enums
- [ ] Middlewares applied (`authenticate`, `authorize`, `validate`, rate limits where needed)
- [ ] Errors flow through `ApiError` and `errorHandler`
- [ ] No secrets or sensitive fields exposed
- [ ] Every function has a JSDoc comment and every route has a copy-ready test comment (Section 11)
- [ ] Tested and running without errors
- [ ] Prettier applied
- [ ] Summary written
