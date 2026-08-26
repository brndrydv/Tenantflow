import React from 'react';
import { 
  ContainerInfo, 
  SystemMetrics, 
  Tenant 
} from '../types/tenantflow';
import { 
  Database, 
  Server, 
  Layers, 
  Cpu, 
  HardDrive, 
  Activity, 
  CheckCircle2, 
  Clock, 
  RefreshCw,
  FileCode,
  ShieldCheck
} from 'lucide-react';

interface InfrastructureViewProps {
  containers: ContainerInfo[];
  metrics: SystemMetrics;
  tenants: Tenant[];
}

export const InfrastructureView: React.FC<InfrastructureViewProps> = ({
  containers,
  metrics,
  tenants,
}) => {
  const migrations = [
    {
      file: '0001_tenants.sql',
      name: 'Create Tenants Table',
      status: 'APPLIED',
      appliedAt: '2026-08-20 00:00:00 UTC',
      desc: 'Creates primary tenants table with tier, slug, CPU/RAM quotas, and status indexes.',
    },
    {
      file: '0002_audit_events.sql',
      name: 'Create Immutable Audit Log',
      status: 'APPLIED',
      appliedAt: '2026-08-20 00:00:01 UTC',
      desc: 'Stores tamper-proof audit trail for tenant creation, suspension, and deprovisioning.',
    },
    {
      file: '0003_workflow_instances.sql',
      name: 'Create Workflow State Store',
      status: 'APPLIED',
      appliedAt: '2026-08-20 00:00:02 UTC',
      desc: 'Persists Temporal execution run IDs, task queue references, and completion statuses.',
    },
    {
      file: '0004_add_audit_workflow_id.sql',
      name: 'Add Correlation Indexes',
      status: 'APPLIED',
      appliedAt: '2026-08-20 00:00:03 UTC',
      desc: 'Foreign key references linking audit events with Temporal workflow run IDs.',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-400">Docker Containers</span>
            <Server className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-slate-100">{containers.length}</span>
            <span className="text-xs font-mono text-emerald-400">Running Healthy</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Managed across isolated bridge networks</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-400">PostgreSQL Pool</span>
            <Database className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-slate-100">
              {metrics.postgresConnections.active}
              <span className="text-xs text-slate-400 font-normal"> / {metrics.postgresConnections.max}</span>
            </span>
            <span className="text-xs font-mono text-indigo-400">
              {metrics.postgresConnections.idle} Idle
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Postgres 16 Alpine cluster</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-400">Temporal Workers</span>
            <Cpu className="w-4 h-4 text-teal-400" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-slate-100">{metrics.activeTemporalWorkers}</span>
            <span className="text-xs font-mono text-teal-400">Polling Queue</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Queue: tenantflow-task-queue</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-slate-400">SQL Migrations</span>
            <FileCode className="w-4 h-4 text-purple-400" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-slate-100">4 / 4</span>
            <span className="text-xs font-mono text-emerald-400">Up to date</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">internal/database/migrations</p>
        </div>
      </div>

      {/* Docker Containers Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center space-x-2">
            <Server className="w-4 h-4 text-cyan-400" />
            <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-mono">
              Live Docker Containers (Managed by Go Cloud Provider)
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-400">
            {containers.length} active process(es)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px] border-b border-slate-800">
              <tr>
                <th className="px-5 py-3">Container Name</th>
                <th className="px-5 py-3">Tenant</th>
                <th className="px-5 py-3">Image</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Network & IP</th>
                <th className="px-5 py-3">Port Bindings</th>
                <th className="px-5 py-3">CPU / RAM</th>
                <th className="px-5 py-3">Uptime</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-300">
              {containers.map((c) => {
                const tenant = tenants.find((t) => t.id === c.tenantId);
                return (
                  <tr key={c.id} className="hover:bg-slate-800/40 transition">
                    <td className="px-5 py-3 font-semibold text-cyan-400">
                      {c.name}
                    </td>
                    <td className="px-5 py-3 text-slate-200">
                      {tenant?.name || c.tenantId}
                    </td>
                    <td className="px-5 py-3 text-slate-400 text-[11px]">
                      {c.image}
                    </td>
                    <td className="px-5 py-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1 animate-pulse" />
                        {c.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-300">
                      <div>{c.network}</div>
                      <div className="text-[10px] text-slate-500">{c.ipAddress}</div>
                    </td>
                    <td className="px-5 py-3 text-slate-400 font-mono text-[11px]">
                      {c.portBindings}
                    </td>
                    <td className="px-5 py-3 text-slate-300">
                      {c.cpuPercent}% / {c.memoryMb}MB
                    </td>
                    <td className="px-5 py-3 text-slate-400 text-[11px]">
                      {c.uptime}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* PostgreSQL Database Migrations */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center space-x-2">
            <Database className="w-4 h-4 text-indigo-400" />
            <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-mono">
              PostgreSQL Schema Migrations (Go Database Driver)
            </h3>
          </div>
          <span className="text-xs font-mono text-emerald-400 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> All Migrations Clean
          </span>
        </div>

        <div className="p-5 space-y-3 font-mono text-xs">
          {migrations.map((m, i) => (
            <div
              key={i}
              className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-slate-100">{m.file}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800">
                    {m.name}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{m.desc}</p>
              </div>
              <div className="text-right text-[10px] text-slate-500 whitespace-nowrap">
                <span className="inline-flex items-center text-emerald-400 mr-2">
                  <CheckCircle2 className="w-3 h-3 mr-1" /> {m.status}
                </span>
                <span>{m.appliedAt}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
