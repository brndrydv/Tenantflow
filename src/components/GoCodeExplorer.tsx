import React, { useState } from 'react';
import { 
  FileCode, 
  Copy, 
  Check, 
  Download, 
  Folder, 
  Code2, 
  Layers, 
  Terminal, 
  Search,
  ExternalLink,
  Github,
  GitFork
} from 'lucide-react';
import { GO_CODEBASE_FILES, GoSourceFile } from '../data/goCodebase';

export const GoCodeExplorer: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<GoSourceFile>(GO_CODEBASE_FILES[0]);
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);

  const filteredFiles = GO_CODEBASE_FILES.filter(
    (f) =>
      f.name.toLowerCase().includes(search.toLowerCase()) ||
      f.path.toLowerCase().includes(search.toLowerCase()) ||
      f.category.toLowerCase().includes(search.toLowerCase())
  );

  const handleCopy = () => {
    navigator.clipboard.writeText(selectedFile.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([selectedFile.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = selectedFile.path.split('/').pop() || 'file.go';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* File Tree / List */}
      <div className="lg:col-span-4 space-y-4">
        {/* GitHub Official Repository Card */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 border border-cyan-500/30 rounded-xl p-3.5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              <Github className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-bold text-slate-100 font-mono">GitHub Repository</span>
            </div>
            <a
              href="https://github.com/brndrydv/Tenantflow"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-mono font-medium text-cyan-400 bg-cyan-950/60 hover:bg-cyan-900/80 border border-cyan-800 transition"
            >
              <span>brndrydv/Tenantflow</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <p className="text-[11px] text-slate-400 mb-2">
            Full pure Go codebase, Temporal SAGAs, and Docker Compose configurations.
          </p>
          <div className="flex items-center justify-between bg-slate-950/80 rounded-lg p-1.5 px-2 border border-slate-800 text-[11px] font-mono text-slate-300">
            <span className="truncate text-cyan-300">git clone https://github.com/brndrydv/Tenantflow.git</span>
            <button
              onClick={() => {
                navigator.clipboard.writeText('git clone https://github.com/brndrydv/Tenantflow.git');
                alert('Copied git clone command!');
              }}
              className="ml-2 text-slate-400 hover:text-white shrink-0 cursor-pointer"
              title="Copy git clone"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Folder className="w-4 h-4 text-cyan-400" />
              <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-mono">
                Go Project Structure
              </h3>
            </div>
            <span className="text-xs font-mono text-cyan-400">Go 1.22</span>
          </div>

          {/* Search box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter Go files..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs font-mono text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-cyan-500"
            />
          </div>

          {/* File list */}
          <div className="space-y-1.5 max-h-[560px] overflow-y-auto pr-1">
            {filteredFiles.map((file) => (
              <button
                key={file.path}
                onClick={() => setSelectedFile(file)}
                className={`w-full text-left p-2.5 rounded-lg border transition text-xs font-mono cursor-pointer flex items-center justify-between ${
                  selectedFile.path === file.path
                    ? 'bg-slate-800 border-cyan-500/60 text-cyan-300 shadow-sm'
                    : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700 text-slate-300'
                }`}
              >
                <div className="flex items-center space-x-2 truncate">
                  <FileCode className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <div className="truncate">
                    <div className="font-semibold text-slate-200 truncate">{file.name}</div>
                    <div className="text-[10px] text-slate-400 truncate">{file.path}</div>
                  </div>
                </div>
                <span className="text-[9px] px-1.5 py-0.5 rounded uppercase font-semibold bg-slate-800 text-slate-400 shrink-0 ml-2">
                  {file.category}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Code Viewer Panel */}
      <div className="lg:col-span-8 space-y-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
          {/* File Header */}
          <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-950/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center space-x-2">
                <FileCode className="w-4 h-4 text-cyan-400" />
                <span className="font-bold text-slate-100 font-mono text-xs">
                  {selectedFile.path}
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-950/60 text-cyan-300 border border-cyan-800 font-mono">
                  {selectedFile.category}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {selectedFile.description}
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={handleCopy}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-mono font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy'}</span>
              </button>

              <button
                onClick={handleDownload}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-mono font-medium text-cyan-400 hover:text-cyan-300 bg-cyan-950/40 hover:bg-cyan-900/60 rounded-lg border border-cyan-800/50 transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>
            </div>
          </div>

          {/* Code Viewer with Line Numbers */}
          <div className="p-4 bg-slate-950 font-mono text-xs text-slate-200 overflow-x-auto max-h-[640px] overflow-y-auto leading-relaxed">
            <pre className="text-slate-300 whitespace-pre">
              {selectedFile.code}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
