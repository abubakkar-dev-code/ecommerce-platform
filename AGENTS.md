# Repository Guidelines

## Project Structure

- `backend/src/` contains the Express API. `app.ts` mounts feature routers from `utils/routes/`, `server.ts` starts the server, and `controllers/`, `services/`, and `models/` handle requests, business logic, and MongoDB data. Tests live in `backend/tests/`.
- `frontend/src/` is the React storefront and `admin_panel/src/` is the staff app. Both use `pages/`, `routes/`, and `componenets/` for UI code. Static assets live in each app's `public/`.

## Build, Test, and Development

Use Node.js 24 or newer. Run `npm ci` in each app directory to install its locked dependencies. Copy missing `.env` files from `.env.example` and use local or test credentials. The backend requires MongoDB with a replica set or sharded deployment. See [PROJECT-OVERVIEW.md](PROJECT-OVERVIEW.md) for setup.

- In `backend/`, run `npm run dev` to start the API in watch mode on port 5000 by default. `npm run typecheck` checks types, `npm run build` compiles to `dist/`, and `npm start` runs the compiled server.
- In `frontend/`, run `npm run dev -- --port 5173 --strictPort`. In `admin_panel/`, use port `5174`. Run `npm run lint` for ESLint and `npm run build` for TypeScript checks and a Vite bundle.

## Coding Style

Use TypeScript for application code and two-space indentation. Match nearby quote and semicolon conventions. Use PascalCase for React components and camelCase for functions and variables. Follow backend patterns such as `order.controller.ts`, `order.routes.ts`, and `order.model.ts`. Validate request data at the API boundary and reuse the existing authentication, authorization, and error helpers.

## Testing

The backend uses Node's `node:test` runner. Name new tests `*.test.cjs` or `*.integration.test.cjs`. Run `npm test` from `backend/` for the full suite or `npm run test:smoke` for an API startup and routing check. MongoDB integration tests use a disposable instance and can locate `mongod` through `PATH` or `TEST_MONGOD_PATH`.

## Commits and Pull Requests

Recent commits use short, plain-language subjects. Name the specific change, for example `Fix Vercel React Router refresh 404`. In pull requests, summarize the change, list verification commands, link relevant issues, and include screenshots for visible UI changes. Flag API or environment configuration changes and keep credentials out of commits.
