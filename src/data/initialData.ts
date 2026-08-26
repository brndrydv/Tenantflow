import { Tenant, WorkflowInstance, AuditEvent, ContainerInfo, SystemMetrics, TechComponent } from '../types/tenantflow';

export const INITIAL_TENANTS: Tenant[] = [
  {
    id: 'tnt-9021-acme',
    name: 'Acme Global Corporation',
    slug: 'acme-corp',
    tier: 'enterprise',
    status: 'active',
    provider: 'docker',
    region: 'us-east-1',
    dbHost: 'pg-cluster-01.internal:5432',
    dbName: 'tenant_acme_corp_prod',
    dbIsolation: 'dedicated_db',
    appUrl: 'https://acme-corp.tenantflow.app',
    customDomain: 'app.acmeglobal.com',
    containerReplicas: 3,
    cpuLimit: '4.0 vCPU',
    memoryLimit: '8.0 GB',
    storageLimit: '100 GB SSD',
    cpuUsagePercent: 34,
    memoryUsagePercent: 48,
    activeWorkflowsCount: 0,
    envVars: {
      NODE_ENV: 'production',
      TENANT_KEY: 'tf_live_9a2b8c9d0e1f',
      REDIS_CACHE_URL: 'redis://cache-internal:6379/1',
      ENABLE_ADVANCED_ANALYTICS: 'true',
    },
    createdAt: '2026-08-20T10:14:22Z',
    updatedAt: '2026-08-24T18:30:00Z',
    metadata: {
      adminEmail: 'cloud-ops@acmeglobal.com',
      organization: 'Acme Enterprise Holdings',
      billingRef: 'INV-2026-8842',
      lastWorkflowId: 'wf-prov-acme-7721',
    },
  },
  {
    id: 'tnt-4412-nova',
    name: 'NovaScale AI Systems',
    slug: 'novascale-ai',
    tier: 'pro',
    status: 'active',
    provider: 'aws',
    region: 'eu-west-1',
    dbHost: 'rds-eu-west-1.tenantflow.internal:5432',
    dbName: 'tenant_novascale_ai_prod',
    dbIsolation: 'dedicated_db',
    appUrl: 'https://novascale-ai.tenantflow.app',
    customDomain: 'console.novascale.io',
    containerReplicas: 2,
    cpuLimit: '2.0 vCPU',
    memoryLimit: '4.0 GB',
    storageLimit: '50 GB NVMe',
    cpuUsagePercent: 62,
    memoryUsagePercent: 71,
    activeWorkflowsCount: 0,
    envVars: {
      NODE_ENV: 'production',
      AI_ENGINE_MODEL: 'gemini-3.7-flash',
      VECTOR_DB_URL: 'https://vector-novascale.internal',
    },
    createdAt: '2026-08-22T08:45:10Z',
    updatedAt: '2026-08-23T14:12:00Z',
    metadata: {
      adminEmail: 'devops@novascale.io',
      organization: 'NovaScale Lab Ltd',
      billingRef: 'INV-2026-9012',
    },
  },
  {
    id: 'tnt-7823-finv',
    name: 'FinVanguard Securities',
    slug: 'finvanguard',
    tier: 'enterprise',
    status: 'active',
    provider: 'gcp',
    region: 'us-central1',
    dbHost: 'cloudsql-us-central1.internal:5432',
    dbName: 'tenant_finvanguard_sec',
    dbIsolation: 'dedicated_db',
    appUrl: 'https://finvanguard.tenantflow.app',
    customDomain: 'trading.finvanguard.com',
    containerReplicas: 4,
    cpuLimit: '8.0 vCPU',
    memoryLimit: '16.0 GB',
    storageLimit: '250 GB High-IOPS',
    cpuUsagePercent: 41,
    memoryUsagePercent: 55,
    activeWorkflowsCount: 0,
    envVars: {
      ENCRYPTION_STANDARD: 'AES-256-GCM',
      AUDIT_STRICT_MODE: 'enabled',
      MFA_REQUIRED: 'true',
    },
    createdAt: '2026-08-23T12:00:00Z',
    updatedAt: '2026-08-24T19:00:00Z',
    metadata: {
      adminEmail: 'sec-ops@finvanguard.com',
      organization: 'FinVanguard Group LLC',
      billingRef: 'INV-2026-9150',
    },
  },
  {
    id: 'tnt-3390-hlth',
    name: 'HealthPulse Telemedicine',
    slug: 'healthpulse',
    tier: 'starter',
    status: 'suspended',
    provider: 'docker',
    region: 'docker-local',
    dbHost: 'pg-shared-01.internal:5432',
    dbName: 'tenant_healthpulse_schema',
    dbIsolation: 'shared_schema',
    appUrl: 'https://healthpulse.tenantflow.app',
    containerReplicas: 0,
    cpuLimit: '1.0 vCPU',
    memoryLimit: '2.0 GB',
    storageLimit: '20 GB',
    cpuUsagePercent: 0,
    memoryUsagePercent: 0,
    activeWorkflowsCount: 0,
    envVars: {
      NODE_ENV: 'staging',
      LOG_LEVEL: 'warn',
    },
    createdAt: '2026-08-21T16:20:00Z',
    updatedAt: '2026-08-24T11:05:00Z',
    metadata: {
      adminEmail: 'admin@healthpulse.care',
      organization: 'HealthPulse Inc',
      failureReason: 'Billing subscription paused by tenant admin',
    },
  },
  {
    id: 'tnt-1102-devp',
    name: 'DevPulse Analytics',
    slug: 'devpulse',
    tier: 'free',
    status: 'active',
    provider: 'docker',
    region: 'docker-local',
    dbHost: 'pg-shared-01.internal:5432',
    dbName: 'tenant_devpulse_schema',
    dbIsolation: 'shared_schema',
    appUrl: 'https://devpulse.tenantflow.app',
    containerReplicas: 1,
    cpuLimit: '0.5 vCPU',
    memoryLimit: '1.0 GB',
    storageLimit: '5 GB',
    cpuUsagePercent: 18,
    memoryUsagePercent: 29,
    activeWorkflowsCount: 0,
    envVars: {
      NODE_ENV: 'development',
      DEBUG_METRICS: 'true',
    },
    createdAt: '2026-08-24T06:10:00Z',
    updatedAt: '2026-08-24T06:15:00Z',
    metadata: {
      adminEmail: 'support@devpulse.io',
      organization: 'DevPulse Open Beta',
    },
  },
];

