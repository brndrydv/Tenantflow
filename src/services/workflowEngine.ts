import { 
  Tenant, 
  WorkflowInstance, 
  WorkflowStep, 
  AuditEvent, 
  TenantTier, 
  CloudProviderType 
} from '../types/tenantflow';
import confetti from 'canvas-confetti';

export interface ProvisionTenantParams {
  name: string;
  slug: string;
  tier: TenantTier;
  provider: CloudProviderType;
  region: string;
  dbIsolation: 'dedicated_db' | 'shared_schema';
  customDomain?: string;
  adminEmail?: string;
  organization?: string;
  envVars: Record<string, string>;
  simulateFailureStep?: string; // For testing Saga compensation rollback
}

export function createInitialProvisioningWorkflow(
  tenant: Tenant, 
  params: ProvisionTenantParams
): WorkflowInstance {
  const workflowId = `wf-prov-${tenant.slug}-${Math.floor(1000 + Math.random() * 9000)}`;
  const runId = `rn-${Math.random().toString(36).substring(2, 9)}`;

  const steps: WorkflowStep[] = [
    {
      id: 'step-1',
      activityName: 'ValidateQuotaActivity',
      description: `Validate subscription quota & resource limits for tier "${tenant.tier}"`,
      status: 'PENDING',
      retryCount: 0,
      maxRetries: 3,
    },
    {
      id: 'step-2',
      activityName: 'AllocateNetworkActivity',
      description: `Provision isolated bridge network "tf-net-${tenant.slug}" with dedicated CIDR`,
      status: 'PENDING',
      retryCount: 0,
      maxRetries: 3,
      compensationActivity: 'ReleaseNetworkActivity',
    },
    {
      id: 'step-3',
      activityName: 'CreateDatabaseActivity',
      description: `Spin up PostgreSQL database "${tenant.dbName}" & run schema migrations (0001-0004)`,
      status: 'PENDING',
      retryCount: 0,
      maxRetries: 3,
      compensationActivity: 'DropDatabaseActivity',
    },
    {
      id: 'step-4',
      activityName: 'DeployServicesActivity',
      description: `Spawn ${tenant.containerReplicas} container replica(s) with injected secrets & CPU/RAM quotas`,
      status: 'PENDING',
      retryCount: 0,
      maxRetries: 3,
      compensationActivity: 'TerminateContainersActivity',
    },
    {
      id: 'step-5',
      activityName: 'ConfigureRoutingActivity',
      description: `Register ingress reverse proxy routes for ${tenant.appUrl}${tenant.customDomain ? ` and ${tenant.customDomain}` : ''}`,
      status: 'PENDING',
      retryCount: 0,
      maxRetries: 3,
    },
    {
      id: 'step-6',
      activityName: 'HealthSmokeCheckActivity',
      description: `Execute HTTP health check probe (GET /api/v1/status) and finalize tenant state`,
      status: 'PENDING',
      retryCount: 0,
      maxRetries: 5,
    },
  ];

  return {
    id: workflowId,
    runId,
    tenantId: tenant.id,
    tenantName: tenant.name,
    tenantSlug: tenant.slug,
    workflowType: 'TenantProvisioningWorkflow',
    status: 'RUNNING',
    taskQueue: 'tenantflow-task-queue',
    startedAt: new Date().toISOString(),
    steps,
    currentStepIndex: 0,
    inputPayload: {
      tenantId: tenant.id,
      slug: tenant.slug,
      tier: tenant.tier,
      provider: tenant.provider,
      region: tenant.region,
      dbIsolation: tenant.dbIsolation,
      envVars: tenant.envVars,
    },
    executionLogs: [
      `[INFO] [TemporalWorker] Workflow scheduled on queue "tenantflow-task-queue" (WorkflowID=${workflowId})`,
      `[INFO] [TemporalWorker] Worker poller picked up task. Starting TenantProvisioningWorkflow for ${tenant.name}...`,
    ],
  };
}

