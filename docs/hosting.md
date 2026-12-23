# Hosting Bussola

The hosted edition is one Docker image run twice, plus Postgres.

| Service | Start command | Notes |
|---|---|---|
| `app` | `npm start` | Public. Health check `/api/status`. |
| `worker` | `npm run worker` | Private, exactly one. Without it no data is fetched and no alert fires. |
| `postgres` | | 17 or newer, with daily backups. |

Run `npm run db:migrate` before each release goes live. On Railway that is the
app's pre-deploy command.

## Variables

Both services need the same set.

| Variable | Value |
|---|---|
| `BUSSOLA_EDITION` | `cloud` |
| `DATABASE_URL` | the private connection string |
| `BETTER_AUTH_URL` | the public address, `https://usebussola.app` |
| `BETTER_AUTH_SECRET` | `openssl rand -hex 32` |
| `BUSSOLA_ENCRYPTION_KEY` | `openssl rand -hex 32` |
| `BUSSOLA_EMAIL_FROM`, `BUSSOLA_RESEND_API_KEY` | a sender on a verified domain |
| `BUSSOLA_ERROR_WEBHOOK` | a Slack or Discord webhook |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | from the Stripe dashboard |
| `STRIPE_PRICE_SOLO_MONTHLY`, `STRIPE_PRICE_SOLO_YEARLY` | 12 € and 108 € |

Keep a copy of `BUSSOLA_ENCRYPTION_KEY` away from the server and its backups.
Without it every stored credential is lost; together with a database backup it
opens all of them.

Do not open signup before email works. Without it addresses are not confirmed
and a forgotten password cannot be reset.

## Stripe

Add a webhook to `/api/billing/webhook` for `checkout.session.completed` and
`customer.subscription.created`, `.updated` and `.deleted`. Switch on
cancellation in the customer portal. Leave the Team prices unset.

## Before opening

With Stripe in test mode: sign up, confirm the address, connect a source, wait
for its first numbers, reset the password, buy Solo, cancel it in the portal,
delete the account. The customer must be gone from Stripe afterwards.

Then restore a backup into an empty database once and sign in against it.
