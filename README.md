# TenantFlow 🚀  https://tenantflow-multi.netlify.app/
> **Multi-Tenant Cloud Orchestrator & Saga Workflow Engine written in Pure Go & Temporal SDK**

[![Go Version](https://img.shields.io/badge/Go-1.22-00ADD8?style=flat&logo=go)](https://golang.org)
[![Temporal](https://img.shields.io/badge/Temporal-SDK-black?style=flat&logo=temporal)](https://temporal.io)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?style=flat&logo=postgresql)](https://postgresql.org)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=flat&logo=docker)](https://docker.com)
[![GitHub Repository](https://img.shields.io/badge/GitHub-brndrydv%2FTenantflow-181717?style=flat&logo=github)](https://github.com/brndrydv/Tenantflow)

---

## 🌟 Overview

**TenantFlow** is an enterprise-grade, distributed multi-tenant lifecycle management platform. It coordinates complex tenant provisioning, isolated database creation, network bridge allocation, container deployment, routing, and automated rollback compensations using the **Go Temporal SDK** and **Saga Pattern**.

- **Repository**: [https://github.com/brndrydv/Tenantflow](https://github.com/brndrydv/Tenantflow)
- **Author / Maintainer**: [brndrydv](https://github.com/brndrydv)

---

## 🏗️ Architecture

```
                                  +-------------------+
                                  |  tenantctl CLI    |
                                  |  (cmd/ctl/main)   |
                                  +---------+---------+
                                            | HTTP
                                            v
+------------------+             +----------+----------+             +--------------------+
|                  |   HTTP      |                     |   gRPC      |                    |
|   Web UI         +------------>+   Go REST API       +------------>+  Temporal Cluster  |
|   (React/Tailwind|             |   (cmd/api/main.go) |             |  (localhost:7233)  |
|                  |             +----------+----------+             +---------+----------+
+------------------+                        |                                  |
                                            | SQL                              | Poll Tasks
                                            v                                  v
                                 +----------+----------+             +---------+----------+
                                 |  PostgreSQL Cluster |             |  Go Temporal Worker|
                                 |  (Tenants & Audit)  |             | (cmd/worker/main)  |
                                 +---------------------+             +---------+----------+
                                                                               |
                                                                               | Docker API
                                                                               v
                                                                     +---------+----------+
                                                                     | Tenant Containers  |
                                                                     | & Bridge Networks  |
                                                                     +--------------------+
```

---

## 📦 Project Structure

```
.
├── cmd/
│   ├── api/main.go           # Go REST API Server Entrypoint (gorilla/mux, slog)
│   ├── worker/main.go        # Go Temporal Worker Daemon (Workflows & Activities)
│   └── ctl/main.go           # tenantctl Go CLI Tool (list, provision, status, suspend)
├── internal/
│   ├── activities/           # Temporal Activities (Provisioning & Deprovisioning)
│   ├── cloud/                # Cloud Infrastructure Providers (Docker, Postgres)
│   ├── config/               # Environment Configuration Loader
│   ├── database/             # PostgreSQL Connection Pool & Transactions
│   ├── handler/              # HTTP Handlers (Tenants, Health, Slog Middleware)
│   ├── logger/               # Structured slog JSON Logger
│   ├── middleware/           # HTTP Request Logger, CORS, Recovery
│   ├── model/                # Tenant, Audit, and Workflow Data Models
│   ├── repository/           # PostgreSQL DB CRUD Repositories
│   ├── router/               # Gorilla Mux Route Definitions
│   ├── temporal/             # Temporal Client Dialing & Connection Pool
│   └── workflow/             # Saga Workflow Definitions & LIFO Rollbacks
├── Dockerfile.api            # Multi-stage Dockerfile for Go API Server
├── Dockerfile.worker         # Multi-stage Dockerfile for Go Temporal Worker
├── docker-compose.yml        # Full-stack composition (API, Worker, Postgres, Temporal)
├── Makefile                  # Build, Test, and Run automation
└── go.mod                    # Go 1.22 Dependencies
```

---

## ⚡ Quickstart

### 1. Clone the Repository
```bash
git clone https://github.com/brndrydv/Tenantflow.git
cd Tenantflow
```

### 2. Start Full Stack with Docker Compose
```bash
docker-compose up -d
```

### 3. Run with Pure Go (Local Development)
```bash
# Build all binaries (API, Worker, CLI)
make build

# Start the Go API Server
make run-api

# In another terminal, start the Temporal Worker
make run-worker

# Use the Go CLI
go run cmd/ctl/main.go list
```

---

## 🛠️ CLI Tool (`tenantctl`)

```bash
# List all tenants
go run cmd/ctl/main.go list

# Provision a new tenant
go run cmd/ctl/main.go provision --name "Acme Global" --slug "acme" --tier "pro" --db-iso "schema"

# Check tenant status
go run cmd/ctl/main.go status tnt-1

# Suspend a tenant
go run cmd/ctl/main.go suspend tnt-1

# Deprovision tenant with automatic database snapshot
go run cmd/ctl/main.go deprovision tnt-1
```

---

## 📜 License & Author

- Created by **brndrydv**
- Repository: [https://github.com/brndrydv/Tenantflow](https://github.com/brndrydv/Tenantflow)