export const INITIAL_WORKFLOWS: WorkflowInstance[] = [
  {
    id: 'wf-prov-acme-7721',
    runId: 'rn-88210-91a',
    tenantId: 'tnt-9021-acme',
    tenantName: 'Acme Global Corporation',
    tenantSlug: 'acme-corp',
    workflowType: 'TenantProvisioningWorkflow',
    status: 'COMPLETED',
    taskQueue: 'tenantflow-task-queue',
    startedAt: '2026-08-20T10:14:22Z',
    completedAt: '2026-08-20T10:14:38Z',
    durationMs: 16400,
    currentStepIndex: 5,
    inputPayload: {
      tenant_id: 'tnt-9021-acme',
      slug: 'acme-corp',
      tier: 'enterprise',
      provider: 'docker',
      db_isolation: 'dedicated_db',
    },
    outputPayload: {
      provisioned: true,
      app_url: 'https://acme-corp.tenantflow.app',
      db_assigned: 'pg-cluster-01.internal:5432/tenant_acme_corp_prod',
      containers_healthy: 3,
    },
    executionLogs: [
      '[INFO] [TemporalWorker] Received TenantProvisioningWorkflow for tenant=acme-corp',
      '[INFO] [Activity:ValidateQuota] Quota verified for tier enterprise (4 vCPU, 8GB RAM)',
      '[INFO] [Activity:AllocateNetwork] Bridge network tf-net-acme-corp created (subnet 172.24.10.0/24)',
      '[INFO] [Activity:CreateDatabase] Postgres database tenant_acme_corp_prod created & migrated',
      '[INFO] [Activity:DeployServices] 3 container replicas spawned on isolated network',
      '[INFO] [Activity:ConfigureRouting] Ingress proxy routed traffic to http://172.24.10.2:3000',
      '[INFO] [Activity:HealthSmokeCheck] GET /health returned HTTP 200 OK (latency: 12ms)',
      '[INFO] [Workflow] Tenant marked ACTIVE. Audit event logged. Workflow completed successfully.',
    ],
    steps: [
      {
        id: 'step-1',
        activityName: 'ValidateQuotaActivity',
        description: 'Verify system resources & tier quota limits',
        status: 'COMPLETED',
        startedAt: '2026-08-20T10:14:22Z',
        completedAt: '2026-08-20T10:14:23Z',
        durationMs: 820,
        retryCount: 0,
        maxRetries: 3,
      },
      {
        id: 'step-2',
        activityName: 'AllocateNetworkActivity',
        description: 'Create isolated Docker bridge / VPC Subnet',
        status: 'COMPLETED',
        startedAt: '2026-08-20T10:14:23Z',
        completedAt: '2026-08-20T10:14:26Z',
        durationMs: 2400,
        retryCount: 0,
        maxRetries: 3,
        compensationActivity: 'ReleaseNetworkActivity',
      },
      {
        id: 'step-3',
        activityName: 'CreateDatabaseActivity',
        description: 'Provision dedicated Postgres database & run schema migrations',
        status: 'COMPLETED',
        startedAt: '2026-08-20T10:14:26Z',
        completedAt: '2026-08-20T10:14:31Z',
        durationMs: 5100,
        retryCount: 0,
        maxRetries: 3,
        compensationActivity: 'DropDatabaseActivity',
      },
      {
        id: 'step-4',
        activityName: 'DeployServicesActivity',
        description: 'Launch application containers with environment variables',
        status: 'COMPLETED',
        startedAt: '2026-08-20T10:14:31Z',
        completedAt: '2026-08-20T10:14:35Z',
        durationMs: 4200,
        retryCount: 0,
        maxRetries: 3,
        compensationActivity: 'TerminateContainersActivity',
      },
      {
        id: 'step-5',
        activityName: 'ConfigureRoutingActivity',
        description: 'Bind reverse-proxy ingress routes & SSL certificates',
        status: 'COMPLETED',
        startedAt: '2026-08-20T10:14:35Z',
        completedAt: '2026-08-20T10:14:37Z',
        durationMs: 1900,
        retryCount: 0,
        maxRetries: 3,
      },
      {
        id: 'step-6',
        activityName: 'HealthSmokeCheckActivity',
        description: 'Execute HTTP health check probe and record audit event',
        status: 'COMPLETED',
        startedAt: '2026-08-20T10:14:37Z',
        completedAt: '2026-08-20T10:14:38Z',
        durationMs: 980,
        retryCount: 0,
        maxRetries: 5,
      },
    ],
  },
];

