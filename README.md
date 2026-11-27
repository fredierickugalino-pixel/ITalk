# ITalk

ITalk is a real-time messaging backend built with NestJS 12, TypeScript, TypeORM, MySQL, JWT, bcrypt, and Socket.IO.

## Local setup

1. Install packages: `npm install`.
2. Run `database/create-database.sql` using MySQL or phpMyAdmin to create `telecommunication_db`.
3. Copy `.env.example` to `.env`. Set `DB_HOST`, `DB_USERNAME`, `DB_PASSWORD`, and a random `JWT_SECRET` with at least 32 bytes.
4. Apply the schema: `npm run migration:run`.
5. Start the API: `npm run start:dev`.

The API is served under `/api`. Database synchronization is disabled; use TypeORM migrations. The migration command compiles the project before applying migrations. `.env` is excluded from Git.

## Login and registration

Open `http://localhost:3000/` for the ITalk sign-in page. Use **Create an account** to switch to registration. Both forms submit to the existing `/api/auth/login` and `/api/auth/register` endpoints. Successful sign-in stores the access token for the current browser session.

## Messaging dashboard

After signing in, ITalk opens the Telegram-inspired dashboard at `http://localhost:3000/app/`. It lists conversations, supports private chat creation and search, loads saved message history, sends messages over Socket.IO when connected (with a REST fallback), and includes a responsive chat view and sign out.

## REST API

All feature routes require a bearer token except `POST /api/auth/register`, `POST /api/auth/login`, and the public `GET /api/` greeting.

| Module | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/profile` |
| Users | `POST /users`, `GET /users`, `GET /users/search?q=...`, `GET /users/:id`, `PATCH /users/:id`, `DELETE /users/:id` |
| Conversations | `POST /conversations`, `GET /conversations`, `GET /conversations/:id`, `PATCH /conversations/:id`, `DELETE /conversations/:id`, `POST /conversations/:id/members`, `DELETE /conversations/:id/members/:userId` |
| Messages | `POST /messages`, `GET /messages/conversation/:conversationId`, `GET /messages/:id`, `PATCH /messages/:id`, `DELETE /messages/:id`, `PATCH /messages/:id/status` |

The API currently exposes 22 routes across the four modules. Import `postman/ITalk.postman_collection.json` into Postman and set `demoPassword`, `primaryEmail`, `otherEmail`, and `extraEmail` to unused values before running the requests. Register both accounts, sign in as each account to save its token, then create a group conversation. The collection saves returned user, conversation, and message IDs automatically and checks the expected HTTP status for each response. Use the second account's saved token for recipient-only message status updates. Destructive delete requests are grouped at the end of each resource section.

## Socket.IO

Connect to `ws://localhost:3000/messages` and pass the JWT in `auth: { token: '<JWT>' }` or an `Authorization: Bearer <JWT>` header. Authenticate before connecting, join rooms with `join_conversation`, and send with `send_message`. The gateway checks membership and persists messages through the same TypeORM service used by REST.

Events: `join_conversation`, `leave_conversation`, `send_message`, `receive_message`, `message_sent`, `message_delivered`, and `message_read`.

## Database tables

The initial migration creates users, conversations, conversation_members, messages, message_attachments, and message_status with foreign keys, unique constraints, and history/status indexes. `database/telecommunication_db.sql` contains the executable structure export. Register users through the API; this ensures password hashes are generated with bcrypt.

## Development checks

- `npm run build` compiles the backend.
- `npm test` runs the focused unit test suite.
- `npm run test:e2e` requires a configured and migrated MySQL database.

The initial implementation includes the schema, auth, user and conversation CRUD, message CRUD/status tracking, and Socket.IO gateway. Apply the migration and exercise the Postman collection against a local MySQL instance before treating the academic acceptance criteria as verified.
