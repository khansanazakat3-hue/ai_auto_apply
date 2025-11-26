import React from 'react';
import { Job } from '../types';
import { Briefcase, MapPin, Building, ExternalLink, Zap } from 'lucide-react';

interface JobCardProps {
  job: Job;
  onApply: (job: Job) => void;
  isApplying: boolean;
}

export const JobCard: React.FC<JobCardProps> = ({ job, onApply, isApplying }) => {
  const getScoreColor = (score: number) => {
    if (score >= 85) return 'text-green-400 border-green-400/30 bg-green-400/10';
    if (score >= 70) return 'text-yellow-400 border-yellow-400/30 bg-yellow-400/10';
    return 'text-gray-400 border-gray-400/30 bg-gray-400/10';
  };

  return (
    <div className="bg-gray-800 border border-gray-700 rounded-xl p-5 hover:border-blue-500/50 transition-all duration-300 group relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-2xl -mr-16 -mt-16 group-hover:bg-blue-500/10 transition-all"></div>

      <div className="flex justify-between items-start mb-4 relative z-10">
        <div>
          <h3 className="text-lg font-bold text-white group-hover:text-blue-400 transition-colors">{job.title}</h3>
          <div className="flex items-center space-x-2 text-sm text-gray-400 mt-1">
            <Building size={14} />
            <span>{job.company}</span>
            <span className="text-gray-600">•</span>
            <MapPin size={14} />
            <span>{job.location}</span>
          </div>
        </div>
        <div className={`flex items-center space-x-1 px-2.5 py-1 rounded-full border text-xs font-bold ${getScoreColor(job.matchScore)}`}>
          <Zap size={12} />
          <span>{job.matchScore}% Match</span>
        </div>
      </div>

      <p className="text-sm text-gray-400 mb-4 line-clamp-2">
        {job.description}
      </p>

      {job.matchReason && (
        <div className="mb-4 text-xs text-gray-500 bg-gray-900/50 p-2 rounded border border-gray-800">
          <span className="font-semibold text-gray-400">AI Analysis:</span> {job.matchReason}
        </div>
      )}

      <div className="flex items-center justify-between pt-4 border-t border-gray-700 relative z-10">
        <span className="text-xs text-gray-500">{new Date(job.dateFound).toLocaleDateString()} via {job.source}</span>
        
        <div className="flex space-x-3">
            {job.url && (
                <a 
                href={job.url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-2 text-gray-400 hover:text-white transition-colors"
                title="View Source"
                >
                <ExternalLink size={18} />
                </a>
            )}
            
            <button 
                onClick={() => onApply(job)}
                disabled={isApplying || job.status === 'applied'}
                className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center space-x-2 transition-all ${
                job.status === 'applied' 
                    ? 'bg-green-600/20 text-green-500 cursor-default'
                    : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/20'
                }`}
            >
                {job.status === 'applied' ? (
                    <span>Applied</span>
                ) : (
                    <>
                    <span>Auto Apply</span>
                    <Zap size={14} className={isApplying ? 'animate-pulse' : ''} />
                    </>
                )}
            </button>
        </div>
      </div>
    </div>
  );
};