export const INITIAL_AUDIT_EVENTS: AuditEvent[] = [
  {
    id: 'aud-8891',
    tenantId: 'tnt-9021-acme',
    tenantName: 'Acme Global Corporation',
    workflowId: 'wf-prov-acme-7721',
    eventType: 'tenant.activated',
    actor: 'temporal-worker-1',
    severity: 'success',
    timestamp: '2026-08-20T10:14:38Z',
    details: {
      status: 'active',
      app_url: 'https://acme-corp.tenantflow.app',
      tier: 'enterprise',
      duration_seconds: 16.4,
    },
  },
  {
    id: 'aud-8890',
    tenantId: 'tnt-9021-acme',
    tenantName: 'Acme Global Corporation',
    workflowId: 'wf-prov-acme-7721',
    eventType: 'tenant.services_deployed',
    actor: 'temporal-worker-1',
    severity: 'info',
    timestamp: '2026-08-20T10:14:35Z',
    details: {
      replicas: 3,
      image: 'tenantflow/app-runner:v2.4.0',
      network: 'tf-net-acme-corp',
    },
  },
  {
    id: 'aud-8889',
    tenantId: 'tnt-9021-acme',
    tenantName: 'Acme Global Corporation',
    workflowId: 'wf-prov-acme-7721',
    eventType: 'tenant.database_provisioned',
    actor: 'temporal-worker-1',
    severity: 'info',
    timestamp: '2026-08-20T10:14:31Z',
    details: {
      database_name: 'tenant_acme_corp_prod',
      isolation: 'dedicated_db',
      migrations_applied: 4,
    },
  },
  {
    id: 'aud-8888',
    tenantId: 'tnt-9021-acme',
    tenantName: 'Acme Global Corporation',
    workflowId: 'wf-prov-acme-7721',
    eventType: 'tenant.created',
    actor: 'api-gateway',
    severity: 'info',
    timestamp: '2026-08-20T10:14:22Z',
    details: {
      requested_by: 'admin@tenantflow.io',
      tier: 'enterprise',
      region: 'us-east-1',
    },
  },
  {
    id: 'aud-7712',
    tenantId: 'tnt-3390-hlth',
    tenantName: 'HealthPulse Telemedicine',
    eventType: 'tenant.suspended',
    actor: 'admin@tenantflow.io',
    severity: 'warn',
    timestamp: '2026-08-24T11:05:00Z',
    details: {
      reason: 'Billing cycle grace period exceeded',
      traffic_drained: true,
      containers_scaled_to: 0,
    },
  },
];

