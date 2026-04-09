# Kanban Board

A full-stack Trello-like task board with drag-and-drop, real-time sync, and role-based access.

---

## Architecture

```
kanban-board/
├── backend/          Express + MongoDB + Socket.IO (port 3001)
└── frontend/         React + Vite + Tailwind CSS   (port 5173)
```

### System Diagram

```
Browser (Editor)          Browser (Viewer)
      │                         │
      │  REST (axios)           │  REST (axios)
      ▼                         ▼
┌─────────────────────────────────────┐
│         Express API (port 3001)     │
│                                     │
│  POST /auth/login                   │
│  GET  /cards?boardId=               │
│  POST /cards          [editor only] │
│  PUT  /cards/:id      [editor only] │
│  DELETE /cards/:id    [editor only] │
│  PATCH /cards/:id/move[editor only] │
└──────────────┬──────────────────────┘
               │  Mongoose
               ▼
         MongoDB (kanban db)
          Users / Boards / Cards

               │  Socket.IO
               ▼
     Board Room (boardId)
      card:created
      card:updated
      card:deleted
      card:moved
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS v4 |
| Drag & Drop | @hello-pangea/dnd |
| Data Fetching | TanStack React Query v5 |
| Real-time | Socket.IO client |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Auth | JWT (jsonwebtoken) |
| Real-time server | Socket.IO |
| Testing (backend) | Jest + Supertest + mongodb-memory-server |
| Testing (frontend) | Vitest + Testing Library |

---

## Setup

### Prerequisites
- Node.js 20+
- MongoDB running locally (`mongod`) or a MongoDB Atlas URI

### 1. Install dependencies

```bash
# from repo root
npm install
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure backend

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env`:

```env
PORT=3001
MONGO_URI=mongodb://localhost:27017/kanban
JWT_SECRET=your-secret-here
JWT_EXPIRY=24h
CLIENT_ORIGIN=http://localhost:5173
```

### 3. Seed the database

```bash
cd backend && npm run seed
```

This creates two demo users and a board, then prints the board ID:

```
Created editor user: editor@demo.com / pass123
Created viewer user: viewer@demo.com / pass123
Created board: <board-id>

Set in frontend/.env:
VITE_BOARD_ID=<board-id>
```

### 4. Configure frontend

Create `frontend/.env`:

```env
VITE_BOARD_ID=<board-id from seed output>
```

### 5. Run

```bash
# Terminal 1
cd backend && npm run dev

# Terminal 2
cd frontend && npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

| Role | Email | Password | Permissions |
|---|---|---|---|
| Editor | editor@demo.com | pass123 | Create, edit, delete, drag cards |
| Viewer | viewer@demo.com | pass123 | View only |

---

## Live Deployment

| Service | URL |
|---|---|
| Frontend | https://interview-task.netlify.app |
| Backend API | https://interview-task-6l8l.onrender.com |

### Deployment Stack
- **Frontend** — Netlify (auto-deploys from `main` branch, `frontend/` directory)
- **Backend** — Render (Node.js web service, `backend/` directory)
- **Database** — MongoDB Atlas (cloud-hosted)

### Backend environment variables (Render)

| Variable | Description |
|---|---|
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Secret key for signing JWTs |
| `JWT_EXPIRY` | Token expiry (e.g. `24h`) |
| `CLIENT_ORIGIN` | Frontend URL for CORS (e.g. `https://interview-task.netlify.app`) |

### Frontend environment variables (Netlify)

| Variable | Description |
|---|---|
| `VITE_API_URL` | Render backend URL (e.g. `https://interview-task-6l8l.onrender.com`) |
| `VITE_BOARD_ID` | MongoDB board ID (from `npm run seed` against Atlas) |

### Re-deploying

Both services auto-deploy on every push to `main`. To update environment variables, go to the respective service dashboard and trigger a manual redeploy after saving changes.

> **Note:** Render free tier spins down after 15 minutes of inactivity. The first request after sleep takes ~30 seconds to wake up.

---

## Running Tests

```bash
# Backend — 23 Jest tests (auth + cards CRUD)
cd backend && npm test

# Frontend — 8 Vitest tests (DnD handler + role-based rendering)
cd frontend && npm test
```

---

## Design Decisions

### Node.js / Express over NestJS
Plain Express was chosen for clarity and simplicity. NestJS adds useful structure for large teams but its decorator-based approach adds abstraction overhead for a project this size.

### @hello-pangea/dnd over react-beautiful-dnd
`react-beautiful-dnd` is officially in maintenance mode and breaks under React 18 Strict Mode due to double-invoked effects desyncing drag state. `@hello-pangea/dnd` is a maintained community fork with an identical API — zero migration cost.

### Floating-point card positions
Each card stores a `position: Number` in MongoDB. When inserting between two cards the new position is the midpoint of the two neighbours. This avoids rewriting every card's position on every drop (O(1) insert). When the gap between neighbours shrinks below 1, a `rebalancePositions` pass reassigns positions as multiples of 1000 using a `bulkWrite`.

