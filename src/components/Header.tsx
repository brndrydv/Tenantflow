import React from 'react';
import { 
  Server, 
  Cpu, 
  Layers, 
  Terminal, 
  Database, 
  Activity, 
  Code2, 
  Plus, 
  RefreshCw,
  GitBranch
} from 'lucide-react';
import { SystemMetrics } from '../types/tenantflow';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  systemMetrics: SystemMetrics;
  onOpenProvisionModal: () => void;
  onRefreshData: () => void;
  isRefreshing: boolean;
  activeWorkflowsCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  systemMetrics,
  onOpenProvisionModal,
  onRefreshData,
  isRefreshing,
  activeWorkflowsCount,
}) => {
  const tabs = [
    { id: 'tenants', label: 'Tenants & Lifecycle', icon: Layers },
    { 
      id: 'workflows', 
      label: 'Temporal Workflows', 
      icon: GitBranch, 
      badge: activeWorkflowsCount > 0 ? activeWorkflowsCount : undefined 
    },
    { id: 'api-console', label: 'Go API Playground', icon: Terminal },
    { id: 'infrastructure', label: 'Docker & Postgres', icon: Database },
    { id: 'audit-logs', label: 'Go slog & Audit', icon: Activity },
    { id: 'codebase', label: 'Go Source Code', icon: Code2 },
  ];

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-slate-100 sticky top-0 z-30 shadow-md">
      {/* Top Banner with System Status */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          {/* Logo & Title */}
          <div className="flex items-center space-x-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-cyan-600 to-blue-500 flex items-center justify-center shadow-lg shadow-cyan-500/20 ring-1 ring-white/10">
              <Server className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-lg tracking-tight text-white font-mono">TenantFlow</span>
                <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                  Go 1.22 + Temporal SDK
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Multi-Tenant Cloud Orchestrator & Saga Workflow Engine
              </p>
            </div>
          </div>

          {/* Quick Metrics Bar & Action Buttons */}
          <div className="flex items-center flex-wrap gap-2 sm:gap-3">
            <div className="hidden lg:flex items-center space-x-4 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700/60 text-xs">
              <div className="flex items-center space-x-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span className="text-slate-300">Go API: <span className="font-mono text-emerald-400 font-medium">200 OK</span></span>
              </div>
              <div className="text-slate-600">|</div>
              <div className="flex items-center space-x-1.5">
                <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                <span className="text-slate-300">Temporal: <span className="font-mono text-cyan-300">{systemMetrics.activeTemporalWorkers} Workers</span></span>
              </div>
              <div className="text-slate-600">|</div>
              <div className="flex items-center space-x-1.5">
                <Database className="w-3.5 h-3.5 text-indigo-400" />
                <span className="text-slate-300">PG Pool: <span className="font-mono text-indigo-300">{systemMetrics.postgresConnections.active}/100</span></span>
              </div>
            </div>

            <button
              id="refresh-system-btn"
              onClick={onRefreshData}
              disabled={isRefreshing}
              className="p-2 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition cursor-pointer"
              title="Refresh Engine State"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-cyan-400' : ''}`} />
            </button>

            <button
              id="provision-tenant-header-btn"
              onClick={onOpenProvisionModal}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-semibold rounded-lg shadow-sm shadow-cyan-500/20 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Provision Tenant</span>
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-slate-800">
        <nav className="flex space-x-1 sm:space-x-4 overflow-x-auto py-1.5 no-scrollbar" aria-label="Tabs">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`nav-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-3 py-2 text-xs font-medium rounded-lg whitespace-nowrap transition cursor-pointer ${
                  isActive
                    ? 'bg-slate-800 text-cyan-400 shadow-inner border border-slate-700'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-cyan-500 text-slate-950 animate-bounce">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
