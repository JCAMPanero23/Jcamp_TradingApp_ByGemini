import React, { useEffect, useRef } from 'react';
import { LogMessage } from '../types';
import { Terminal, Activity, Server, ArrowRightLeft } from 'lucide-react';

interface BridgeConsoleProps {
  logs: LogMessage[];
}

const BridgeConsole: React.FC<BridgeConsoleProps> = ({ logs }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div className="flex flex-col h-full bg-slate-900 border border-slate-700 rounded-lg overflow-hidden shadow-xl">
      <div className="bg-slate-800 px-4 py-2 border-b border-slate-700 flex items-center justify-between">
        <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-emerald-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">ZeroMQ Bridge Log</h3>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-slate-400">
            <span className="flex items-center gap-1"><Server className="w-3 h-3"/> localhost:5555</span>
            <span className="flex items-center gap-1"><Activity className="w-3 h-3 text-emerald-500"/> Active</span>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto p-2 font-mono text-xs space-y-1">
        {logs.length === 0 && (
            <div className="text-slate-500 text-center mt-10">Waiting for connection...</div>
        )}
        {logs.map((log) => (
          <div key={log.id} className={`flex gap-3 hover:bg-slate-800/50 p-1 rounded ${log.type === 'trade' ? 'bg-blue-900/10' : ''}`}>
            <span className="text-slate-500 shrink-0 w-16">{log.timestamp}</span>
            <span className={`font-bold w-12 shrink-0 ${
                log.source === 'BRAIN' ? 'text-indigo-400' : 
                log.source === 'HAND' ? 'text-orange-400' : 'text-slate-400'
            }`}>
                [{log.source}]
            </span>
            <span className={`break-all ${
                log.type === 'error' ? 'text-rose-400' : 
                log.type === 'trade' ? 'text-blue-300' : 'text-slate-300'
            }`}>
                {log.source !== 'SYSTEM' && <ArrowRightLeft className="w-3 h-3 inline mr-1 opacity-50"/>}
                {log.message}
            </span>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};

export default BridgeConsole;