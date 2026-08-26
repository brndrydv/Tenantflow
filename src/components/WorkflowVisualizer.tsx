import React, { useState } from 'react';
import { 
  WorkflowInstance, 
  WorkflowStep, 
  WorkflowStatus 
} from '../types/tenantflow';
import { 
  GitBranch, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  RotateCcw, 
  Terminal, 
  Layers, 
  ShieldAlert, 
  Play, 
  FileText,
  Activity,
  ArrowRight,
  Server
} from 'lucide-react';

interface WorkflowVisualizerProps {
  workflows: WorkflowInstance[];
  selectedWorkflowId?: string;
  onSelectWorkflow: (id: string) => void;
}

export const WorkflowVisualizer: React.FC<WorkflowVisualizerProps> = ({
  workflows,
  selectedWorkflowId,
  onSelectWorkflow,
}) => {
  const activeWf = workflows.find((w) => w.id === selectedWorkflowId) || workflows[0];
  const [logFilter, setLogFilter] = useState('');

  const getStatusBadge = (status: WorkflowStatus) => {
    switch (status) {
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
            COMPLETED
          </span>
        );
      case 'RUNNING':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
            <Clock className="w-3.5 h-3.5 mr-1 animate-spin" />
            RUNNING
          </span>
        );
      case 'COMPENSATING':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30 animate-pulse">
            <RotateCcw className="w-3.5 h-3.5 mr-1 animate-spin" />
            SAGA COMPENSATING
          </span>
        );
      case 'ROLLED_BACK':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-500/10 text-red-400 border border-red-500/30">
            <ShieldAlert className="w-3.5 h-3.5 mr-1" />
            ROLLED BACK
          </span>
        );
      case 'FAILED':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-500/10 text-red-400 border border-red-500/30">
            <AlertCircle className="w-3.5 h-3.5 mr-1" />
            FAILED
          </span>
        );
      default:
        return <span className="text-xs text-slate-400">{status}</span>;
    }
  };

  const getStepIcon = (step: WorkflowStep) => {
    switch (step.status) {
      case 'COMPLETED':
        return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      case 'RUNNING':
        return <Clock className="w-4 h-4 text-cyan-400 animate-spin" />;
      case 'FAILED':
        return <AlertCircle className="w-4 h-4 text-rose-400" />;
      case 'COMPENSATED':
        return <RotateCcw className="w-4 h-4 text-amber-400" />;
      default:
        return <span className="w-2.5 h-2.5 rounded-full bg-slate-600" />;
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Workflows List Column */}
      <div className="lg:col-span-4 space-y-3">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <GitBranch className="w-4 h-4 text-cyan-400" />
              <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-mono">
                Temporal Workflows
              </h3>
            </div>
            <span className="text-xs font-mono text-slate-400">
              {workflows.length} Execution(s)
            </span>
          </div>

          <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
            {workflows.map((wf) => (
              <div
                key={wf.id}
                id={`wf-item-${wf.id}`}
                onClick={() => onSelectWorkflow(wf.id)}
                className={`p-3 rounded-lg border cursor-pointer transition text-xs font-mono ${
                  activeWf?.id === wf.id
                    ? 'bg-slate-800 border-cyan-500/60 shadow-sm shadow-cyan-500/10'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-semibold text-slate-100 truncate max-w-[170px]" title={wf.tenantName}>
                    {wf.tenantName}
                  </span>
                  {getStatusBadge(wf.status)}
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  ID: <span className="text-cyan-400">{wf.id}</span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-500 mt-1">
                  <span>Type: {wf.workflowType}</span>
                  <span>{new Date(wf.startedAt).toLocaleTimeString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Workflow Execution DAG & Logs Detail Column */}
      <div className="lg:col-span-8 space-y-6">
        {activeWf ? (
          <>
            {/* Workflow Header Card */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
                <div>
                  <div className="flex items-center space-x-2.5">
                    <h2 className="text-sm font-bold text-slate-100 font-mono">
                      {activeWf.workflowType}
                    </h2>
                    {getStatusBadge(activeWf.status)}
                  </div>
                  <p className="text-xs text-slate-400 font-mono mt-1">
                    WorkflowID: <span className="text-cyan-300">{activeWf.id}</span> | RunID: <span className="text-slate-300">{activeWf.runId}</span>
                  </p>
                </div>
                <div className="text-right text-xs font-mono text-slate-400">
                  <div>TaskQueue: <span className="text-slate-200">{activeWf.taskQueue}</span></div>
                  <div>Started: {new Date(activeWf.startedAt).toLocaleTimeString()}</div>
                </div>
              </div>

              {/* DAG Steps Timeline */}
              <div className="pt-5">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider font-mono mb-4 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-cyan-400" /> Activity Execution Pipeline (Go Worker)
                </h4>

                <div className="space-y-3">
                  {activeWf.steps.map((step, idx) => (
                    <div
                      key={step.id}
                      id={`step-card-${step.id}`}
                      className={`p-3.5 rounded-xl border text-xs font-mono transition ${
                        step.status === 'COMPLETED'
                          ? 'bg-slate-950/80 border-emerald-500/30'
                          : step.status === 'RUNNING'
                          ? 'bg-cyan-950/20 border-cyan-500/50 ring-1 ring-cyan-500/20'
                          : step.status === 'FAILED'
                          ? 'bg-rose-950/20 border-rose-500/40'
                          : step.status === 'COMPENSATED'
                          ? 'bg-amber-950/20 border-amber-500/40'
                          : 'bg-slate-950/40 border-slate-800 text-slate-500'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start space-x-3">
                          <div className="mt-0.5">{getStepIcon(step)}</div>
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="font-bold text-slate-100">
                                {idx + 1}. {step.activityName}
                              </span>
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400">
                                Attempt {step.retryCount + 1}/{step.maxRetries}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              {step.description}
                            </p>
                            {step.errorMessage && (
                              <p className="text-[11px] text-rose-400 font-semibold mt-1">
                                Error: {step.errorMessage}
                              </p>
                            )}
                            {step.compensationActivity && step.status === 'COMPENSATED' && (
                              <p className="text-[11px] text-amber-400 font-semibold mt-1 flex items-center gap-1">
                                <RotateCcw className="w-3 h-3" /> Compensated by: {step.compensationActivity}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="text-right text-[11px] text-slate-400">
                          {step.durationMs ? (
                            <span className="font-mono text-cyan-300">{step.durationMs}ms</span>
                          ) : step.status === 'RUNNING' ? (
                            <span className="text-cyan-400 animate-pulse">Running...</span>
                          ) : (
                            <span>Pending</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Go Temporal Slog Execution Console Logs */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
              <div className="px-4 py-3 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center space-x-2 text-xs font-mono text-slate-300">
                  <Terminal className="w-4 h-4 text-cyan-400" />
                  <span className="font-bold">Temporal Worker Go slog Stream</span>
                </div>
                <span className="text-[10px] font-mono text-slate-500">Real-time Activity Events</span>
              </div>

              <div className="p-4 font-mono text-xs text-slate-300 max-h-64 overflow-y-auto space-y-1.5 bg-slate-950/90">
                {activeWf.executionLogs.map((log, idx) => (
                  <div 
                    key={idx} 
                    className={`leading-relaxed ${
                      log.includes('[ERROR]')
                        ? 'text-rose-400'
                        : log.includes('[WARN]')
                        ? 'text-amber-400'
                        : log.includes('successfully') || log.includes('COMPLETED')
                        ? 'text-emerald-400'
                        : 'text-slate-300'
                    }`}
                  >
                    {log}
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="p-12 text-center bg-slate-900 border border-slate-800 rounded-xl">
            <GitBranch className="w-10 h-10 text-slate-600 mx-auto mb-2" />
            <p className="text-xs text-slate-400">Select a workflow from the list to inspect execution.</p>
          </div>
        )}
      </div>
    </div>
  );
};
