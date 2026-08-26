import React from 'react';
import { 
  X, 
  Server, 
  Database, 
  Layers, 
  Cpu, 
  GitBranch, 
  HardDrive, 
  ExternalLink,
  Shield,
  Clock,
  Activity
} from 'lucide-react';
import { Tenant, WorkflowInstance, ContainerInfo } from '../types/tenantflow';

interface TenantDetailModalProps {
  tenant: Tenant | null;
  workflows: WorkflowInstance[];
  containers: ContainerInfo[];
  onClose: () => void;
  onViewWorkflow: (id: string) => void;
}

export const TenantDetailModal: React.FC<TenantDetailModalProps> = ({
  tenant,
  workflows,
  containers,
  onClose,
  onViewWorkflow,
}) => {
  if (!tenant) return null;

  const tenantWorkflows = workflows.filter((w) => w.tenantId === tenant.id);
  const tenantContainers = containers.filter((c) => c.tenantId === tenant.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
          <div className="flex items-center space-x-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-cyan-600 to-blue-500 flex items-center justify-center text-white shadow-md">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-bold text-slate-100 font-mono">{tenant.name}</h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full uppercase font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                  {tenant.tier}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono">ID: {tenant.id} | Slug: {tenant.slug}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto text-xs font-mono">
          {/* Status & Quick links */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
              <div className="text-slate-400 text-[10px] uppercase">Status</div>
              <div className="text-emerald-400 font-bold text-sm mt-0.5 uppercase">{tenant.status}</div>
            </div>
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
              <div className="text-slate-400 text-[10px] uppercase">Routing URL</div>
              <a 
                href={tenant.appUrl} 
                target="_blank" 
                rel="noreferrer"
                className="text-cyan-400 hover:underline font-bold text-xs mt-0.5 flex items-center gap-1 truncate"
              >
                {tenant.appUrl} <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            </div>
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
              <div className="text-slate-400 text-[10px] uppercase">Cloud Engine</div>
              <div className="text-slate-200 font-bold text-xs mt-0.5 uppercase">
                {tenant.provider} ({tenant.region})
              </div>
            </div>
          </div>

          {/* Database & Resource Isolation */}
          <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <Database className="w-4 h-4 text-indigo-400" /> PostgreSQL Database & Storage Isolation
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-300">
              <div>
                <span className="text-slate-500">Host:</span> <span className="text-slate-200">{tenant.dbHost}</span>
              </div>
              <div>
                <span className="text-slate-500">Database:</span> <span className="text-indigo-400 font-semibold">{tenant.dbName}</span>
              </div>
              <div>
                <span className="text-slate-500">Isolation Model:</span> <span className="text-slate-200">{tenant.dbIsolation}</span>
              </div>
              <div>
                <span className="text-slate-500">Storage Quota:</span> <span className="text-slate-200">{tenant.storageLimit}</span>
              </div>
            </div>
          </div>

          {/* Docker Containers */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-cyan-400" /> Active Application Containers ({tenantContainers.length})
            </h4>
            {tenantContainers.length === 0 ? (
              <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 text-slate-500">
                No active containers spawned for this tenant.
              </div>
            ) : (
              <div className="space-y-2">
                {tenantContainers.map((c) => (
                  <div key={c.id} className="p-3 bg-slate-950 rounded-lg border border-slate-800 flex items-center justify-between text-slate-300">
                    <div>
                      <div className="font-bold text-cyan-400">{c.name}</div>
                      <div className="text-[11px] text-slate-500">IP: {c.ipAddress} | Network: {c.network}</div>
                    </div>
                    <div className="text-right text-[11px]">
                      <div>{c.portBindings}</div>
                      <div className="text-emerald-400">{c.status} ({c.uptime})</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Temporal Workflows History */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <GitBranch className="w-4 h-4 text-purple-400" /> Associated Temporal Workflows ({tenantWorkflows.length})
            </h4>
            {tenantWorkflows.length === 0 ? (
              <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 text-slate-500">
                No workflow runs recorded yet.
              </div>
            ) : (
              <div className="space-y-2">
                {tenantWorkflows.map((wf) => (
                  <div
                    key={wf.id}
                    onClick={() => {
                      onViewWorkflow(wf.id);
                      onClose();
                    }}
                    className="p-3 bg-slate-950 hover:bg-slate-800/60 rounded-lg border border-slate-800 cursor-pointer transition flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-slate-200">{wf.workflowType}</div>
                      <div className="text-[11px] text-cyan-400">{wf.id}</div>
                    </div>
                    <div className="text-right text-[11px]">
                      <span className="px-2 py-0.5 rounded font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        {wf.status}
                      </span>
                      <div className="text-slate-500 mt-0.5">{new Date(wf.startedAt).toLocaleTimeString()}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Environment Variables */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
              Environment Variables (Injected via Docker Spec)
            </h4>
            <pre className="p-3 bg-slate-950 rounded-lg border border-slate-800 text-cyan-300 text-[11px] overflow-x-auto">
              {JSON.stringify(tenant.envVars, null, 2)}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
