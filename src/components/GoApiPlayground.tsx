import React, { useState } from 'react';
import { 
  Terminal, 
  Play, 
  Copy, 
  Check, 
  Send, 
  Code2, 
  Server, 
  Layers, 
  Database,
  CheckCircle2,
  Clock,
  Github,
  ExternalLink
} from 'lucide-react';
import { Tenant } from '../types/tenantflow';

interface GoApiPlaygroundProps {
  tenants: Tenant[];
  onExecuteApiCall: (method: string, endpoint: string, body?: any) => Promise<{
    status: number;
    statusText: string;
    durationMs: number;
    data: any;
    goHandler: string;
    slogLogs: string[];
  }>;
}

export const GoApiPlayground: React.FC<GoApiPlaygroundProps> = ({
  tenants,
  onExecuteApiCall,
}) => {
  const [method, setMethod] = useState<'GET' | 'POST' | 'DELETE'>('GET');
  const [endpoint, setEndpoint] = useState('/api/v1/tenants');
  const [requestBody, setRequestBody] = useState(
    JSON.stringify(
      {
        name: 'Apex Robotics',
        slug: 'apex-robotics',
        tier: 'pro',
        provider: 'docker',
        region: 'docker-local',
        db_isolation: 'dedicated_db',
        env_vars: {
          NODE_ENV: 'production',
          FEATURE_FLAG_ML: 'true',
        },
      },
      null,
      2
    )
  );
  const [isLoading, setIsLoading] = useState(false);
  const [response, setResponse] = useState<any>({
    status: 200,
    statusText: 'OK',
    durationMs: 4,
    goHandler: 'internal/handler/tenant.go:ListTenants',
    data: {
      data: tenants.slice(0, 3),
      count: tenants.length,
    },
    slogLogs: [
      '{"time":"2026-08-25T07:15:00Z","level":"INFO","msg":"HTTP Request Completed","method":"GET","path":"/api/v1/tenants","status":200,"duration_ms":4,"request_id":"req-99a1b2"}',
    ],
  });
  const [copied, setCopied] = useState(false);

  const predefinedEndpoints = [
    {
      label: 'GET /api/v1/status (Engine Health)',
      method: 'GET',
      path: '/api/v1/status',
      body: '',
    },
    {
      label: 'GET /api/v1/tenants (List All Tenants)',
      method: 'GET',
      path: '/api/v1/tenants',
      body: '',
    },
    {
      label: 'POST /api/v1/tenants (Create & Dispatch Workflow)',
      method: 'POST',
      path: '/api/v1/tenants',
      body: JSON.stringify(
        {
          name: 'Quantum Horizon Labs',
          slug: 'quantum-horizon',
          tier: 'enterprise',
          provider: 'docker',
          region: 'docker-local',
          db_isolation: 'dedicated_db',
          env_vars: {
            NODE_ENV: 'production',
            SECURITY_LEVEL: 'strict',
          },
        },
        null,
        2
      ),
    },
    {
      label: 'POST /api/v1/tenants/:id/suspend',
      method: 'POST',
      path: tenants.length > 0 ? `/api/v1/tenants/${tenants[0].id}/suspend` : '/api/v1/tenants/tnt-9021-acme/suspend',
      body: JSON.stringify({ reason: 'Admin scheduled maintenance' }, null, 2),
    },
    {
      label: 'DELETE /api/v1/tenants/:id (Deprovision)',
      method: 'DELETE',
      path: tenants.length > 0 ? `/api/v1/tenants/${tenants[0].id}` : '/api/v1/tenants/tnt-9021-acme',
      body: '',
    },
    {
      label: 'GET /api/v1/audit-events',
      method: 'GET',
      path: '/api/v1/audit-events',
      body: '',
    },
  ];

  const handleSelectPredefined = (item: typeof predefinedEndpoints[0]) => {
    setMethod(item.method as any);
    setEndpoint(item.path);
    if (item.body) {
      setRequestBody(item.body);
    }
  };

  const handleSend = async () => {
    setIsLoading(true);
    let parsedBody;
    if (method !== 'GET' && requestBody.trim()) {
      try {
        parsedBody = JSON.parse(requestBody);
      } catch (err) {
        setResponse({
          status: 400,
          statusText: 'Bad Request',
          durationMs: 1,
          goHandler: 'internal/handler/respond.go:Error',
          data: { error: 'Invalid JSON payload format' },
          slogLogs: [
            `{"time":"${new Date().toISOString()}","level":"WARN","msg":"Failed to parse JSON body","error":"invalid character"}`,
          ],
        });
        setIsLoading(false);
        return;
      }
    }

    try {
      const res = await onExecuteApiCall(method, endpoint, parsedBody);
      setResponse(res);
    } catch (err: any) {
      setResponse({
        status: 500,
        statusText: 'Internal Server Error',
        durationMs: 10,
        goHandler: 'internal/handler/respond.go:Error',
        data: { error: err.message || 'Server error' },
        slogLogs: [`{"level":"ERROR","msg":"Internal execution failure"}`],
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getCurlSnippet = () => {
    let curl = `curl -X ${method} "http://localhost:8080${endpoint}" \\\n  -H "Content-Type: application/json"`;
    if (method !== 'GET' && requestBody.trim()) {
      curl += ` \\\n  -d '${requestBody.replace(/\n/g, '')}'`;
    }
    return curl;
  };

  const handleCopyCurl = () => {
    navigator.clipboard.writeText(getCurlSnippet());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner with GitHub Repository & Go CLI */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
            <Github className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold text-slate-100 font-mono">TenantFlow Pure Go API</span>
              <a
                href="https://github.com/brndrydv/Tenantflow"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-mono font-medium text-cyan-400 bg-cyan-950/60 hover:bg-cyan-900/80 border border-cyan-800 transition"
              >
                <span>github.com/brndrydv/Tenantflow</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>
            <p className="text-[11px] text-slate-400">
              Run locally via <code className="text-cyan-300">go run cmd/api/main.go</code> or use the <code className="text-cyan-300">tenantctl</code> CLI.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 text-xs font-mono">
          <span className="text-slate-400">CLI Tool:</span>
          <code className="bg-slate-950 px-2.5 py-1 rounded border border-slate-800 text-cyan-300">
            go run cmd/ctl/main.go list
          </code>
        </div>
      </div>

      {/* Quick Predefined Endpoints Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
        <div className="text-xs font-bold text-slate-300 uppercase tracking-wider font-mono mb-3 flex items-center gap-1.5">
          <Terminal className="w-4 h-4 text-cyan-400" /> Predefined Go REST API Endpoints
        </div>
        <div className="flex flex-wrap gap-2">
          {predefinedEndpoints.map((ep, idx) => (
            <button
              key={idx}
              onClick={() => handleSelectPredefined(ep)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition text-left cursor-pointer ${
                endpoint === ep.path && method === ep.method
                  ? 'bg-cyan-950/60 border-cyan-500/60 text-cyan-300'
                  : 'bg-slate-800/80 border-slate-700 hover:border-slate-600 text-slate-300'
              }`}
            >
              <span className={`font-bold mr-1.5 ${ep.method === 'GET' ? 'text-emerald-400' : ep.method === 'POST' ? 'text-cyan-400' : 'text-rose-400'}`}>
                {ep.method}
              </span>
              {ep.path}
            </button>
          ))}
        </div>
      </div>

      {/* Main Request / Response Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Request Panel */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-200 font-mono flex items-center gap-1.5">
                <Code2 className="w-4 h-4 text-cyan-400" /> HTTP Request (Go Server Router)
              </span>
              <button
                onClick={handleCopyCurl}
                className="inline-flex items-center space-x-1 text-[11px] font-mono text-slate-400 hover:text-slate-200 bg-slate-800 px-2 py-1 rounded border border-slate-700 transition"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy cURL'}</span>
              </button>
            </div>

            {/* Method + URL Input */}
            <div className="flex items-center space-x-2">
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as any)}
                className="bg-slate-800 border border-slate-700 text-xs font-mono font-bold text-cyan-400 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="DELETE">DELETE</option>
              </select>

              <input
                type="text"
                value={endpoint}
                onChange={(e) => setEndpoint(e.target.value)}
                placeholder="/api/v1/tenants"
                className="flex-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-xs font-mono text-slate-100 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />

              <button
                onClick={handleSend}
                disabled={isLoading}
                className="inline-flex items-center space-x-1.5 px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-bold rounded-lg shadow transition cursor-pointer"
              >
                {isLoading ? <Clock className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                <span>Send</span>
              </button>
            </div>

            {/* Request Body for POST/PUT */}
            {method !== 'GET' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-400 font-mono">
                  JSON Payload (application/json)
                </label>
                <textarea
                  rows={8}
                  value={requestBody}
                  onChange={(e) => setRequestBody(e.target.value)}
                  className="w-full p-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                />
              </div>
            )}

            {/* cURL Display */}
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-[11px] font-mono text-slate-400 overflow-x-auto">
              <div className="text-[10px] text-slate-500 uppercase font-semibold mb-1">Generated cURL command:</div>
              <pre className="text-slate-300 whitespace-pre-wrap">{getCurlSnippet()}</pre>
            </div>
          </div>
        </div>

        {/* Response Panel */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-200 font-mono flex items-center gap-1.5">
                <Server className="w-4 h-4 text-emerald-400" /> Go HTTP Response
              </span>
              {response && (
                <div className="flex items-center space-x-3 text-xs font-mono">
                  <span className={`px-2 py-0.5 rounded font-bold ${
                    response.status < 300 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                  }`}>
                    {response.status} {response.statusText}
                  </span>
                  <span className="text-slate-400">{response.durationMs} ms</span>
                </div>
              )}
            </div>

            {/* Go Handler Info */}
            {response?.goHandler && (
              <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-xs font-mono flex items-center justify-between text-slate-400">
                <span>Executed Go Handler:</span>
                <span className="text-cyan-400 font-semibold">{response.goHandler}</span>
              </div>
            )}

            {/* Response JSON Body */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-400 font-mono">
                Response Body (JSON)
              </label>
              <pre className="w-full p-3 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-emerald-400 max-h-72 overflow-y-auto whitespace-pre-wrap">
                {JSON.stringify(response?.data, null, 2)}
              </pre>
            </div>

            {/* Go slog logs */}
            {response?.slogLogs && response.slogLogs.length > 0 && (
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-400 font-mono">
                  Go slog Request Middleware Logs
                </label>
                <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg text-[11px] font-mono text-slate-300 space-y-1 overflow-x-auto">
                  {response.slogLogs.map((log: string, i: number) => (
                    <div key={i} className="text-cyan-300">{log}</div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
