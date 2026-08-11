# Invoice Desk

A small Node/Express + Postgres invoice API used as a **target application** for [Brieve](https://github.com/mcteer/brieve) demos.

Brieve analyzes this repository, authors HashiCorp Terraform and/or Vault integration changes, and opens a pull request. **You remain the merge authority** — Brieve only proposes.

## What this app does

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/health` | Liveness + DB ping |
| `GET` | `/invoices` | List invoices |
| `POST` | `/invoices` | Create an invoice |
| `GET` | `/invoices/:id` | Fetch one invoice |
| `POST` | `/webhooks/payment` | Mark an invoice paid (HMAC-signed) |
| `POST` | `/invoices/:id/notify` | Send a payment receipt (dev: logs only) |

## Intentional gaps (what Brieve should fill)

This repo is deliberately incomplete for production:

1. **Secrets come from process environment** (`DATABASE_URL`, `WEBHOOK_SECRET`, `SMTP_*`). There is no Vault client, no dynamic database credentials, and no secret reference wiring.
2. **No infrastructure as code.** There is no `infra/` directory and no Terraform. Production AWS shape is described below so an agent has a concrete target.

Do not add stub Terraform or Vault modules here if you want a clean before/after demo — let Brieve open the PR.

## Local run

### Prerequisites

- Docker and Docker Compose
- Optional: Node 20+ if running the app on the host

### Start with Compose

```bash
docker compose up --build
```

This starts Postgres, applies `db/schema.sql`, and serves the API on [http://localhost:3000](http://localhost:3000).

### Curl examples

```bash
# Health
curl -s http://localhost:3000/health

# Create an invoice
curl -s -X POST http://localhost:3000/invoices \
  -H 'content-type: application/json' \
  -d '{"customer_email":"ada@example.com","amount_cents":4200,"currency":"USD"}'

# List
curl -s http://localhost:3000/invoices
```

Mark paid via webhook (signature over the raw JSON body):

```bash
BODY='{"invoice_id":"<UUID_FROM_CREATE>"}'
SIG=$(node -e "const c=require('crypto');const b=process.argv[1];const s=process.argv[2];process.stdout.write('sha256='+c.createHmac('sha256',s).update(b).digest('hex'))" "$BODY" "local-dev-webhook-secret")

curl -s -X POST http://localhost:3000/webhooks/payment \
  -H 'content-type: application/json' \
  -H "X-Webhook-Signature: $SIG" \
  -d "$BODY"

# Send receipt (dev logs the message)
curl -s -X POST http://localhost:3000/invoices/<UUID_FROM_CREATE>/notify
```

### Host-local Node (optional)

Compose does not publish Postgres on the host (avoids clashing with a local Postgres). For host-local Node, temporarily add `ports: ["5433:5432"]` under `db` and point `DATABASE_URL` at `localhost:5433`.

```bash
cp .env.example .env
# edit DATABASE_URL host/port if using a mapped DB
docker compose up -d db
npm install
npm run db:migrate
npm start
```

## Production intent (not implemented)

The intended AWS runtime for demos:

| Component | Role |
|-----------|------|
| VPC + public/private subnets | Network boundary |
| Application Load Balancer | HTTPS entry to the service |
| ECR | Container image registry |
| ECS Fargate service | Runs this Express container |
| RDS PostgreSQL | System of record for invoices |
| Security groups | ALB → ECS → RDS only |
| CloudWatch Logs | Container and ALB access logs |
| Secrets | Database credentials and app secrets (`WEBHOOK_SECRET`, SMTP) sourced from **HashiCorp Vault** (prefer Vault dynamic database credentials for Postgres; KV v2 for static app secrets). Inject at task start or via a short-lived agent/sidecar — not long-lived values in task definitions or git. |

Desired Terraform module sketch (for the agent — do not commit until Brieve authors it):

```
infra/
  versions.tf
  providers.tf
  variables.tf
  networking.tf      # VPC, subnets, routes
  alb.tf
  ecr.tf
  ecs.tf             # cluster, task definition, service
  rds.tf
  security_groups.tf
  outputs.tf
```

Desired Vault integration sketch:

- Authenticate the ECS task with a workload identity (e.g. AWS IAM auth / JWT) — no static Vault token in the image.
- Database: Vault database secrets engine → short-lived role for this app.
- App secrets: KV paths such as `secret/data/invoice-desk/webhook` and `secret/data/invoice-desk/smtp`.
- Application code reads secret **references / leases**, never commits values, never logs secret material.

## Brieve demo prompts

Point Brieve at this repository (`mcteer/brieve-demo`) and try:

**Terraform / AWS**

> Analyze this repository and open a pull request that provisions the AWS infrastructure described in the README (VPC, ALB, ECR, ECS Fargate, RDS Postgres, security groups, CloudWatch) using HashiCorp Terraform. Do not apply. Include variables for environment and region. Do not put secret values in Terraform or the PR body.

**Vault integration**

> Open a pull request that integrates HashiCorp Vault for this app: prefer dynamic database credentials for Postgres, and KV for `WEBHOOK_SECRET` and SMTP credentials. Wire the Express app to obtain credentials at runtime using workload identity. Do not embed secret values in code, config committed to git, or the PR description.

**Combined**

> Analyze Invoice Desk and open a pull request that (1) adds Terraform for the AWS production shape in the README and (2) integrates Vault for database and app secrets as described under Production intent. Keep the human as merge authority; propose only.

## Design notes for agents

- Entrypoint: [`src/index.js`](src/index.js)
- Env loading / fail-fast: [`src/config.js`](src/config.js)
- DB pool from `DATABASE_URL`: [`src/db.js`](src/db.js)
- Webhook HMAC: [`src/services/webhook.js`](src/services/webhook.js)
- Schema: [`db/schema.sql`](db/schema.sql)
- Container: [`Dockerfile`](Dockerfile), local stack: [`docker-compose.yml`](docker-compose.yml)
