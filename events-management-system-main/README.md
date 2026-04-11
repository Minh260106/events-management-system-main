# Event Management System

Event Management System built with Next.js and SQL Server.

## Prerequisites

- Node.js 18+
- SQL Server (local or remote)
- Optional: MongoDB for report/user helper scripts

## Environment

Create/update `.env.local` with the following values:

```env
DB_SERVER=localhost
DB_INSTANCE=SQLEXPRESS
DB_NAME=EventManagementDB
DB_USER=sa
DB_PASSWORD=Minh26012006
MONGODB_URI=mongodb://localhost:27017/event-management
JWT_SECRET=your-super-secret-jwt-key-change-in-production
```

## Install And Run

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Useful Scripts

- `node scripts/testConnection.js`: test SQL Server connectivity with multiple connection modes.
- `node scripts/checkTables.js`: inspect current SQL Server tables/columns.
- `node scripts/seedSQL.js`: seed SQL sample data.
- `node scripts/createAdminUser.js`: create/update admin and demo user in SQL.
- `node scripts/seedUsers.js`: seed demo users in MongoDB.