export function createInitialDeprovisioningWorkflow(tenant: Tenant): WorkflowInstance {
  const workflowId = `wf-deprov-${tenant.slug}-${Math.floor(1000 + Math.random() * 9000)}`;
  const runId = `rn-${Math.random().toString(36).substring(2, 9)}`;

  const steps: WorkflowStep[] = [
    {
      id: 'step-1',
      activityName: 'DrainTrafficActivity',
      description: `Revoke ingress routes and drain active connections for ${tenant.appUrl}`,
      status: 'PENDING',
      retryCount: 0,
      maxRetries: 3,
    },
    {
      id: 'step-2',
      activityName: 'BackupDatabaseActivity',
      description: `Create final database backup archive before deprovisioning`,
      status: 'PENDING',
      retryCount: 0,
      maxRetries: 3,
    },
    {
      id: 'step-3',
      activityName: 'TerminateContainersActivity',
      description: `Stop and remove all ${tenant.containerReplicas} active application container(s)`,
      status: 'PENDING',
      retryCount: 0,
      maxRetries: 3,
    },
    {
      id: 'step-4',
      activityName: 'CleanupDatabaseActivity',
      description: `Drop database "${tenant.dbName}" and purge dedicated storage volume`,
      status: 'PENDING',
      retryCount: 0,
      maxRetries: 3,
    },
    {
      id: 'step-5',
      activityName: 'ReleaseNetworkActivity',
      description: `Deallocate isolated bridge network "tf-net-${tenant.slug}"`,
      status: 'PENDING',
      retryCount: 0,
      maxRetries: 3,
    },
  ];

  return {
    id: workflowId,
    runId,
    tenantId: tenant.id,
    tenantName: tenant.name,
    tenantSlug: tenant.slug,
    workflowType: 'TenantDeprovisioningWorkflow',
    status: 'RUNNING',
    taskQueue: 'tenantflow-task-queue',
    startedAt: new Date().toISOString(),
    steps,
    currentStepIndex: 0,
    inputPayload: {
      tenantId: tenant.id,
      slug: tenant.slug,
    },
    executionLogs: [
      `[INFO] [TemporalWorker] Workflow scheduled on queue "tenantflow-task-queue" (WorkflowID=${workflowId})`,
      `[INFO] [TemporalWorker] Initiating TenantDeprovisioningWorkflow for tenant ${tenant.name} (${tenant.id})`,
    ],
  };
}

