export type TenantStatus = 
  | 'pending'
  | 'provisioning'
  | 'active'
  | 'suspending'
  | 'suspended'
  | 'deprovisioning'
  | 'deprovisioned'
  | 'failed';

export type TenantTier = 'free' | 'starter' | 'pro' | 'enterprise';

export type CloudProviderType = 'docker' | 'aws' | 'gcp' | 'azure';

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  tier: TenantTier;
  status: TenantStatus;
  provider: CloudProviderType;
  region: string;
  dbHost: string;
  dbName: string;
  dbIsolation: 'dedicated_db' | 'shared_schema';
  appUrl: string;
  customDomain?: string;
  containerReplicas: number;
  cpuLimit: string;
  memoryLimit: string;
  storageLimit: string;
  cpuUsagePercent: number;
  memoryUsagePercent: number;
  activeWorkflowsCount: number;
  envVars: Record<string, string>;
  createdAt: string;
  updatedAt: string;
  metadata?: {
    adminEmail?: string;
    organization?: string;
    billingRef?: string;
    lastWorkflowId?: string;
    failureReason?: string;
  };
}

export type WorkflowType = 
  | 'TenantProvisioningWorkflow'
  | 'TenantDeprovisioningWorkflow'
  | 'TenantSuspensionWorkflow'
  | 'TenantUpgradeWorkflow';

export type WorkflowStatus = 'RUNNING' | 'COMPLETED' | 'FAILED' | 'COMPENSATING' | 'ROLLED_BACK' | 'TIMED_OUT';

export interface WorkflowStep {
  id: string;
  activityName: string;
  description: string;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'COMPENSATED' | 'SKIPPED';
  startedAt?: string;
  completedAt?: string;
  durationMs?: number;
  retryCount: number;
  maxRetries: number;
  output?: Record<string, any>;
  errorMessage?: string;
  compensationActivity?: string;
}

export interface WorkflowInstance {
  id: string;
  runId: string;
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  workflowType: WorkflowType;
  status: WorkflowStatus;
  taskQueue: string;
  startedAt: string;
  completedAt?: string;
  durationMs?: number;
  steps: WorkflowStep[];
  currentStepIndex: number;
  inputPayload: Record<string, any>;
  outputPayload?: Record<string, any>;
  errorMessage?: string;
  executionLogs: string[];
}

export interface AuditEvent {
  id: string;
  tenantId: string;
  tenantName: string;
  workflowId?: string;
  eventType: 
    | 'tenant.created'
    | 'tenant.provision_started'
    | 'tenant.network_allocated'
    | 'tenant.database_provisioned'
    | 'tenant.services_deployed'
    | 'tenant.dns_configured'
    | 'tenant.activated'
    | 'tenant.suspended'
    | 'tenant.resumed'
    | 'tenant.tier_upgraded'
    | 'tenant.deprovision_started'
    | 'tenant.containers_terminated'
    | 'tenant.database_cleaned'
    | 'tenant.deprovisioned'
    | 'tenant.provision_failed'
    | 'tenant.rollback_executed';
  actor: string; // e.g. 'api-server', 'temporal-worker-1', 'admin@tenantflow.io'
  severity: 'info' | 'warn' | 'error' | 'success';
  timestamp: string;
  details: Record<string, any>;
}

export interface ContainerInfo {
  id: string;
  name: string;
  tenantId: string;
  image: string;
  status: 'running' | 'paused' | 'stopped' | 'restarting';
  portBindings: string;
  cpuPercent: number;
  memoryMb: number;
  uptime: string;
  network: string;
  ipAddress: string;
}

export interface SystemMetrics {
  totalTenants: number;
  activeTenants: number;
  provisioningTenants: number;
  suspendedTenants: number;
  failedTenants: number;
  activeTemporalWorkers: number;
  queuedTasks: number;
  completedWorkflows24h: number;
  avgWorkflowDurationSec: number;
  postgresConnections: {
    active: number;
    idle: number;
    max: number;
  };
}

export interface TechComponent {
  category: string;
  name: string;
  tech: string;
  roleInProject: string;
  filePath: string;
  keyFeatures: string[];
  codeSnippet?: string;
}
