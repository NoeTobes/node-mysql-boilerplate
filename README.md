# Node MySQL API

## Overview

This project is a Node.js + TypeScript boilerplate API using MySQL, Sequelize, JWT authentication, refresh tokens, email verification, and password reset support.

## Quick start

1. Install dependencies:
   ```bash
   npm install
   ```
2. Update `config.json` with your MySQL credentials.
3. Start the app in development mode:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:4000/health` to confirm the server is running.

## Tested routes

The app exposes the following routes under `/accounts`:

- `POST /accounts/register`
- `POST /accounts/verify-email`
- `POST /accounts/authenticate`
- `POST /accounts/refresh-token`
- `POST /accounts/revoke-token`
- `POST /accounts/forgot-password`
- `POST /accounts/validate-reset-token`
- `POST /accounts/reset-password`
- `GET /accounts`
- `POST /accounts`
- `GET /accounts/:id`
- `PUT /accounts/:id`
- `DELETE /accounts/:id`

## Example Postman requests

### Register a new account

- Method: `POST`
- URL: `http://localhost:4000/accounts/register`
- Body type: `raw`, `JSON`

```json
{
  "title": "Mr",
  "firstName": "Jason",
  "lastName": "Watmore",
  "email": "jason@example.com",
  "password": "pass123",
  "confirmPassword": "pass123",
  "acceptTerms": true
}
```

### Verify an account

- Method: `POST`
- URL: `http://localhost:4000/accounts/verify-email`
- Body type: `raw`, `JSON`

```json
{
  "token": "<verification-token-from-email>"
}
```

### Authenticate and receive JWT

- Method: `POST`
- URL: `http://localhost:4000/accounts/authenticate`
- Body type: `raw`, `JSON`

```json
{
  "email": "jason@example.com",
  "password": "pass123"
}
```

Response includes `jwtToken` and sets a `refreshToken` cookie.

### Refresh JWT with cookie

- Method: `POST`
- URL: `http://localhost:4000/accounts/refresh-token`

This route uses the `refreshToken` cookie automatically.

### Revoke a refresh token

- Method: `POST`
- URL: `http://localhost:4000/accounts/revoke-token`
- Authorization: Bearer token
- Body type: `raw`, `JSON`

```json
{
  "token": "<refresh-token>"
}
```

### Forgot password

- Method: `POST`
- URL: `http://localhost:4000/accounts/forgot-password`
- Body type: `raw`, `JSON`

```json
{
  "email": "jason@example.com"
}
```

### Validate reset token

- Method: `POST`
- URL: `http://localhost:4000/accounts/validate-reset-token`
- Body type: `raw`, `JSON`

```json
{
  "token": "<reset-token>"
}
```

### Reset password

- Method: `POST`
- URL: `http://localhost:4000/accounts/reset-password`
- Body type: `raw`, `JSON`

```json
{
  "token": "<reset-token>",
  "password": "newPass123",
  "confirmPassword": "newPass123"
}
```

### Get all accounts (Admin only)

- Method: `GET`
- URL: `http://localhost:4000/accounts`
- Authorization: Bearer token

### Get a single account

- Method: `GET`
- URL: `http://localhost:4000/accounts/<id>`
- Authorization: Bearer token

### Update an account

- Method: `PUT`
- URL: `http://localhost:4000/accounts/<id>`
- Authorization: Bearer token
- Body type: `raw`, `JSON`

```json
{
  "firstName": "Jason",
  "lastName": "Watmore"
}
```

### Delete an account

- Method: `DELETE`
- URL: `http://localhost:4000/accounts/<id>`
- Authorization: Bearer token

## Notes

- The first account registered becomes an `Admin`.
- Email verification and password reset currently use the SMTP settings in `config.json`.
- If email does not arrive, check the configured SMTP server and credentials.

## Database verification

From MySQL CLI:

```sql
SHOW DATABASES;
USE node_boilerplate_api;
SHOW TABLES;
```