export async function runWorkflowSimulation(
  initialWorkflow: WorkflowInstance,
  onWorkflowUpdate: (updated: WorkflowInstance) => void,
  onTenantUpdate: (updater: (prev: Tenant[]) => Tenant[]) => void,
  onAuditLog: (event: AuditEvent) => void,
  failAtStepId?: string
): Promise<WorkflowInstance> {
  let wf = { ...initialWorkflow };
  const tenantId = wf.tenantId;

  // Add initial audit event
  onAuditLog({
    id: `aud-${Math.floor(10000 + Math.random() * 90000)}`,
    tenantId: wf.tenantId,
    tenantName: wf.tenantName,
    workflowId: wf.id,
    eventType: wf.workflowType === 'TenantProvisioningWorkflow' ? 'tenant.provision_started' : 'tenant.deprovision_started',
    actor: 'api-gateway',
    severity: 'info',
    timestamp: new Date().toISOString(),
    details: {
      workflow_type: wf.workflowType,
      run_id: wf.runId,
      task_queue: wf.taskQueue,
    },
  });

  for (let i = 0; i < wf.steps.length; i++) {
    wf.currentStepIndex = i;
    const step = { ...wf.steps[i] };
    step.status = 'RUNNING';
    step.startedAt = new Date().toISOString();
    
    wf.steps = wf.steps.map((s, idx) => idx === i ? step : s);
    wf.executionLogs = [
      ...wf.executionLogs,
      `[INFO] [Activity:${step.activityName}] Activity execution started (Attempt 1/${step.maxRetries})...`,
    ];
    onWorkflowUpdate({ ...wf });

    // Simulate activity work duration
    const stepDuration = 800 + Math.floor(Math.random() * 600);
    await new Promise((resolve) => setTimeout(resolve, stepDuration));

    // Check if failure is simulated
    if (failAtStepId && step.id === failAtStepId) {
      step.status = 'FAILED';
      step.errorMessage = `Activity failure simulation triggered at ${step.activityName}`;
      step.completedAt = new Date().toISOString();
      step.durationMs = stepDuration;
      wf.steps = wf.steps.map((s, idx) => idx === i ? step : s);
      wf.status = 'COMPENSATING';
      wf.errorMessage = `Activity ${step.activityName} failed: Connection timeout / simulated rejection`;
      wf.executionLogs = [
        ...wf.executionLogs,
        `[ERROR] [Activity:${step.activityName}] Activity failed with error: Simulated failure triggered`,
        `[WARN] [TemporalEngine] Step failed! Initiating Saga compensation rollback for previous ${i} completed activities...`,
      ];
      onWorkflowUpdate({ ...wf });

      onAuditLog({
        id: `aud-${Math.floor(10000 + Math.random() * 90000)}`,
        tenantId: wf.tenantId,
        tenantName: wf.tenantName,
        workflowId: wf.id,
        eventType: 'tenant.provision_failed',
        actor: 'temporal-worker-1',
        severity: 'error',
        timestamp: new Date().toISOString(),
        details: {
          failed_activity: step.activityName,
          error: step.errorMessage,
        },
      });

      // Execute rollback for prior steps with compensationActivity
      for (let j = i - 1; j >= 0; j--) {
        const compStep = wf.steps[j];
        if (compStep.compensationActivity) {
          wf.executionLogs = [
            ...wf.executionLogs,
            `[WARN] [SagaRollback] Executing compensation activity "${compStep.compensationActivity}" to undo "${compStep.activityName}"...`,
          ];
          onWorkflowUpdate({ ...wf });
          await new Promise((r) => setTimeout(r, 600));
          
          compStep.status = 'COMPENSATED';
          wf.steps = wf.steps.map((s, idx) => idx === j ? compStep : s);
          onWorkflowUpdate({ ...wf });
        }
      }

      wf.status = 'ROLLED_BACK';
      wf.completedAt = new Date().toISOString();
      wf.executionLogs = [
        ...wf.executionLogs,
        `[INFO] [TemporalEngine] Saga compensation completed. Tenant state marked as FAILED. Workflow terminated.`,
      ];
      onWorkflowUpdate({ ...wf });

      onTenantUpdate((tenants) =>
        tenants.map((t) =>
          t.id === tenantId
            ? {
                ...t,
                status: 'failed',
                updatedAt: new Date().toISOString(),
                metadata: {
                  ...t.metadata,
                  failureReason: `Provisioning failed at ${step.activityName}. Resources safely rolled back.`,
                },
              }
            : t
        )
      );

      onAuditLog({
        id: `aud-${Math.floor(10000 + Math.random() * 90000)}`,
        tenantId: wf.tenantId,
        tenantName: wf.tenantName,
        workflowId: wf.id,
        eventType: 'tenant.rollback_executed',
        actor: 'temporal-worker-1',
        severity: 'warn',
        timestamp: new Date().toISOString(),
        details: {
          rolled_back_steps: i,
          status: 'cleaned',
        },
      });

      return wf;
    }

    // Step successful
    step.status = 'COMPLETED';
    step.completedAt = new Date().toISOString();
    step.durationMs = stepDuration;
    wf.steps = wf.steps.map((s, idx) => idx === i ? step : s);
    wf.executionLogs = [
      ...wf.executionLogs,
      `[INFO] [Activity:${step.activityName}] Succeeded in ${stepDuration}ms. Result: OK.`,
    ];
    onWorkflowUpdate({ ...wf });

    // Emit intermediate audit events for notable steps
    if (step.activityName === 'AllocateNetworkActivity') {
      onAuditLog({
        id: `aud-${Math.floor(10000 + Math.random() * 90000)}`,
        tenantId: wf.tenantId,
        tenantName: wf.tenantName,
        workflowId: wf.id,
        eventType: 'tenant.network_allocated',
        actor: 'temporal-worker-1',
        severity: 'info',
        timestamp: new Date().toISOString(),
        details: { network_id: `tf-net-${wf.tenantSlug}`, subnet: '172.24.18.0/24' },
      });
    } else if (step.activityName === 'CreateDatabaseActivity') {
      onAuditLog({
        id: `aud-${Math.floor(10000 + Math.random() * 90000)}`,
        tenantId: wf.tenantId,
        tenantName: wf.tenantName,
        workflowId: wf.id,
        eventType: 'tenant.database_provisioned',
        actor: 'temporal-worker-1',
        severity: 'info',
        timestamp: new Date().toISOString(),
        details: { db_name: `tenant_${wf.tenantSlug}`, migrations_applied: 4 },
      });
    } else if (step.activityName === 'DeployServicesActivity') {
      onAuditLog({
        id: `aud-${Math.floor(10000 + Math.random() * 90000)}`,
        tenantId: wf.tenantId,
        tenantName: wf.tenantName,
        workflowId: wf.id,
        eventType: 'tenant.services_deployed',
        actor: 'temporal-worker-1',
        severity: 'info',
        timestamp: new Date().toISOString(),
        details: { containers_started: 1, image: 'tenantflow/app-runner:v2.4.0' },
      });
    }
  }

  // Workflow completed
  wf.status = 'COMPLETED';
  wf.completedAt = new Date().toISOString();
  wf.executionLogs = [
    ...wf.executionLogs,
    `[INFO] [TemporalWorker] Workflow completed with status COMPLETED. Total duration: ${
      new Date(wf.completedAt).getTime() - new Date(wf.startedAt).getTime()
    }ms`,
  ];
  onWorkflowUpdate({ ...wf });

  if (wf.workflowType === 'TenantProvisioningWorkflow') {
    onTenantUpdate((tenants) =>
      tenants.map((t) =>
        t.id === tenantId
          ? {
              ...t,
              status: 'active',
              containerReplicas: t.tier === 'enterprise' ? 3 : t.tier === 'pro' ? 2 : 1,
              cpuUsagePercent: 12 + Math.floor(Math.random() * 15),
              memoryUsagePercent: 20 + Math.floor(Math.random() * 20),
              updatedAt: new Date().toISOString(),
            }
          : t
      )
    );

    onAuditLog({
      id: `aud-${Math.floor(10000 + Math.random() * 90000)}`,
      tenantId: wf.tenantId,
      tenantName: wf.tenantName,
      workflowId: wf.id,
      eventType: 'tenant.activated',
      actor: 'temporal-worker-1',
      severity: 'success',
      timestamp: new Date().toISOString(),
      details: {
        status: 'active',
        app_url: `https://${wf.tenantSlug}.tenantflow.app`,
        tier: wf.inputPayload.tier,
      },
    });

    try {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.7 },
      });
    } catch {
      // safe fallback
    }
  } else if (wf.workflowType === 'TenantDeprovisioningWorkflow') {
    onTenantUpdate((tenants) =>
      tenants.map((t) =>
        t.id === tenantId
          ? {
              ...t,
              status: 'deprovisioned',
              containerReplicas: 0,
              cpuUsagePercent: 0,
              memoryUsagePercent: 0,
              updatedAt: new Date().toISOString(),
            }
          : t
      )
    );

    onAuditLog({
      id: `aud-${Math.floor(10000 + Math.random() * 90000)}`,
      tenantId: wf.tenantId,
      tenantName: wf.tenantName,
      workflowId: wf.id,
      eventType: 'tenant.deprovisioned',
      actor: 'temporal-worker-1',
      severity: 'warn',
      timestamp: new Date().toISOString(),
      details: {
        status: 'deprovisioned',
        cleanup_verified: true,
      },
    });
  }

  return wf;
}
