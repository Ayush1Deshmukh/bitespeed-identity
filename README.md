# Bitespeed Identity Reconciliation ...

A backend service to reconcile multiple customer contacts into a single "Primary" identity.

## Tech Stack
- **Runtime:** Node.js (v24+)
- **Language:** TypeScript
- **Framework:** Express.js
- **ORM:** Prisma 6
- **Database:** SQLite (Local)

## Logic Overview
- **Primary Contact:** The oldest contact in a linked chain.
- **Secondary Contact:** Any contact created with information that overlaps with an existing primary.
- **Merging:** If an incoming request contains an email from one primary and a phone from another, the newer primary is converted into a secondary of the older one.

## Setup & Running
1. Clone the repo.
2. Install dependencies: `npm install`
3. Run migrations: `npx prisma migrate dev`
4. Start the server: `node --loader ts-node/esm index.ts`

## API Endpoint
**POST** `/identify`
