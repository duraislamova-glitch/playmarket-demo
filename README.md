# Playmarket Fan Server

A starter backend for an **original demo marketplace**. It is not affiliated with Playerok and does not process real payments.

## Run locally
- Install Node.js 18 or newer.
- Run `npm install`.
- Set the environment variable `ADMIN_PASSWORD` to a strong, unique secret.
- Run `npm start`.
- Open `/api/health` to check the service.

## Deploy
Create a Node web service from this repository. Build command: `npm install`. Start command: `npm start`. Add `ADMIN_PASSWORD` as an environment variable in the host dashboard.

## API
- `GET /api/health`
- `GET /api/state`
- `POST /api/admin/login` with `{ "password": "..." }`
- `POST /api/admin/balance` with `Authorization: Bearer <token>` and `{ "profile": "buyer", "amount": 123 }`
- `POST /api/listings` with `{ "title": "...", "description": "...", "price": 123 }`
- `POST /api/orders` with `{ "listingId": "..." }`
- `POST /api/orders/:id/accept`
- `POST /api/orders/:id/markTransfer`
- `POST /api/orders/:id/confirmReceipt`
- `POST /api/orders/:id/cancel`
- `POST /api/messages` with `{ "sender": "visitor", "text": "..." }`

## Important limitations
This is only a backend starter, not a complete website. It has no proper user authentication, and the order action endpoints are for a controlled demo only. Do not use it for real account trading, credentials, or real money. Data is stored in `data.json`; some hosts may erase local files on restart unless persistent storage is configured.
