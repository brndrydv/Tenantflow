import React, { useState } from 'react';
import { 
  X, 
  Server, 
  Database, 
  Cpu, 
  Play, 
  AlertTriangle, 
  ShieldAlert, 
  Code, 
  Sparkles,
  Layers
} from 'lucide-react';
import { TenantTier, CloudProviderType } from '../types/tenantflow';
import { ProvisionTenantParams } from '../services/workflowEngine';

interface ProvisionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (params: ProvisionTenantParams) => void;
}

export const ProvisionModal: React.FC<ProvisionModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [tier, setTier] = useState<TenantTier>('starter');
  const [provider, setProvider] = useState<CloudProviderType>('docker');
  const [region, setRegion] = useState('docker-local');
  const [dbIsolation, setDbIsolation] = useState<'dedicated_db' | 'shared_schema'>('dedicated_db');
  const [customDomain, setCustomDomain] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [simulateFailureStep, setSimulateFailureStep] = useState<string>('none');
  const [envVarsText, setEnvVarsText] = useState(
    'NODE_ENV=production\nLOG_LEVEL=info\nFEATURE_AUDIT_LOG=enabled'
  );

  if (!isOpen) return null;

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slug || slug === name.toLowerCase().replace(/[^a-z0-9]/g, '-')) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '-')
          .replace(/-+/g, '-')
          .replace(/^-|-$/g, '')
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !slug.trim()) return;

    const envVars: Record<string, string> = {};
    envVarsText.split('\n').forEach((line) => {
      const idx = line.indexOf('=');
      if (idx > 0) {
        const k = line.substring(0, idx).trim();
        const v = line.substring(idx + 1).trim();
        if (k) envVars[k] = v;
      }
    });

    onSubmit({
      name,
      slug,
      tier,
      provider,
      region,
      dbIsolation,
      customDomain: customDomain ? customDomain.trim() : undefined,
      adminEmail: adminEmail ? adminEmail.trim() : undefined,
      organization: organization ? organization.trim() : undefined,
      envVars,
      simulateFailureStep: simulateFailureStep === 'none' ? undefined : simulateFailureStep,
    });
  };

  const getTierSpecs = (selectedTier: TenantTier) => {
    switch (selectedTier) {
      case 'enterprise':
        return { cpu: '4.0 vCPU', ram: '8.0 GB', replicas: 3, db: 'Dedicated PostgreSQL DB' };
      case 'pro':
        return { cpu: '2.0 vCPU', ram: '4.0 GB', replicas: 2, db: 'Dedicated PostgreSQL DB' };
      case 'starter':
        return { cpu: '1.0 vCPU', ram: '2.0 GB', replicas: 1, db: 'Dedicated / Isolated DB' };
      default:
        return { cpu: '0.5 vCPU', ram: '1.0 GB', replicas: 1, db: 'Shared PostgreSQL Schema' };
    }
  };

  const specs = getTierSpecs(tier);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
          <div className="flex items-center space-x-2.5">
            <div className="h-8 w-8 rounded-lg bg-cyan-600/20 text-cyan-400 border border-cyan-500/30 flex items-center justify-center">
              <Server className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100 font-mono">Provision New Tenant (Go + Temporal)</h3>
              <p className="text-[11px] text-slate-400">Triggers Go workflow: <code>TenantProvisioningWorkflow</code></p>
            </div>
          </div>
          <button
            id="close-provision-modal-btn"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Tenant Name & Slug */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Tenant Name *
              </label>
              <input
                type="text"
                id="provision-name-input"
                required
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. Acme Corporation"
                className="w-full px-3 py-2 bg-slate-800/90 border border-slate-700 rounded-lg text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Tenant Slug * (Subdomain identifier)
              </label>
              <input
                type="text"
                id="provision-slug-input"
                required
                pattern="^[a-z0-9-]+$"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="e.g. acme-corp"
                className="w-full px-3 py-2 bg-slate-800/90 border border-slate-700 rounded-lg text-xs font-mono text-cyan-400 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 focus:border-cyan-500"
              />
            </div>
          </div>

          {/* Tier & Provider Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Subscription Tier
              </label>
              <select
                id="provision-tier-select"
                value={tier}
                onChange={(e) => setTier(e.target.value as TenantTier)}
                className="w-full px-3 py-2 bg-slate-800/90 border border-slate-700 rounded-lg text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              >
                <option value="enterprise">Enterprise (4 vCPU, 8GB, 3 Replicas, Dedicated DB)</option>
                <option value="pro">Pro (2 vCPU, 4GB, 2 Replicas, Dedicated DB)</option>
                <option value="starter">Starter (1 vCPU, 2GB, 1 Replica, Dedicated DB)</option>
                <option value="free">Free (0.5 vCPU, 1GB, 1 Replica, Shared DB Schema)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Cloud Provider Engine
              </label>
              <select
                id="provision-provider-select"
                value={provider}
                onChange={(e) => {
                  const p = e.target.value as CloudProviderType;
                  setProvider(p);
                  if (p === 'docker') setRegion('docker-local');
                  else if (p === 'aws') setRegion('us-east-1');
                  else if (p === 'gcp') setRegion('us-central1');
                  else if (p === 'azure') setRegion('eastus');
                }}
                className="w-full px-3 py-2 bg-slate-800/90 border border-slate-700 rounded-lg text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              >
                <option value="docker">Docker Engine (Local Daemon / Bridge Network)</option>
                <option value="aws">AWS (ECS Fargate + RDS PostgreSQL)</option>
                <option value="gcp">Google Cloud (Cloud Run + Cloud SQL)</option>
                <option value="azure">Azure (Container Apps + Azure Postgres)</option>
              </select>
            </div>
          </div>

          {/* Database Isolation & Custom Domain */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Database Isolation Architecture
              </label>
              <select
                id="provision-db-isolation-select"
                value={dbIsolation}
                onChange={(e) => setDbIsolation(e.target.value as 'dedicated_db' | 'shared_schema')}
                className="w-full px-3 py-2 bg-slate-800/90 border border-slate-700 rounded-lg text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              >
                <option value="dedicated_db">Dedicated PostgreSQL Database (Strict Isolation)</option>
                <option value="shared_schema">Shared PostgreSQL Cluster with Tenant Schema</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Custom Domain (Optional)
              </label>
              <input
                type="text"
                id="provision-custom-domain-input"
                value={customDomain}
                onChange={(e) => setCustomDomain(e.target.value)}
                placeholder="e.g. portal.acmecorp.com"
                className="w-full px-3 py-2 bg-slate-800/90 border border-slate-700 rounded-lg text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
            </div>
          </div>

          {/* Resource Summary Pill Box */}
          <div className="bg-slate-950/70 rounded-xl p-3.5 border border-slate-800 text-xs font-mono">
            <div className="text-[11px] text-slate-400 uppercase font-semibold mb-2 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-cyan-400" /> Allocated Go Worker Resources:
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-slate-300 text-[11px]">
              <div>CPU Quota: <span className="text-cyan-400 font-bold">{specs.cpu}</span></div>
              <div>RAM Quota: <span className="text-cyan-400 font-bold">{specs.ram}</span></div>
              <div>Replicas: <span className="text-cyan-400 font-bold">{specs.replicas}</span></div>
              <div>Database: <span className="text-indigo-400 font-bold truncate block">{specs.db}</span></div>
            </div>
          </div>

          {/* Saga Compensation Testing Section */}
          <div className="p-3.5 bg-amber-950/20 border border-amber-800/40 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-1.5 text-amber-400 text-xs font-semibold">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span>Test Temporal Saga Rollback (Failure Simulation)</span>
              </div>
              <span className="text-[10px] text-amber-500/80 uppercase font-mono">Go SDK Feature</span>
            </div>
            <p className="text-[11px] text-slate-300">
              You can intentionally inject a failure in one of the Go activities to observe how Temporal automatically executes compensating activities in reverse order to clean up resources.
            </p>
            <select
              id="simulate-failure-step-select"
              value={simulateFailureStep}
              onChange={(e) => setSimulateFailureStep(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-slate-800 border border-amber-700/60 rounded text-xs text-amber-300 focus:outline-none focus:ring-1 focus:ring-amber-500"
            >
              <option value="none">No Failure (Normal Full Provisioning)</option>
              <option value="step-3">Fail at Step 3: CreateDatabaseActivity (Rolls back network)</option>
              <option value="step-4">Fail at Step 4: DeployServicesActivity (Rolls back database & network)</option>
              <option value="step-5">Fail at Step 5: ConfigureRoutingActivity (Rolls back containers, database & network)</option>
            </select>
          </div>

          {/* Modal Footer */}
          <div className="pt-4 border-t border-slate-800 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              id="submit-provision-btn"
              className="inline-flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-bold rounded-lg shadow-md transition cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Launch Temporal Workflow</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
