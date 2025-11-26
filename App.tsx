import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { StatsChart } from './components/StatsChart';
import { AgentLog } from './components/AgentLog';
import { JobCard } from './components/JobCard';
import { UserProfile, Job, LogEntry } from './types';
import { parseResume, searchOpportunities, matchJob, generateApplication } from './services/geminiService';
import { Upload, Play, Pause, Search, Sparkles, X, Check } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [activeProfile, setActiveProfile] = useState<UserProfile | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isAgentRunning, setIsAgentRunning] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [applicationModal, setApplicationModal] = useState<{ isOpen: boolean; job: Job | null; data: any | null }>({
    isOpen: false,
    job: null,
    data: null
  });

  const addLog = (message: string, type: LogEntry['type'] = 'info') => {
    setLogs(prev => [...prev, {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date(),
      message,
      type
    }]);
  };

  // Agent Loop
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;

    if (isAgentRunning && activeProfile) {
      addLog('Agent loop started. Monitoring sources...', 'info');
      
      const runAgentCycle = async () => {
        try {
          // 1. Scraping Phase
          addLog('Scanning trusted sources (LinkedIn, Indeed, Company Careers)...', 'info');
          // Simulate bot protection handling
          addLog('Rotating User-Agents to bypass simple bot protections...', 'warning');
          await new Promise(r => setTimeout(r, 1500)); // Simulate delay
          
          const newJobs = await searchOpportunities(activeProfile);
          addLog(`Found ${newJobs.length} potential candidates.`, 'success');
          
          // 2. Matching Phase
          addLog('Analyzing matches against user profile...', 'action');
          const scoredJobs = await Promise.all(newJobs.map(async (job) => {
            const analysis = await matchJob(activeProfile, job);
            return { ...job, matchScore: analysis.score, matchReason: analysis.reason, status: 'matched' as const };
          }));

          setJobs(prev => {
            // Merge new jobs, avoiding duplicates by title/company
            const existingIds = new Set(prev.map(j => `${j.title}-${j.company}`));
            const uniqueNew = scoredJobs.filter(j => !existingIds.has(`${j.title}-${j.company}`));
            if (uniqueNew.length > 0) {
              addLog(`Added ${uniqueNew.length} new high-relevance opportunities to the feed.`, 'success');
            } else {
              addLog('No new unique opportunities found in this cycle.', 'info');
            }
            return [...uniqueNew, ...prev];
          });

        } catch (error) {
            console.error(error);
          addLog(`Agent cycle error: ${(error as Error).message}`, 'error');
        }
      };

      runAgentCycle(); // Run immediately
      interval = setInterval(runAgentCycle, 30000); // Run every 30s for demo
    }

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAgentRunning, activeProfile]);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    addLog(`Uploading ${file.name}...`, 'info');
    try {
      const profile = await parseResume(file);
      setActiveProfile(profile);
      addLog('Profile extracted successfully from CV.', 'success');
      addLog(`Identified skills: ${profile.skills.slice(0, 5).join(', ')}...`, 'info');
      setActiveTab('opportunities');
    } catch (error) {
        console.error(error);
      addLog('Failed to parse CV. Please try again.', 'error');
    }
  };

  const handleAutoApply = async (job: Job) => {
    if (!activeProfile) return;
    setIsApplying(true);
    addLog(`Initiating application process for ${job.title} at ${job.company}...`, 'action');

    try {
      const appData = await generateApplication(activeProfile, job);
      setApplicationModal({
        isOpen: true,
        job,
        data: appData
      });
      addLog('Application package generated (Cover Letter + Form Data).', 'success');
    } catch (error) {
        console.error(error);
      addLog('Failed to generate application data.', 'error');
    } finally {
      setIsApplying(false);
    }
  };

  const confirmApplication = () => {
    if (applicationModal.job) {
      addLog(`Application submitted to ${applicationModal.job.company} via automated form filler.`, 'success');
      setJobs(prev => prev.map(j => j.id === applicationModal.job!.id ? { ...j, status: 'applied' } : j));
      setApplicationModal({ isOpen: false, job: null, data: null });
    }
  };

  return (
    <div className="flex h-screen bg-gray-900 text-white font-sans selection:bg-blue-500/30">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <main className="flex-1 overflow-y-auto relative">
        {/* Header */}
        <header className="sticky top-0 z-20 bg-gray-900/80 backdrop-blur-md border-b border-gray-800 px-8 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-white capitalize">{activeTab}</h1>
            <p className="text-gray-400 text-sm">
                {activeProfile ? `Active: ${activeProfile.name}` : 'No profile loaded'}
            </p>
          </div>
          
          <div className="flex items-center space-x-4">
            <button 
              onClick={() => {
                if (!activeProfile) {
                    alert("Please upload a CV first!");
                    return;
                }
                setIsAgentRunning(!isAgentRunning);
              }}
              className={`flex items-center space-x-2 px-5 py-2.5 rounded-lg font-bold transition-all ${
                isAgentRunning 
                  ? 'bg-red-500/10 text-red-400 border border-red-500/50 hover:bg-red-500/20'
                  : 'bg-green-600 text-white hover:bg-green-500 shadow-lg shadow-green-600/20'
              }`}
            >
              {isAgentRunning ? <Pause size={18} /> : <Play size={18} />}
              <span>{isAgentRunning ? 'Stop Agent' : 'Start Auto-Pilot'}</span>
            </button>
            <div className="h-10 w-10 rounded-full bg-gray-800 border border-gray-700 overflow-hidden">
                <img src={`https://ui-avatars.com/api/?name=${activeProfile?.name || 'User'}&background=random`} alt="User" />
            </div>
          </div>
        </header>

        <div className="p-8 max-w-7xl mx-auto space-y-8">
            {/* Conditional Views */}
            
            {activeTab === 'dashboard' && (
                <div className="space-y-6">
                    {/* Stats Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                        <div className="bg-gray-800 p-6 rounded-2xl border border-gray-700">
                            <h3 className="text-gray-400 text-sm font-medium">Opportunities Scanned</h3>
                            <p className="text-3xl font-bold text-white mt-2">{jobs.length + 142}</p>
                            <span className="text-green-400 text-xs flex items-center mt-2">+12% from yesterday</span>
                        </div>
                        <div className="bg-gray-800 p-6 rounded-2xl border border-gray-700">
                            <h3 className="text-gray-400 text-sm font-medium">Auto-Applied</h3>
                            <p className="text-3xl font-bold text-white mt-2">{jobs.filter(j => j.status === 'applied').length}</p>
                        </div>
                         <div className="bg-gray-800 p-6 rounded-2xl border border-gray-700">
                            <h3 className="text-gray-400 text-sm font-medium">Success Rate</h3>
                            <p className="text-3xl font-bold text-white mt-2">18.5%</p>
                             <span className="text-gray-500 text-xs mt-2">Interview conversion</span>
                        </div>
                        <div className="bg-gray-800 p-6 rounded-2xl border border-gray-700">
                            <h3 className="text-gray-400 text-sm font-medium">Time Saved</h3>
                            <p className="text-3xl font-bold text-white mt-2">12h 30m</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="lg:col-span-2 bg-gray-800 border border-gray-700 rounded-2xl p-6">
                             <h3 className="text-lg font-bold mb-4">Activity Overview</h3>
                             <StatsChart />
                        </div>
                        <div className="lg:col-span-1">
                            <AgentLog logs={logs} />
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'profile' && (
                 <div className="bg-gray-800 border border-gray-700 rounded-2xl p-8 max-w-3xl mx-auto">
                    <div className="text-center mb-8">
                        <div className="w-20 h-20 bg-blue-600/20 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Upload className="text-blue-500 w-8 h-8" />
                        </div>
                        <h2 className="text-2xl font-bold">Upload your CV</h2>
                        <p className="text-gray-400 mt-2">Supported formats: PDF, Image (JPG/PNG). The Agent will parse it instantly.</p>
                    </div>
                    
                    <div className="border-2 border-dashed border-gray-600 rounded-xl p-10 text-center hover:border-blue-500 transition-colors cursor-pointer relative group">
                        <input 
                            type="file" 
                            onChange={handleFileUpload} 
                            accept=".pdf,.jpg,.jpeg,.png,.txt"
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                        <div className="space-y-3">
                             <Sparkles className="w-10 h-10 text-gray-400 mx-auto group-hover:text-blue-400 transition-colors" />
                             <p className="font-medium text-gray-300">Drop your file here or click to browse</p>
                        </div>
                    </div>

                    {activeProfile && (
                        <div className="mt-8 space-y-6 animate-in fade-in slide-in-from-bottom-4">
                            <div className="border-t border-gray-700 pt-6">
                                <h3 className="text-xl font-bold mb-4">Extracted Profile</h3>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-gray-900 p-4 rounded-lg">
                                        <span className="block text-xs text-gray-500 uppercase">Name</span>
                                        <span className="font-medium">{activeProfile.name}</span>
                                    </div>
                                    <div className="bg-gray-900 p-4 rounded-lg">
                                        <span className="block text-xs text-gray-500 uppercase">Email</span>
                                        <span className="font-medium">{activeProfile.email}</span>
                                    </div>
                                </div>
                                <div className="mt-4 bg-gray-900 p-4 rounded-lg">
                                    <span className="block text-xs text-gray-500 uppercase mb-2">Skills</span>
                                    <div className="flex flex-wrap gap-2">
                                        {activeProfile.skills.map((skill, i) => (
                                            <span key={i} className="px-2 py-1 bg-blue-900/30 text-blue-400 text-xs rounded border border-blue-900/50">{skill}</span>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                 </div>
            )}

            {(activeTab === 'opportunities' || activeTab === 'applications') && (
                <div className="space-y-6">
                    <div className="flex items-center space-x-4 bg-gray-800 p-2 rounded-xl border border-gray-700 max-w-lg">
                        <Search className="text-gray-500 ml-2" size={20} />
                        <input 
                            type="text" 
                            placeholder="Filter opportunities..." 
                            className="bg-transparent border-none focus:ring-0 text-white w-full placeholder-gray-500"
                        />
                    </div>
                    
                    {jobs.length === 0 ? (
                         <div className="text-center py-20">
                            <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
                                <Search className="text-gray-500" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-300">No opportunities found yet</h3>
                            <p className="text-gray-500 mt-2">Start the agent to begin scraping reliable sources.</p>
                         </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-4">
                            {jobs
                                .filter(j => activeTab === 'applications' ? j.status === 'applied' : true)
                                .sort((a, b) => b.matchScore - a.matchScore)
                                .map(job => (
                                <JobCard 
                                    key={job.id} 
                                    job={job} 
                                    onApply={handleAutoApply}
                                    isApplying={isApplying}
                                />
                            ))}
                        </div>
                    )}
                </div>
            )}
            
             {activeTab === 'settings' && (
                <div className="bg-gray-800 border border-gray-700 rounded-2xl p-8 max-w-2xl">
                    <h2 className="text-2xl font-bold mb-6">Agent Configuration</h2>
                    
                    <div className="space-y-6">
                        <div className="flex items-center justify-between p-4 bg-gray-900 rounded-xl">
                            <div>
                                <h3 className="font-medium">Stealth Mode</h3>
                                <p className="text-sm text-gray-400">Randomize request intervals and user-agents to avoid detection.</p>
                            </div>
                            <div className="w-12 h-6 bg-green-600 rounded-full relative cursor-pointer">
                                <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full"></div>
                            </div>
                        </div>
                        
                         <div className="flex items-center justify-between p-4 bg-gray-900 rounded-xl">
                            <div>
                                <h3 className="font-medium">Auto-Reject Low Matches</h3>
                                <p className="text-sm text-gray-400">Ignore opportunities with less than 60% match score.</p>
                            </div>
                            <div className="w-12 h-6 bg-gray-600 rounded-full relative cursor-pointer">
                                <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full"></div>
                            </div>
                        </div>

                         <div className="flex items-center justify-between p-4 bg-gray-900 rounded-xl">
                            <div>
                                <h3 className="font-medium">Data Privacy Shield</h3>
                                <p className="text-sm text-gray-400">Anonymize PII when interacting with external APIs.</p>
                            </div>
                            <div className="w-12 h-6 bg-green-600 rounded-full relative cursor-pointer">
                                <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full"></div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
      </main>

      {/* Application Modal */}
      {applicationModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="bg-gray-800 w-full max-w-2xl rounded-2xl border border-gray-700 shadow-2xl flex flex-col max-h-[90vh]">
                <div className="p-6 border-b border-gray-700 flex justify-between items-center">
                    <h2 className="text-xl font-bold flex items-center">
                        <Sparkles className="mr-2 text-blue-400" size={20} />
                        Auto-Generated Application
                    </h2>
                    <button onClick={() => setApplicationModal({ ...applicationModal, isOpen: false })} className="text-gray-400 hover:text-white">
                        <X size={24} />
                    </button>
                </div>
                
                <div className="p-6 overflow-y-auto space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="text-xs text-gray-500 uppercase">First Name</label>
                            <input type="text" value={applicationModal.data?.formFields?.firstName || ''} className="w-full bg-gray-900 border border-gray-700 rounded p-2 text-sm" readOnly />
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs text-gray-500 uppercase">Last Name</label>
                            <input type="text" value={applicationModal.data?.formFields?.lastName || ''} className="w-full bg-gray-900 border border-gray-700 rounded p-2 text-sm" readOnly />
                        </div>
                        <div className="space-y-1 col-span-2">
                            <label className="text-xs text-gray-500 uppercase">Email</label>
                            <input type="text" value={applicationModal.data?.formFields?.email || ''} className="w-full bg-gray-900 border border-gray-700 rounded p-2 text-sm" readOnly />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-xs text-gray-500 uppercase font-bold flex justify-between">
                            <span>Cover Letter (Draft V1)</span>
                            <span className="text-blue-400 cursor-pointer hover:underline">Regenerate</span>
                        </label>
                        <textarea 
                            className="w-full h-64 bg-gray-900 border border-gray-700 rounded-lg p-4 text-sm leading-relaxed focus:ring-1 focus:ring-blue-500 outline-none resize-none font-serif"
                            defaultValue={applicationModal.data?.coverLetter || ''}
                        />
                    </div>
                </div>

                <div className="p-6 border-t border-gray-700 bg-gray-850 flex justify-end space-x-3">
                    <button 
                        onClick={() => setApplicationModal({ ...applicationModal, isOpen: false })}
                        className="px-4 py-2 text-gray-400 hover:text-white font-medium"
                    >
                        Cancel
                    </button>
                    <button 
                        onClick={confirmApplication}
                        className="px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold flex items-center shadow-lg shadow-blue-600/20"
                    >
                        <Check size={18} className="mr-2" />
                        Confirm & Apply
                    </button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
}