export const INITIAL_CONTAINERS: ContainerInfo[] = [
  {
    id: 'c-acme-01',
    name: 'tf-acme-corp-app-1',
    tenantId: 'tnt-9021-acme',
    image: 'tenantflow/app-runner:v2.4.0',
    status: 'running',
    portBindings: '0.0.0.0:18080->3000/tcp',
    cpuPercent: 12.4,
    memoryMb: 412,
    uptime: '4 days 12 hours',
    network: 'tf-net-acme-corp',
    ipAddress: '172.24.10.2',
  },
  {
    id: 'c-acme-02',
    name: 'tf-acme-corp-app-2',
    tenantId: 'tnt-9021-acme',
    image: 'tenantflow/app-runner:v2.4.0',
    status: 'running',
    portBindings: '0.0.0.0:18081->3000/tcp',
    cpuPercent: 11.8,
    memoryMb: 398,
    uptime: '4 days 12 hours',
    network: 'tf-net-acme-corp',
    ipAddress: '172.24.10.3',
  },
  {
    id: 'c-acme-03',
    name: 'tf-acme-corp-app-3',
    tenantId: 'tnt-9021-acme',
    image: 'tenantflow/app-runner:v2.4.0',
    status: 'running',
    portBindings: '0.0.0.0:18082->3000/tcp',
    cpuPercent: 9.6,
    memoryMb: 375,
    uptime: '4 days 12 hours',
    network: 'tf-net-acme-corp',
    ipAddress: '172.24.10.4',
  },
  {
    id: 'c-nova-01',
    name: 'tf-novascale-ai-app-1',
    tenantId: 'tnt-4412-nova',
    image: 'tenantflow/app-runner:v2.4.0',
    status: 'running',
    portBindings: '0.0.0.0:18090->3000/tcp',
    cpuPercent: 32.1,
    memoryMb: 850,
    uptime: '2 days 6 hours',
    network: 'tf-net-novascale-ai',
    ipAddress: '172.24.11.2',
  },
  {
    id: 'c-finv-01',
    name: 'tf-finvanguard-app-1',
    tenantId: 'tnt-7823-finv',
    image: 'tenantflow/app-runner:v2.4.0',
    status: 'running',
    portBindings: '0.0.0.0:18100->3000/tcp',
    cpuPercent: 21.0,
    memoryMb: 1120,
    uptime: '1 day 4 hours',
    network: 'tf-net-finvanguard',
    ipAddress: '172.24.12.2',
  },
  {
    id: 'c-devp-01',
    name: 'tf-devpulse-app-1',
    tenantId: 'tnt-1102-devp',
    image: 'tenantflow/app-runner:v2.4.0',
    status: 'running',
    portBindings: '0.0.0.0:18110->3000/tcp',
    cpuPercent: 6.2,
    memoryMb: 210,
    uptime: '18 hours',
    network: 'tf-net-devpulse',
    ipAddress: '172.24.13.2',
  },
];

export const INITIAL_SYSTEM_METRICS: SystemMetrics = {
  totalTenants: 5,
  activeTenants: 4,
  provisioningTenants: 0,
  suspendedTenants: 1,
  failedTenants: 0,
  activeTemporalWorkers: 4,
  queuedTasks: 0,
  completedWorkflows24h: 18,
  avgWorkflowDurationSec: 14.8,
  postgresConnections: {
    active: 14,
    idle: 26,
    max: 100,
  },
};

