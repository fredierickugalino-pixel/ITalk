# ITalk Technical Documentation

## 1. Project Overview

ITalk is a backend prototype for username and email based private and group messaging. Its core implementation uses NestJS, TypeScript, TypeORM, MySQL, bcrypt password hashing, JWT access tokens, and Socket.IO.

## 2. System Analysis

Users need registration and sign-in, private/group conversations, durable message history, and basic recipient delivery/read status. The API checks authenticated identity and conversation membership before exposing or changing conversation data. Phone numbers are not part of the data model.

## 3. System Architecture

HTTP follows Controller → Service → TypeORM Repository → MySQL. Controllers parse and validate requests, while services enforce ownership and membership rules. Socket.IO authenticates a JWT during connection, checks membership before room entry, and calls the same message service as REST. This keeps socket messages in the database and accessible through REST.

## 4. Database Design

The `telecommunication_db` schema uses six normalized tables. `users` stores unique usernames and emails. `conversations` stores the conversation kind and creator. `conversation_members` provides a many-to-many link between conversations and users. `messages` stores text, type, timestamps, and soft deletion. `message_attachments` stores file metadata. `message_status` stores one recipient status per message. Foreign keys preserve referential integrity; pair uniqueness prevents duplicate memberships and statuses.

Apply the initial schema using `npm run migration:run` after creating the database. The SQL export is `database/telecommunication_db.sql`.

## 5. REST API Design

The API uses the `/api` prefix. The 22 routes below are implemented by the controllers in `src/auth`, `src/users`, `src/conversations`, and `src/messages`. Registration and login are public; all other routes require `Authorization: Bearer <accessToken>`. Requests are validated with DTOs and the global validation pipe rejects unknown fields. POST create routes return HTTP 201; login returns HTTP 200; reads and successful PATCH requests return HTTP 200; successful DELETE requests return HTTP 200 with an empty body. Invalid input returns HTTP 400, missing/invalid credentials HTTP 401, insufficient ownership or recipient permissions HTTP 403, missing resources HTTP 404, and uniqueness or invalid conversation-state conflicts HTTP 409.

| Resource | Method and path | Purpose |
|---|---|---|
| Auth | `POST /api/auth/register` | Register an account; accepts `firstname`, `lastname`, `username`, `email`, `password`, and `confirmPassword`. |
| Auth | `POST /api/auth/login` | Sign in with `identifier` (email or username) and `password`; returns `accessToken`, `tokenType`, `expiresIn`, and public user details. |
| Auth | `GET /api/auth/profile` | Return the authenticated account profile. |
| Users | `POST /api/users` | Register another account (same payload as auth registration). |
| Users | `GET /api/users` | List up to 100 users. |
| Users | `GET /api/users/search?q=...` | Search active accounts by username or name. |
| Users | `GET /api/users/:id` | Retrieve a user by UUID. |
| Users | `PATCH /api/users/:id` | Update the authenticated user's own profile fields. |
| Users | `DELETE /api/users/:id` | Delete the authenticated user's own account. |
| Conversations | `POST /api/conversations` | Create a `private` or `group` conversation; payload includes `conversationType`, `memberIds`, and optional `conversationName`. The creator is added automatically. |
| Conversations | `GET /api/conversations` | List conversations for the authenticated member. |
| Conversations | `GET /api/conversations/:id` | Retrieve a conversation only if the requester is a member. |
| Conversations | `PATCH /api/conversations/:id` | Rename a group conversation as its creator. |
| Conversations | `DELETE /api/conversations/:id` | Delete a conversation as its creator. |
| Conversations | `POST /api/conversations/:id/members` | Add a user to a group conversation as its creator. |
| Conversations | `DELETE /api/conversations/:id/members/:userId` | Remove a group member (creator may remove any member; a member may leave). |
| Messages | `POST /api/messages` | Send a message with `conversationId`, `messageContent`, and optional `messageType`. |
| Messages | `GET /api/messages/conversation/:conversationId` | List saved messages for a conversation member. |
| Messages | `GET /api/messages/:id` | Retrieve a message as a conversation member. |
| Messages | `PATCH /api/messages/:id` | Edit the authenticated sender's message. |
| Messages | `DELETE /api/messages/:id` | Soft-delete the authenticated sender's message. |
| Messages | `PATCH /api/messages/:id/status` | Set a recipient's status to `delivered` or `read`; the sender cannot update their own recipient status. |

Example login response (IDs and token are generated):

```json
{
  "accessToken": "<signed JWT>",
  "tokenType": "Bearer",
  "expiresIn": "1h",
  "user": { "userId": "<uuid>", "username": "maya", "email": "maya@example.test", "accountStatus": "active" }
}
```

The exported Postman collection is `postman/ITalk.postman_collection.json`. It includes request examples for each route, a no-token authorization check, and scripts that save IDs and tokens from responses. Message status testing must use the second account's token because only a conversation recipient can update that status.

## 6. Authentication and Security

Passwords are hashed with bcrypt (cost 12) and excluded from normal TypeORM reads. Login accepts username or email and issues an expiring JWT. A global guard loads the account on each request, rejects inactive/blocked or missing accounts, and protects all routes by default. Registration/login and the health greeting are explicitly public. DTO validation rejects unknown request fields. JWT secrets are read from environment and require at least 32 bytes.

## 7. Backend Implementation

Feature folders separate auth, users, conversations, messages, message status, attachments, and persistence. TypeORM synchronization is disabled. Schema changes are versioned in `src/database/migrations`. Message sends create recipient status records in the same database transaction. Conversation and message queries check membership before returning data.

## 8. API Testing and Validation

Import `postman/ITalk.postman_collection.json`, set unique `primaryEmail` and `otherEmail` values and a `demoPassword`, then run both registration requests and both login requests. The collection stores both access tokens and generated IDs. Create a group conversation with the second user, exercise conversation and message CRUD, and use the second token for recipient status. The `Authorization checks / Protected route without token` request should return HTTP 401. `npm run build` verifies TypeScript compilation and `npm test` runs unit tests. End-to-end MySQL and Socket.IO behavior still requires a running, migrated MySQL database and two authenticated clients; it has not been verified by this documentation alone. The collection contains request definitions but successful live Postman responses and representative screenshots must be captured against that configured database for submission.

## 9. Conclusion

The codebase establishes the required backend foundation and implements database-backed HTTP and real-time messaging workflows. Final acceptance requires applying migrations and verifying the Postman and two-client Socket.IO flows against the target MySQL environment.

## 10. References

- NestJS documentation: https://docs.nestjs.com/
- NestJS TypeORM integration: https://docs.nestjs.com/data/typeorm
- TypeORM documentation: https://typeorm.io/
- Socket.IO documentation: https://socket.io/docs/v4/

## 11. Appendix

Environment variable names and local startup steps are documented in `.env.example` and `README.md`. The project intentionally does not ship demo account credentials; create sample user records by registering through the API so password hashes are generated by bcrypt.

