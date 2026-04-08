# Requisition – Project Overview

## What it is

**Requisition** is a full-stack app for **event requisition and logistics**: teams request events (programs), admins approve or reject them, and after events close, users can submit feedback. Support tickets and notifications are included.

## Stack

| Layer    | Tech |
|----------|------|
| Frontend | React (Vite), React Router, Tailwind CSS, Inter font |
| Backend  | Node.js (JavaScript), Express |
| Database | PostgreSQL |
| Auth     | JWT (login/register), bcrypt for passwords |

## Structure

```
Requisition/
├── requisition-app/     # React SPA
│   ├── src/
│   │   ├── pages/      # Login, Dashboard, NewEvent, ERCForm, MyRequests, Support, EventFeedback, Admin* pages
│   │   ├── components/ # UI, Sidebar, TopBar, ProtectedRoute, etc.
│   │   ├── store/       # AuthContext, ToastContext, useAuth
│   │   ├── services/    # api.js (all API calls with JWT), storage.js (file data URLs)
│   │   ├── layouts/    # AppLayout
│   │   └── lib/        # validation, utils
│   └── ...
├── server/             # Express API
│   ├── index.js        # Routes: auth, events, requisitions, tickets, notifications, reports, feedbacks
│   ├── db.js           # PostgreSQL pool
│   ├── auth.js         # bcrypt hash/compare
│   ├── schema.sql      # users, events, requisitions, tickets, feedbacks, notifications
│   └── scripts/       # seed-users, smoke-test, etc.
└── ...
```

## Main flows

1. **Auth** – Login or register → JWT stored in `localStorage`; every API call (except login/register) sends `Authorization: Bearer <token>`.
2. **Events** – Team creates an event (NewEvent) → stored in DB → admin sees it in Admin Requests and can Approve/Reject.
3. **Requisitions** – After an event exists, team fills the ERC (Equipment Request Confirmation) form; draft and submit go to the backend (requisitions table).
4. **Support** – Users create tickets; admins see all tickets in Admin Support and can archive (resolve) them.
5. **Feedback** – After an event is approved/closed, team can submit event feedback (EventFeedback page). Admins see all feedback in Admin Support (Feedback tab).
6. **Notifications** – Backend creates notifications (e.g. event approved/rejected, new event request); frontend shows them in the TopBar.

## APIs (all protected with JWT except login/register)

- **Auth:** `POST /api/auth/login`, `POST /api/auth/register`, `POST /api/auth/logout`
- **Events:** `GET/POST /api/events`, `PATCH /api/events/:id`, `PATCH .../open`, `PATCH .../close`
- **Requisitions:** `GET/PUT /api/requisitions/draft/:eventId`, `POST /api/requisitions`
- **Tickets:** `GET/POST /api/tickets`, `PATCH /api/tickets/:id`
- **Notifications:** `GET /api/notifications`, `PATCH .../read`, `PATCH .../read-all`
- **Reports:** `GET /api/reports/feedback`
- **Feedbacks:** `GET /api/feedbacks` (optional `?eventId=`, `?userId=`), `POST /api/feedbacks`, `GET /api/feedbacks/:id`

## 404 on `/api/feedbacks` (fixed)

The backend did not have feedback routes or a `feedbacks` table. The following were added:

- **Schema:** `feedbacks` table (`id`, `user_id`, `event_id`, `payload` JSONB, `created_at`).
- **Routes:** `GET /api/feedbacks`, `POST /api/feedbacks`, `GET /api/feedbacks/:id` (all behind `verifyToken`).

After pulling these changes, apply the schema (create the new table) and restart the server. If you use `init-db.js`, run it once so it creates `feedbacks`; then restart the API so Admin Support and Event Feedback use the new endpoints.
