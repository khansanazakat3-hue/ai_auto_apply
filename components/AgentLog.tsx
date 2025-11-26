import React, { useEffect, useRef } from 'react';
import { LogEntry } from '../types';
import { Terminal, CheckCircle, AlertTriangle, ShieldAlert } from 'lucide-react';

interface AgentLogProps {
  logs: LogEntry[];
}

export const AgentLog: React.FC<AgentLogProps> = ({ logs }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden flex flex-col h-96 shadow-2xl">
      <div className="px-4 py-3 bg-gray-800 border-b border-gray-700 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Terminal size={16} className="text-gray-400" />
          <span className="text-sm font-mono text-gray-300">Agent Activity Log</span>
        </div>
        <div className="flex space-x-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-red-500/20 border border-red-500/50"></div>
          <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/20 border border-yellow-500/50"></div>
          <div className="w-2.5 h-2.5 rounded-full bg-green-500/20 border border-green-500/50"></div>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-3 font-mono text-xs">
        {logs.length === 0 && (
          <div className="text-gray-600 text-center italic mt-10">Agent initialized. Waiting for commands...</div>
        )}
        {logs.map((log) => (
          <div key={log.id} className="flex items-start space-x-3 animate-in fade-in slide-in-from-left-2 duration-300">
            <span className="text-gray-600 min-w-[60px]">{log.timestamp.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second:'2-digit' })}</span>
            <div className="flex-1">
              <span className={`
                ${log.type === 'info' ? 'text-blue-400' : ''}
                ${log.type === 'success' ? 'text-green-400' : ''}
                ${log.type === 'warning' ? 'text-yellow-400' : ''}
                ${log.type === 'error' ? 'text-red-400' : ''}
                ${log.type === 'action' ? 'text-purple-400' : ''}
              `}>
                {log.type === 'warning' && <ShieldAlert size={12} className="inline mr-1 mb-0.5" />}
                {log.type === 'success' && <CheckCircle size={12} className="inline mr-1 mb-0.5" />}
                {log.message}
              </span>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};