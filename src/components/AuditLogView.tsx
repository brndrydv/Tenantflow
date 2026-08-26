import React, { useState } from 'react';
import { AuditEvent } from '../types/tenantflow';
import { 
  Activity, 
  Search, 
  Filter, 
  ShieldCheck, 
  AlertTriangle, 
  Info, 
  CheckCircle2, 
  Clock, 
  Terminal,
  FileSpreadsheet
} from 'lucide-react';

interface AuditLogViewProps {
  auditEvents: AuditEvent[];
}

export const AuditLogView: React.FC<AuditLogViewProps> = ({ auditEvents }) => {
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');

  const filteredEvents = auditEvents.filter((ev) => {
    const matchesSearch =
      ev.eventType.toLowerCase().includes(search.toLowerCase()) ||
      ev.tenantName.toLowerCase().includes(search.toLowerCase()) ||
      ev.actor.toLowerCase().includes(search.toLowerCase()) ||
      JSON.stringify(ev.details).toLowerCase().includes(search.toLowerCase());
    
    const matchesSeverity = severityFilter === 'all' || ev.severity === severityFilter;

    return matchesSearch && matchesSeverity;
  });

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'success':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            SUCCESS
          </span>
        );
      case 'warn':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-500/10 text-amber-400 border border-amber-500/30">
            <AlertTriangle className="w-3 h-3 mr-1" />
            WARN
          </span>
        );
      case 'error':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-rose-500/10 text-rose-400 border border-rose-500/30">
            <AlertTriangle className="w-3 h-3 mr-1" />
            ERROR
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-blue-500/10 text-cyan-400 border border-blue-500/30">
            <Info className="w-3 h-3 mr-1" />
            INFO
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Controls & Search */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search audit trail by event type, tenant, actor, or payload..."
              className="w-full pl-9 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-cyan-500"
            />
          </div>

          <div className="flex items-center space-x-3">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="bg-slate-800 border border-slate-700 text-slate-200 text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-cyan-500"
            >
              <option value="all">All Severities</option>
              <option value="success">Success</option>
              <option value="info">Info</option>
              <option value="warn">Warn</option>
              <option value="error">Error</option>
            </select>
          </div>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center space-x-2">
            <Activity className="w-4 h-4 text-cyan-400" />
            <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-mono">
              Immutable Audit Events (internal/model/audit.go)
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-400">
            {filteredEvents.length} recorded events
          </span>
        </div>

        <div className="divide-y divide-slate-800/80">
          {filteredEvents.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 font-mono">
              No audit records matching filter criteria.
            </div>
          ) : (
            filteredEvents.map((ev) => (
              <div key={ev.id} className="p-4 hover:bg-slate-800/30 transition text-xs font-mono">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center space-x-2.5">
                    {getSeverityBadge(ev.severity)}
                    <span className="font-bold text-slate-100 font-mono">
                      {ev.eventType}
                    </span>
                    <span className="text-slate-500">|</span>
                    <span className="text-cyan-400">{ev.tenantName}</span>
                  </div>

                  <div className="flex items-center space-x-3 text-[11px] text-slate-400">
                    <span className="bg-slate-800 px-2 py-0.5 rounded text-slate-300">
                      Actor: {ev.actor}
                    </span>
                    <span>{new Date(ev.timestamp).toLocaleString()}</span>
                  </div>
                </div>

                <div className="mt-2 p-2.5 bg-slate-950/80 rounded border border-slate-800/80 text-[11px] text-slate-300 overflow-x-auto">
                  <div className="text-[10px] text-slate-500 uppercase font-semibold mb-1">
                    Event Details & Metadata Payload:
                  </div>
                  <pre className="text-slate-300 whitespace-pre-wrap">
                    {JSON.stringify(ev.details, null, 2)}
                  </pre>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