export const TECH_STACK_DETAILS: TechComponent[] = [
  {
    category: 'Workflow Orchestration',
    name: 'Temporal Go SDK (go.temporal.io/sdk)',
    tech: 'Temporal Engine v1.23+ & Temporal Worker',
    roleInProject: 'Executes resilient, long-running tenant lifecycle workflows (Provision, Deprovision, Upgrade, Suspend) with activity retries and automatic compensation/Saga rollbacks.',
    filePath: 'internal/workflow/provision.go & internal/worker/worker.go',
    keyFeatures: [
      'Resilient stateful workflows that survive crashes & network partitions',
      'Activity retry policies with exponential backoff',
      'Saga rollback pattern on provisioning failures (deletes DB/Network if containers fail)',
      'Temporal Task Queue "tenantflow-task-queue" listener',
    ],
    codeSnippet: `// internal/workflow/provision.go
func TenantProvisioningWorkflow(ctx workflow.Context, input ProvisionTenantInput) (*ProvisionResult, error) {
    logger := workflow.GetLogger(ctx)
    logger.Info("Starting tenant provisioning workflow", "tenant_id", input.TenantID)

    // Activity options with retry policy
    ao := workflow.ActivityOptions{
        StartToCloseTimeout: 5 * time.Minute,
        RetryPolicy: &temporal.RetryPolicy{
            InitialInterval:    time.Second,
            BackoffCoefficient: 2.0,
            MaximumAttempts:    5,
        },
    }
    ctx = workflow.WithActivityOptions(ctx, ao)

    // Step 1: Allocate isolated network
    var netOutput NetworkOutput
    err := workflow.ExecuteActivity(ctx, activities.AllocateNetwork, input).Get(ctx, &netOutput)
    if err != nil {
        return nil, err
    }

    // Step 2: Provision Postgres Database & Schemas
    var dbOutput DatabaseOutput
    err = workflow.ExecuteActivity(ctx, activities.CreateDatabase, input).Get(ctx, &dbOutput)
    if err != nil {
        // Trigger Saga compensation
        _ = workflow.ExecuteActivity(ctx, activities.ReleaseNetwork, netOutput).Get(ctx, nil)
        return nil, err
    }

    return &ProvisionResult{Success: true}, nil
}`,
  },
  {
    category: 'Backend REST API',
    name: 'Go HTTP Server & Router',
    tech: 'Go 1.22+ Standard Library / Chi / Gorilla Mux',
    roleInProject: 'Exposes clean RESTful endpoints for tenant CRUD, workflow dispatching, health probes, and audit trail inspection.',
    filePath: 'cmd/api/main.go & internal/handler/tenant.go',
    keyFeatures: [
      'POST /api/v1/tenants (Creates tenant and triggers Temporal workflow)',
      'GET /api/v1/tenants & GET /api/v1/tenants/:id',
      'POST /api/v1/tenants/:id/suspend & POST /api/v1/tenants/:id/resume',
      'DELETE /api/v1/tenants/:id (Launches deprovisioning workflow)',
      'GET /api/v1/status (Health check with DB connection pool metrics)',
    ],
    codeSnippet: `// internal/handler/tenant.go
func (h *TenantHandler) CreateTenant(w http.ResponseWriter, r *http.Request) {
    var req CreateTenantRequest
    if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
        respond.Error(w, http.StatusBadRequest, "Invalid request payload")
        return
    }

    // Insert pending tenant record in PostgreSQL
    tenant, err := h.repo.CreateTenant(r.Context(), req)
    if err != nil {
        respond.Error(w, http.StatusInternalServerError, "Failed to persist tenant")
        return
    }

    // Dispatch asynchronous Temporal workflow
    workflowRun, err := h.temporalClient.ExecuteWorkflow(r.Context(), client.StartWorkflowOptions{
        ID:        fmt.Sprintf("wf-prov-%s", tenant.Slug),
        TaskQueue: "tenantflow-task-queue",
    }, workflow.TenantProvisioningWorkflow, tenant)

    respond.JSON(w, http.StatusAccepted, map[string]interface{}{
        "tenant":      tenant,
        "workflow_id": workflowRun.GetID(),
        "run_id":      workflowRun.GetRunID(),
    })
}`,
  },
  {
    category: 'Cloud Provider Layer',
    name: 'Cloud Infrastructure Engine',
    tech: 'Docker API SDK / Cloud Provider Interface',
    roleInProject: 'Abstracts infrastructure management across Docker containers, bridge networks, volumes, AWS VPCs, and GCP Cloud SQL.',
    filePath: 'internal/cloud/docker.go & internal/cloud/provider.go',
    keyFeatures: [
      'Dynamic creation of isolated bridge networks (172.x.x.x)',
      'Spinning up container replicas with CPU & Memory quota limits',
      'Port binding and ingress proxy configuration',
      'Volume lifecycle management and data wiping on deprovisioning',
    ],
    codeSnippet: `// internal/cloud/docker.go
type CloudProvider interface {
    CreateNetwork(ctx context.Context, name string) (string, error)
    DeployContainer(ctx context.Context, spec ContainerSpec) (string, error)
    TerminateContainer(ctx context.Context, containerID string) error
    DeleteNetwork(ctx context.Context, networkID string) error
}

func (p *DockerProvider) CreateNetwork(ctx context.Context, name string) (string, error) {
    resp, err := p.client.NetworkCreate(ctx, name, types.NetworkCreate{
        Driver: "bridge",
        CheckDuplicate: true,
    })
    return resp.ID, err
}`,
  },
  {
    category: 'Database & Migrations',
    name: 'PostgreSQL Relational Storage',
    tech: 'PostgreSQL 16 + Golang SQL Migrations',
    roleInProject: 'Stores persistent tenant metadata, workflow executions, and compliance audit trail with transactional safety.',
    filePath: 'internal/database/migrations/*.sql',
    keyFeatures: [
      '0001_tenants.sql: Tenants table with tier, status, slug, and resource specs',
      '0002_audit_events.sql: Immutable audit log for all system activities',
      '0003_workflow_instances.sql: Temporal workflow run history and statuses',
      '0004_add_audit_workflow_id.sql: Schema indexing & foreign key references',
    ],
    codeSnippet: `-- internal/database/migrations/0001_tenants.sql
CREATE TABLE tenants (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(64) UNIQUE NOT NULL,
    tier VARCHAR(32) NOT NULL DEFAULT 'starter',
    status VARCHAR(32) NOT NULL DEFAULT 'pending',
    provider VARCHAR(32) NOT NULL DEFAULT 'docker',
    region VARCHAR(64) NOT NULL DEFAULT 'us-east-1',
    db_host VARCHAR(255),
    db_name VARCHAR(128),
    app_url VARCHAR(255),
    custom_domain VARCHAR(255),
    container_replicas INT NOT NULL DEFAULT 1,
    cpu_limit VARCHAR(32) DEFAULT '1.0 vCPU',
    memory_limit VARCHAR(32) DEFAULT '2.0 GB',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    metadata JSONB DEFAULT '{}'::jsonb
);

CREATE INDEX idx_tenants_status ON tenants(status);
CREATE INDEX idx_tenants_slug ON tenants(slug);`,
  },
  {
    category: 'Observability & Logging',
    name: 'Structured JSON Logger & Middleware',
    tech: 'Go slog / Zap / Custom HTTP Logger',
    roleInProject: 'Provides high-throughput structured logging, correlation IDs, latency measurement, and audit event dispatching.',
    filePath: 'internal/logger/logger.go & internal/middleware/request_logger.go',
    keyFeatures: [
      'Structured JSON output with timestamp, level, caller, and tenant context',
      'HTTP Request Logger middleware with request_id, status_code, and response_time_ms',
      'Granular audit events persisted to Postgres audit_events table',
    ],
    codeSnippet: `// internal/middleware/request_logger.go
func RequestLogger(next http.Handler) http.Handler {
    return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        start := time.Now()
        reqID := uuid.New().String()
        
        ww := &responseWriterWrapper{ResponseWriter: w, statusCode: http.StatusOK}
        r = r.WithContext(context.WithValue(r.Context(), "request_id", reqID))
        
        next.ServeHTTP(ww, r)
        
        logger.Info("HTTP Request Completed",
            "method", r.Method,
            "path", r.URL.Path,
            "status", ww.statusCode,
            "duration_ms", time.Since(start).Milliseconds(),
            "request_id", reqID,
        )
    })
}`,
  },
  {
    category: 'Deployment & Orchestration',
    name: 'Docker Compose & Dynamic Config',
    tech: 'Docker Compose + Temporal Server + PostgreSQL Service',
    roleInProject: 'Bootstraps the entire local developer and production stack including Temporal cluster, PostgreSQL, Admin Web UI, and API workers.',
    filePath: 'docker-compose.yml & deploy/temporal/dynamicconfig/development-sql.yml',
    keyFeatures: [
      'Multi-container composition (Temporal Server, PostgreSQL, Temporal Web UI, API Service, Worker Daemon)',
      'Dynamic config for Temporal SQL persistence and namespace auto-creation',
      'Automated database seeding and initialization scripts',
    ],
    codeSnippet: `# docker-compose.yml
version: '3.8'
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: tenantflow
      POSTGRES_PASSWORD: secretpassword
      POSTGRES_DB: tenantflow_dev
    ports:
      - "5432:5432"

  temporal:
    image: temporalio/auto-setup:1.23.0
    environment:
      - DB=postgres
      - DB_PORT=5432
      - POSTGRES_USER=tenantflow
      - POSTGRES_PWD=secretpassword
      - POSTGRES_SEEDS=postgres
    ports:
      - "7233:7233"
      - "8233:8233"

  api:
    build: .
    command: ./bin/api
    ports:
      - "8080:8080"
    depends_on:
      - postgres
      - temporal

  worker:
    build: .
    command: ./bin/worker
    depends_on:
      - temporal
      - postgres`,
  },
];
