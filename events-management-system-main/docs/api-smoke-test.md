# API Smoke Test (5-minute checklist)

## Prerequisites
- Start app: `npm run dev`
- Base URL: `http://localhost:3000`
- Have at least one event in DB for registration/ticket checks.

## 1) Auth
1. Register
- `POST /api/auth/register`
- Body:
```json
{
  "name": "Smoke User",
  "email": "smoke.user@example.com",
  "password": "123456"
}
```
- Expect: `201`, `success: true`

2. Login
- `POST /api/auth/login`
- Body:
```json
{
  "email": "smoke.user@example.com",
  "password": "123456"
}
```
- Expect: `200`, `token` returned

3. Me
- `GET /api/auth/me`
- Header: `Authorization: Bearer <token>`
- Expect: `200`, user profile object

4. Logout
- `POST /api/auth/logout`
- Expect: `200`, `success: true`

## 2) Events
1. List/search events
- `GET /api/events`
- `GET /api/events?category=Technology`
- Expect: `200`, `success: true`

2. Event by id
- `GET /api/events/{eventId}`
- Expect: `200` when exists, `404` when not

3. Event details + tickets
- `GET /api/events/{eventId}/details`
- `GET /api/events/{eventId}/tickets`
- Expect: `200`

4. Extra endpoints
- `GET /api/events/upcoming`
- `GET /api/events/category-stats`
- `GET /api/events/search?q=test`
- Expect: `200`

## 3) Registrations
1. Check registration
- `GET /api/registrations/check?eventId={eventId}`
- Header: `Authorization: Bearer <token>`
- Expect: `200`, `isRegistered`

2. Create registration
- `POST /api/registrations`
- Header: `Authorization: Bearer <token>`
- Body:
```json
{
  "eventId": "1",
  "ticketType": "Regular",
  "quantity": 1,
  "seats": [],
  "unitPrice": 50,
  "totalAmount": 50,
  "paymentMethod": "visa",
  "paymentInfo": {}
}
```
- Expect: `201`, `success: true`

3. List registrations
- `GET /api/registrations`
- Header: `Authorization: Bearer <token>`
- Expect: `200`, array in `data`

4. Delete registration
- `DELETE /api/registrations/{registrationId}`
- Header: `Authorization: Bearer <token>`
- Expect: `200`

## 4) Reports
1. Create report
- `POST /api/reports`
- Body:
```json
{
  "name": "Smoke Reporter",
  "email": "reporter@example.com",
  "issueType": "bug",
  "description": "Smoke test report"
}
```
- Expect: `201`, `success: true`

2. List reports (admin)
- `GET /api/reports`
- Header: `Authorization: Bearer <admin_token>`
- Expect: `200`

## 5) Health checks
- `GET /api/queries?type=upcoming-events`
- `GET /api/queries?type=event-status-count`
- `POST /api/events/sql` with `{ "action": "health" }`
- Expect: `200`

## Notes
- A warning about MongoDB connection during `npm run build` can appear if MongoDB is not running locally; this is unrelated to SQL-backed API routes.