### JWT role in token payload
The user's role (`viewer` / `editor`) is embedded in the JWT payload at login time. The frontend decodes it client-side with `jwt-decode` (no verification — that happens on the server). This avoids an extra DB lookup on every request. If an admin changes a user's role, the user must re-login to get a fresh token.

### Two-layer role enforcement
- **Backend (authoritative):** `requireRole('editor')` middleware blocks write endpoints for viewers with `403 Forbidden`.
- **Frontend (UX only):** Components check `role === 'editor'` from `AuthContext` to hide add/edit/delete buttons. This is cosmetic — the backend always has the final say.

### Optimistic UI for drag-and-drop
React Query's `onMutate` / `onError` / `onSettled` lifecycle handles optimistic updates:
1. `onMutate` — snapshot old state, apply the move immediately to the cache
2. `onError` — restore the snapshot if the API call fails (card snaps back)
3. `onSettled` — invalidate the query to sync with server truth

### Socket.IO deduplication with clientMutationId
When a user drags a card, two things happen: (1) the optimistic update fires locally, (2) the backend emits `card:moved` to the entire board room including the sender. To avoid double-applying the update, each mutation generates a `clientMutationId` (UUID). The backend echoes it in the socket event payload. The `useSocket` hook ignores any event whose `clientMutationId` was sent by this client.

### Virtualization
Columns with more than 50 cards switch from a plain `cards.map()` to `@tanstack/react-virtual`. When a column is being dragged into (`isDraggingOver === true`) it falls back to the plain list — virtualizers unmount off-screen items which breaks DnD drop-target detection.

---

## Project Structure

```
backend/src/
├── app.js              Express app (routes, middleware, error handler)
├── server.js           HTTP server bootstrap, connects DB + Socket.IO
├── config/db.js        Mongoose connection helper
├── models/
│   ├── User.js         email, passwordHash, role (viewer|editor)
│   ├── Board.js        name, ownerId
│   └── Card.js         boardId, columnId, position, title, description, assignee, dueDate
├── middleware/auth.js  authenticate (JWT verify) + requireRole
├── routes/
│   ├── auth.js         POST /auth/register, POST /auth/login
│   ├── boards.js       POST /boards, GET /boards/:id
│   └── cards.js        CRUD + PATCH /cards/:id/move
├── gateway/socket.js   Socket.IO init, board rooms, emitCardEvent
├── seed.js             Creates demo users + board
└── __tests__/
    ├── auth.test.js    9 tests — register, login, edge cases
    └── cards.test.js   14 tests — all endpoints, role checks, socket emissions

frontend/src/
├── types/index.ts          Card, Board, AuthUser, ColumnId interfaces
├── context/
│   ├── AuthContext.tsx      token, role, user — persisted to localStorage
│   └── ThemeContext.tsx     light/dark — toggles .dark class on <html>
├── api/cardsApi.ts          axios instance with Bearer token interceptor
├── hooks/
│   ├── useCards.ts          React Query fetch + mutations with optimistic updates
│   ├── useDragEnd.ts        DnD handler — position calculation, calls moveCard
│   └── useSocket.ts         Socket.IO connection, syncs React Query cache on events
├── components/
│   ├── Board/Board.tsx      DragDropContext, column layout, navbar
│   ├── Column/Column.tsx    Droppable, virtualizer, add-card button
│   ├── Card/CardItem.tsx    Draggable, memo, edit/delete (editor only)
│   ├── Card/CardModal.tsx   Add/edit form with validation
│   ├── Auth/LoginPage.tsx   Email/password login form
│   └── UI/ThemeToggle.tsx   Sun/moon icon button
└── tests/
    ├── useDragEnd.test.ts   5 tests — no-op, same pos, cross-column, position calc
    └── Board.test.tsx       3 tests — viewer sees no controls, editor sees all
```

---

## API Reference

### Auth

| Method | Endpoint | Body | Auth | Description |
|---|---|---|---|---|
| POST | `/auth/register` | `{email, password, role}` | None | Create user |
| POST | `/auth/login` | `{email, password}` | None | Returns JWT |

### Boards

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/boards` | Editor | Create board |
| GET | `/boards/:id` | Any | Get board |

### Cards

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/cards?boardId=` | Any | List cards for a board |
| POST | `/cards` | Editor | Create card |
| PUT | `/cards/:id` | Editor | Update card |
| DELETE | `/cards/:id` | Editor | Delete card |
| PATCH | `/cards/:id/move` | Editor | Move to column + position |

### Socket.IO Events

| Event | Direction | Payload |
|---|---|---|
| `board:join` | Client → Server | `{ boardId }` |
| `card:created` | Server → Client | `{ card, clientMutationId }` |
| `card:updated` | Server → Client | `{ card, clientMutationId }` |
| `card:deleted` | Server → Client | `{ id, clientMutationId }` |
| `card:moved` | Server → Client | `{ _id, columnId, position, clientMutationId }` |
