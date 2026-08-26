import React, { useState } from 'react';
import { 
  Tenant, 
  TenantTier, 
  TenantStatus 
} from '../types/tenantflow';
import { 
  Search, 
  Plus, 
  Play, 
  Pause, 
  Trash2, 
  ExternalLink, 
  Server, 
  Database, 
  Layers, 
  Cpu, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  Terminal,
  Filter,
  Shield,
  Activity
} from 'lucide-react';

interface TenantListProps {
  tenants: Tenant[];
  onSelectTenant: (tenant: Tenant) => void;
  onOpenProvisionModal: () => void;
  onSuspendTenant: (tenant: Tenant) => void;
  onResumeTenant: (tenant: Tenant) => void;
  onDeprovisionTenant: (tenant: Tenant) => void;
  onViewWorkflowsForTenant: (tenant: Tenant) => void;
}

export const TenantList: React.FC<TenantListProps> = ({
  tenants,
  onSelectTenant,
  onOpenProvisionModal,
  onSuspendTenant,
  onResumeTenant,
  onDeprovisionTenant,
  onViewWorkflowsForTenant,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filteredTenants = tenants.filter((tenant) => {
    const matchesSearch = 
      tenant.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tenant.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tenant.dbName.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesTier = tierFilter === 'all' || tenant.tier === tierFilter;
    const matchesStatus = statusFilter === 'all' || tenant.status === statusFilter;

    return matchesSearch && matchesTier && matchesStatus;
  });

  const getStatusBadge = (status: TenantStatus) => {
    switch (status) {
      case 'active':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5 animate-pulse" />
            Active
          </span>
        );
      case 'provisioning':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            <Clock className="w-3 h-3 mr-1 animate-spin" />
            Provisioning
          </span>
        );
      case 'suspended':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mr-1.5" />
            Suspended
          </span>
        );
      case 'deprovisioning':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <Clock className="w-3 h-3 mr-1 animate-spin" />
            Deprovisioning
          </span>
        );
      case 'deprovisioned':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-700 text-slate-400 border border-slate-600">
            Deprovisioned
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-500/10 text-red-400 border border-red-500/20">
            <AlertCircle className="w-3 h-3 mr-1" />
            Failed (Rolled Back)
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-800 text-slate-300">
            {status}
          </span>
        );
    }
  };

  const getTierBadge = (tier: TenantTier) => {
    switch (tier) {
      case 'enterprise':
        return <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">Enterprise</span>;
      case 'pro':
        return <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">Pro</span>;
      case 'starter':
        return <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-teal-500/20 text-teal-300 border border-teal-500/30">Starter</span>;
      default:
        return <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-slate-800 text-slate-400 border border-slate-700">Free</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Controls / Filter Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              id="tenant-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by tenant name, slug, or database..."
              className="w-full pl-9 pr-4 py-2 bg-slate-800/80 border border-slate-700 rounded-lg text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-cyan-500 focus:border-cyan-500"
            />
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center space-x-2">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                id="tier-filter-select"
                value={tierFilter}
                onChange={(e) => setTierFilter(e.target.value)}
                className="bg-slate-800 border border-slate-700 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              >
                <option value="all">All Tiers</option>
                <option value="enterprise">Enterprise</option>
                <option value="pro">Pro</option>
                <option value="starter">Starter</option>
                <option value="free">Free</option>
              </select>
            </div>

            <select
              id="status-filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-800 border border-slate-700 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-cyan-500"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="provisioning">Provisioning</option>
              <option value="suspended">Suspended</option>
              <option value="failed">Failed</option>
              <option value="deprovisioned">Deprovisioned</option>
            </select>

            <button
              id="new-tenant-btn"
              onClick={onOpenProvisionModal}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-medium rounded-lg shadow transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Tenant</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tenant Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTenants.length === 0 ? (
          <div className="col-span-full py-12 text-center bg-slate-900 border border-slate-800 rounded-xl">
            <Server className="w-10 h-10 text-slate-600 mx-auto mb-3" />
            <h3 className="text-sm font-medium text-slate-300">No tenants matched your criteria</h3>
            <p className="text-xs text-slate-500 mt-1">Try resetting filters or click New Tenant to provision one.</p>
          </div>
        ) : (
          filteredTenants.map((tenant) => (
            <div
              key={tenant.id}
              id={`tenant-card-${tenant.id}`}
              className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl p-5 shadow-sm transition-all duration-200 flex flex-col justify-between group"
            >
              <div>
                {/* Header info */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <div className="flex items-center space-x-2">
                      <h4 
                        onClick={() => onSelectTenant(tenant)}
                        className="text-sm font-semibold text-slate-100 hover:text-cyan-400 cursor-pointer transition font-mono"
                      >
                        {tenant.name}
                      </h4>
                    </div>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">slug: {tenant.slug}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    {getStatusBadge(tenant.status)}
                    {getTierBadge(tenant.tier)}
                  </div>
                </div>

                {/* Cloud & Resource details */}
                <div className="bg-slate-950/60 rounded-lg p-3 border border-slate-800/80 space-y-2 text-xs font-mono mb-4">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Server className="w-3.5 h-3.5 text-cyan-400" /> Provider:
                    </span>
                    <span className="text-slate-200 uppercase font-semibold">{tenant.provider} ({tenant.region})</span>
                  </div>

                  <div className="flex items-center justify-between text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Database className="w-3.5 h-3.5 text-indigo-400" /> Database:
                    </span>
                    <span className="text-slate-300 truncate max-w-[170px]" title={tenant.dbName}>
                      {tenant.dbName}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-teal-400" /> Replicas:
                    </span>
                    <span className="text-slate-200">{tenant.containerReplicas} container(s)</span>
                  </div>

                  <div className="flex items-center justify-between text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5 text-purple-400" /> Limits:
                    </span>
                    <span className="text-slate-300">{tenant.cpuLimit} / {tenant.memoryLimit}</span>
                  </div>
                </div>

                {/* Resource usage bars if active */}
                {tenant.status === 'active' && (
                  <div className="space-y-1.5 mb-4 text-[11px]">
                    <div className="flex justify-between text-slate-400 font-mono">
                      <span>CPU Load: {tenant.cpuUsagePercent}%</span>
                      <span>RAM: {tenant.memoryUsagePercent}%</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden flex">
                      <div 
                        className="bg-cyan-500 h-full rounded-full transition-all duration-500" 
                        style={{ width: `${tenant.cpuUsagePercent}%` }}
                      />
                    </div>
                  </div>
                )}

                {tenant.metadata?.failureReason && (
                  <div className="p-2 mb-3 bg-red-950/30 border border-red-800/40 rounded text-[11px] text-red-300">
                    <span className="font-semibold">Reason:</span> {tenant.metadata.failureReason}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                <div className="flex items-center space-x-1">
                  <button
                    id={`view-details-${tenant.id}`}
                    onClick={() => onSelectTenant(tenant)}
                    className="px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 transition"
                  >
                    Inspect
                  </button>

                  <button
                    id={`view-workflow-${tenant.id}`}
                    onClick={() => onViewWorkflowsForTenant(tenant)}
                    className="px-2.5 py-1 text-xs font-medium text-cyan-400 hover:text-cyan-300 bg-cyan-950/40 hover:bg-cyan-900/60 rounded border border-cyan-800/50 transition"
                  >
                    Temporal Workflow
                  </button>
                </div>

                <div className="flex items-center space-x-1">
                  {tenant.status === 'active' && (
                    <button
                      id={`suspend-tenant-${tenant.id}`}
                      onClick={() => onSuspendTenant(tenant)}
                      title="Suspend Tenant"
                      className="p-1.5 text-amber-400 hover:text-amber-300 hover:bg-amber-950/50 rounded transition"
                    >
                      <Pause className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {tenant.status === 'suspended' && (
                    <button
                      id={`resume-tenant-${tenant.id}`}
                      onClick={() => onResumeTenant(tenant)}
                      title="Resume Tenant"
                      className="p-1.5 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-950/50 rounded transition"
                    >
                      <Play className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {tenant.status !== 'deprovisioned' && tenant.status !== 'deprovisioning' && (
                    <button
                      id={`deprovision-tenant-${tenant.id}`}
                      onClick={() => onDeprovisionTenant(tenant)}
                      title="Deprovision Tenant (Triggers Saga Cleanup)"
                      className="p-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-950/50 rounded transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
