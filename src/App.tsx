import React, { useState } from 'react';
import { Header } from './components/Header';
import { TenantList } from './components/TenantList';
import { ProvisionModal } from './components/ProvisionModal';
import { WorkflowVisualizer } from './components/WorkflowVisualizer';
import { GoApiPlayground } from './components/GoApiPlayground';
import { InfrastructureView } from './components/InfrastructureView';
import { AuditLogView } from './components/AuditLogView';
import { GoCodeExplorer } from './components/GoCodeExplorer';
import { TenantDetailModal } from './components/TenantDetailModal';
import { Github, ExternalLink, Code2 } from 'lucide-react';

import { 
  INITIAL_TENANTS, 
  INITIAL_WORKFLOWS, 
  INITIAL_AUDIT_EVENTS, 
  INITIAL_CONTAINERS, 
  INITIAL_SYSTEM_METRICS 
} from './data/initialData';
import { Tenant, WorkflowInstance, AuditEvent, ContainerInfo, SystemMetrics } from './types/tenantflow';
import { 
  ProvisionTenantParams, 
  createInitialProvisioningWorkflow, 
  createInitialDeprovisioningWorkflow, 
  runWorkflowSimulation 
} from './services/workflowEngine';

export default function App() {
  const [activeTab, setActiveTab] = useState('tenants');
  const [tenants, setTenants] = useState<Tenant[]>(INITIAL_TENANTS);
  const [workflows, setWorkflows] = useState<WorkflowInstance[]>(INITIAL_WORKFLOWS);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>(INITIAL_AUDIT_EVENTS);
  const [containers, setContainers] = useState<ContainerInfo[]>(INITIAL_CONTAINERS);
  const [systemMetrics, setSystemMetrics] = useState<SystemMetrics>(INITIAL_SYSTEM_METRICS);

  const [isProvisionModalOpen, setIsProvisionModalOpen] = useState(false);
  const [selectedTenantForModal, setSelectedTenantForModal] = useState<Tenant | null>(null);
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string | undefined>(
    INITIAL_WORKFLOWS[0]?.id
  );
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Active running workflows count
  const runningWorkflowsCount = workflows.filter((w) => w.status === 'RUNNING' || w.status === 'COMPENSATING').length;

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 600);
  };

  const handleProvisionSubmit = async (params: ProvisionTenantParams) => {
    setIsProvisionModalOpen(false);

    const newTenantId = `tnt-${Math.floor(1000 + Math.random() * 9000)}-${params.slug.substring(0, 4)}`;
    const replicas = params.tier === 'enterprise' ? 3 : params.tier === 'pro' ? 2 : 1;
    const cpuLimit = params.tier === 'enterprise' ? '4.0 vCPU' : params.tier === 'pro' ? '2.0 vCPU' : '1.0 vCPU';
    const memoryLimit = params.tier === 'enterprise' ? '8.0 GB' : params.tier === 'pro' ? '4.0 GB' : '2.0 GB';

    const newTenant: Tenant = {
      id: newTenantId,
      name: params.name,
      slug: params.slug,
      tier: params.tier,
      status: 'provisioning',
      provider: params.provider,
      region: params.region,
      dbHost: 'pg-cluster-01.internal:5432',
      dbName: `tenant_${params.slug}_prod`,
      dbIsolation: params.dbIsolation,
      appUrl: `https://${params.slug}.tenantflow.app`,
      customDomain: params.customDomain,
      containerReplicas: 0,
      cpuLimit,
      memoryLimit,
      storageLimit: '50 GB SSD',
      cpuUsagePercent: 0,
      memoryUsagePercent: 0,
      activeWorkflowsCount: 1,
      envVars: params.envVars,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      metadata: {
        adminEmail: params.adminEmail || 'admin@tenantflow.io',
        organization: params.organization || params.name,
      },
    };

    setTenants((prev) => [newTenant, ...prev]);

    // Create workflow instance
    const initialWf = createInitialProvisioningWorkflow(newTenant, params);
    setWorkflows((prev) => [initialWf, ...prev]);
    setSelectedWorkflowId(initialWf.id);
    setActiveTab('workflows');

    // Run simulation
    await runWorkflowSimulation(
      initialWf,
      (updatedWf) => {
        setWorkflows((prev) => prev.map((w) => (w.id === updatedWf.id ? updatedWf : w)));
      },
      (updater) => setTenants(updater),
      (auditEvent) => setAuditEvents((prev) => [auditEvent, ...prev]),
      params.simulateFailureStep
    );

    // If successful, add containers
    if (!params.simulateFailureStep || params.simulateFailureStep === 'none') {
      const newContainers: ContainerInfo[] = Array.from({ length: replicas }).map((_, i) => ({
        id: `c-${params.slug}-${i + 1}`,
        name: `tf-${params.slug}-app-${i + 1}`,
        tenantId: newTenantId,
        image: 'tenantflow/app-runner:v2.4.0',
        status: 'running',
        portBindings: `0.0.0.0:${18200 + Math.floor(Math.random() * 500)}->3000/tcp`,
        cpuPercent: 8.5 + Math.floor(Math.random() * 10),
        memoryMb: 350 + Math.floor(Math.random() * 150),
        uptime: 'Just started',
        network: `tf-net-${params.slug}`,
        ipAddress: `172.24.${20 + Math.floor(Math.random() * 50)}.${i + 2}`,
      }));

      setContainers((prev) => [...newContainers, ...prev]);
    }
  };

  const handleSuspendTenant = (tenant: Tenant) => {
    setTenants((prev) =>
      prev.map((t) =>
        t.id === tenant.id
          ? {
              ...t,
              status: 'suspended',
              containerReplicas: 0,
              cpuUsagePercent: 0,
              memoryUsagePercent: 0,
              updatedAt: new Date().toISOString(),
            }
          : t
      )
    );

    const audit: AuditEvent = {
      id: `aud-${Math.floor(10000 + Math.random() * 90000)}`,
      tenantId: tenant.id,
      tenantName: tenant.name,
      eventType: 'tenant.suspended',
      actor: 'admin@tenantflow.io',
      severity: 'warn',
      timestamp: new Date().toISOString(),
      details: {
        reason: 'Manually suspended by operator',
        previous_status: 'active',
      },
    };
    setAuditEvents((prev) => [audit, ...prev]);
  };

  const handleResumeTenant = (tenant: Tenant) => {
    const replicas = tenant.tier === 'enterprise' ? 3 : tenant.tier === 'pro' ? 2 : 1;
    setTenants((prev) =>
      prev.map((t) =>
        t.id === tenant.id
          ? {
              ...t,
              status: 'active',
              containerReplicas: replicas,
              cpuUsagePercent: 15,
              memoryUsagePercent: 25,
              updatedAt: new Date().toISOString(),
            }
          : t
      )
    );

    const audit: AuditEvent = {
      id: `aud-${Math.floor(10000 + Math.random() * 90000)}`,
      tenantId: tenant.id,
      tenantName: tenant.name,
      eventType: 'tenant.resumed',
      actor: 'admin@tenantflow.io',
      severity: 'success',
      timestamp: new Date().toISOString(),
      details: {
        replicas_restored: replicas,
      },
    };
    setAuditEvents((prev) => [audit, ...prev]);
  };

  const handleDeprovisionTenant = async (tenant: Tenant) => {
    setTenants((prev) =>
      prev.map((t) => (t.id === tenant.id ? { ...t, status: 'deprovisioning' } : t))
    );

    const deprovWf = createInitialDeprovisioningWorkflow(tenant);
    setWorkflows((prev) => [deprovWf, ...prev]);
    setSelectedWorkflowId(deprovWf.id);
    setActiveTab('workflows');

    await runWorkflowSimulation(
      deprovWf,
      (updatedWf) => {
        setWorkflows((prev) => prev.map((w) => (w.id === updatedWf.id ? updatedWf : w)));
      },
      (updater) => setTenants(updater),
      (auditEvent) => setAuditEvents((prev) => [auditEvent, ...prev])
    );

    // Remove containers for this tenant
    setContainers((prev) => prev.filter((c) => c.tenantId !== tenant.id));
  };

  const handleViewWorkflowsForTenant = (tenant: Tenant) => {
    const wf = workflows.find((w) => w.tenantId === tenant.id);
    if (wf) {
      setSelectedWorkflowId(wf.id);
    }
    setActiveTab('workflows');
  };

  const handleExecuteApiCall = async (method: string, endpoint: string, body?: any) => {
    const start = performance.now();
    await new Promise((r) => setTimeout(r, 120 + Math.random() * 150));
    const duration = Math.round(performance.now() - start);

    if (endpoint === '/api/v1/status') {
      return {
        status: 200,
        statusText: 'OK',
        durationMs: duration,
        goHandler: 'internal/handler/status.go:GetStatus',
        data: {
          status: 'healthy',
          version: 'v1.4.2',
          go_version: 'go1.22.4',
          temporal_connected: true,
          database_connected: true,
          active_workers: systemMetrics.activeTemporalWorkers,
          db_pool: systemMetrics.postgresConnections,
        },
        slogLogs: [
          `{"time":"${new Date().toISOString()}","level":"INFO","msg":"HTTP Request Completed","method":"GET","path":"/api/v1/status","status":200,"duration_ms":${duration},"request_id":"req-${Math.random().toString(36).substring(2, 8)}"}`,
        ],
      };
    }

    if (endpoint === '/api/v1/tenants' && method === 'GET') {
      return {
        status: 200,
        statusText: 'OK',
        durationMs: duration,
        goHandler: 'internal/handler/tenant.go:ListTenants',
        data: {
          data: tenants,
          count: tenants.length,
        },
        slogLogs: [
          `{"time":"${new Date().toISOString()}","level":"INFO","msg":"Querying tenant records from PostgreSQL","count":${tenants.length}}`,
          `{"time":"${new Date().toISOString()}","level":"INFO","msg":"HTTP Request Completed","method":"GET","path":"/api/v1/tenants","status":200,"duration_ms":${duration}}`,
        ],
      };
    }

    if (endpoint === '/api/v1/tenants' && method === 'POST') {
      const slug = body?.slug || 'new-org';
      const fakeWfId = `wf-prov-${slug}-${Math.floor(1000 + Math.random() * 9000)}`;
      return {
        status: 202,
        statusText: 'Accepted',
        durationMs: duration,
        goHandler: 'internal/handler/tenant.go:CreateTenant',
        data: {
          status: 'ACCEPTED',
          message: 'Tenant created & provisioning workflow dispatched to Temporal',
          workflow_id: fakeWfId,
          run_id: `rn-${Math.random().toString(36).substring(2, 9)}`,
          tenant: {
            id: `tnt-${Math.floor(1000 + Math.random() * 9000)}-${slug.substring(0, 4)}`,
            name: body?.name || 'New Tenant',
            slug: slug,
            status: 'provisioning',
            tier: body?.tier || 'starter',
          },
        },
        slogLogs: [
          `{"time":"${new Date().toISOString()}","level":"INFO","msg":"Inserted tenant row in PostgreSQL","slug":"${slug}"}`,
          `{"time":"${new Date().toISOString()}","level":"INFO","msg":"Temporal workflow dispatched","workflow_id":"${fakeWfId}","task_queue":"tenantflow-task-queue"}`,
          `{"time":"${new Date().toISOString()}","level":"INFO","msg":"HTTP Request Completed","method":"POST","path":"/api/v1/tenants","status":202,"duration_ms":${duration}}`,
        ],
      };
    }

    if (endpoint === '/api/v1/audit-events') {
      return {
        status: 200,
        statusText: 'OK',
        durationMs: duration,
        goHandler: 'internal/handler/tenant.go:ListAuditEvents',
        data: {
          data: auditEvents,
          count: auditEvents.length,
        },
        slogLogs: [
          `{"time":"${new Date().toISOString()}","level":"INFO","msg":"Fetched audit events from DB","count":${auditEvents.length}}`,
        ],
      };
    }

    // Default fallback
    return {
      status: 200,
      statusText: 'OK',
      durationMs: duration,
      goHandler: 'internal/handler/tenant.go:HandleGeneric',
      data: {
        success: true,
        endpoint,
        method,
        timestamp: new Date().toISOString(),
      },
      slogLogs: [
        `{"time":"${new Date().toISOString()}","level":"INFO","msg":"HTTP Request Executed","method":"${method}","path":"${endpoint}","status":200}`,
      ],
    };
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        systemMetrics={systemMetrics}
        onOpenProvisionModal={() => setIsProvisionModalOpen(true)}
        onRefreshData={handleRefresh}
        isRefreshing={isRefreshing}
        activeWorkflowsCount={runningWorkflowsCount}
      />

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'tenants' && (
          <TenantList
            tenants={tenants}
            onSelectTenant={(tenant) => setSelectedTenantForModal(tenant)}
            onOpenProvisionModal={() => setIsProvisionModalOpen(true)}
            onSuspendTenant={handleSuspendTenant}
            onResumeTenant={handleResumeTenant}
            onDeprovisionTenant={handleDeprovisionTenant}
            onViewWorkflowsForTenant={handleViewWorkflowsForTenant}
          />
        )}

        {activeTab === 'workflows' && (
          <WorkflowVisualizer
            workflows={workflows}
            selectedWorkflowId={selectedWorkflowId}
            onSelectWorkflow={(id) => setSelectedWorkflowId(id)}
          />
        )}

        {activeTab === 'api-console' && (
          <GoApiPlayground
            tenants={tenants}
            onExecuteApiCall={handleExecuteApiCall}
          />
        )}

        {activeTab === 'infrastructure' && (
          <InfrastructureView
            containers={containers}
            metrics={systemMetrics}
            tenants={tenants}
          />
        )}

        {activeTab === 'audit-logs' && (
          <AuditLogView auditEvents={auditEvents} />
        )}

        {activeTab === 'codebase' && (
          <GoCodeExplorer />
        )}
      </main>

      {/* Footer with GitHub Profile */}
      <footer className="border-t border-slate-800/80 mt-12 py-6 bg-slate-950/80 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <span className="font-semibold text-slate-300">TenantFlow</span>
            <span className="text-slate-600">•</span>
            <span>Multi-Tenant Cloud Orchestrator (Go & Temporal)</span>
          </div>

          <div className="flex items-center space-x-4">
            <span className="text-slate-500">Developer:</span>
            <a
              id="footer-github-profile-link"
              href="https://github.com/brndrydv"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-850 text-cyan-400 hover:text-cyan-300 border border-slate-800 hover:border-cyan-800/50 transition font-mono"
            >
              <Github className="w-3.5 h-3.5" />
              <span>@brndrydv</span>
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </a>
            <a
              id="footer-github-repo-link"
              href="https://github.com/brndrydv/Tenantflow"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white border border-slate-800 hover:border-slate-700 transition font-mono"
            >
              <Code2 className="w-3.5 h-3.5 text-indigo-400" />
              <span>Tenantflow Repo</span>
            </a>
          </div>
        </div>
      </footer>

      {/* Provisioning Modal */}
      <ProvisionModal
        isOpen={isProvisionModalOpen}
        onClose={() => setIsProvisionModalOpen(false)}
        onSubmit={handleProvisionSubmit}
      />

      {/* Tenant Detail Inspector Modal */}
      <TenantDetailModal
        tenant={selectedTenantForModal}
        workflows={workflows}
        containers={containers}
        onClose={() => setSelectedTenantForModal(null)}
        onViewWorkflow={(id) => {
          setSelectedWorkflowId(id);
          setActiveTab('workflows');
        }}
      />
    </div>
  );
}
