'use client';
import { motion, AnimatePresence } from 'framer-motion';
import { useResumeStore, ResumeData } from '@/store/useResumeStore';
import { Check, ChevronDown, ChevronUp, FileText, Phone, MoreHorizontal, AlertCircle, ArrowUpRight, Sparkles, CheckCircle2, RotateCw } from 'lucide-react';
import { useState, useMemo, useEffect } from 'react';
import { CallModal } from './CallModal';
import { cn } from '@/lib/utils';



export function ResultsTable() {
    const { resumes, isAnalyzing, filters, visibleColumns, setActiveCallCandidate } = useResumeStore();
    const [expandedRow, setExpandedRow] = useState<string | null>(null);
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const { updateResume, jobDescription } = useResumeStore();
    const [isCampaignRunning, setIsCampaignRunning] = useState(false);

    // Stop Control
    const shouldStopRef = useState({ current: false })[0];

    // Polling Mechanism for Active Calls
    useEffect(() => {
        const pollInterval = setInterval(async () => {
            // Find candidates who are actively being called
            const activeCalls = resumes.filter(r =>
                r.callId && (r.outreachStatus === 'calling' || r.outreachStatus === 'contacted')
            );

            if (activeCalls.length === 0) return;

            for (const candidate of activeCalls) {
                try {
                    const res = await fetch(`/api/outreach/status?call_id=${candidate.callId}`);
                    if (res.ok) {
                        const data = await res.json();

                        // Check if call is finished
                        if (data.status === 'completed') {
                            const analysis = data.analysis || {};

                            // Determine interest level from summary/analysis (simple heuristic)
                            // In a real app, the AI analysis would return a structured field for this.
                            let interest: 'high' | 'medium' | 'low' | 'neutral' = 'neutral';
                            const text = (data.summary || '').toLowerCase();
                            if (text.includes('highly interested') || text.includes('great fit')) interest = 'high';
                            else if (text.includes('not interested') || text.includes('hang up')) interest = 'low';
                            else if (text.includes('interested')) interest = 'medium';

                            updateResume(candidate.id, {
                                outreachStatus: 'completed',
                                callSummary: data.summary || "Call completed. Summary processing...",
                                interestLevel: interest
                            });
                        }
                        // If it failed or other end states
                        else if (data.status === 'error' || data.status === 'failed') {
                            updateResume(candidate.id, { outreachStatus: 'error' });
                        }
                    }
                } catch (e) {
                    console.error("Polling error", e);
                }
            }
        }, 2000); // Poll every 2 seconds for faster updates

        return () => clearInterval(pollInterval);
    }, [resumes, updateResume]);

    const stopCampaign = () => {
        shouldStopRef.current = true;
        setIsCampaignRunning(false); // UI update immediate
    };

    const initiateCampaign = async () => {
        if (selected.size === 0) return;
        setIsCampaignRunning(true);
        shouldStopRef.current = false;

        const candidatesToCall = resumes.filter(r => selected.has(r.id));

        // Sequential Call Dispatch
        for (const candidate of candidatesToCall) {
            // STOP CHECK
            if (shouldStopRef.current) break;

            updateResume(candidate.id, { outreachStatus: 'calling' });

            try {
                // Dispatch Call
                const response = await fetch('/api/outreach/call', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        phoneNumber: candidate.phone,
                        candidateName: candidate.candidateName,
                        summary: candidate.summary,
                        skills: candidate.skills?.join(', ') || 'General Tech'
                    })
                });

                if (response.ok) {
                    const data = await response.json();
                    updateResume(candidate.id, {
                        outreachStatus: 'calling', // Keep as calling to trigger polling
                        callId: data.call_id
                    });
                } else {
                    updateResume(candidate.id, { outreachStatus: 'error' });
                }

            } catch (e) {
                console.error(e);
                updateResume(candidate.id, { outreachStatus: 'error' });
            }

            // Small delay between dispatches
            await new Promise(r => setTimeout(r, 1000));
        }
        setIsCampaignRunning(false);
    };

    // Advanced Filtering Logic
    const filteredResumes = useMemo(() => {
        return resumes.filter(r => {
            // 1. Search Query
            if (filters.searchQuery) {
                const q = filters.searchQuery.toLowerCase();
                const textMatch =
                    r.candidateName?.toLowerCase().includes(q) ||
                    r.skills?.some(s => s.toLowerCase().includes(q)) ||
                    r.filename.toLowerCase().includes(q);
                if (!textMatch) return false;
            }

            // 2. Score Threshold
            if (filters.minMatchScore > 0 && (r.matchScore || 0) < filters.minMatchScore) return false;

            // 3. Experience
            if (filters.minExperience > 0 && (r.experienceYears || 0) < filters.minExperience) return false;

            // 4. Visa
            if (filters.visaStatuses.length > 0) {
                if (!r.visaStatus) return false;
                // Simple included check; in real app might need fuzzier matching
                if (!filters.visaStatuses.some(status => r.visaStatus?.includes(status))) return false;
            }

            return true;
        });
    }, [resumes, filters]);

    const toggleSelect = (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        const newSelected = new Set(selected);
        if (newSelected.has(id)) newSelected.delete(id);
        else newSelected.add(id);
        setSelected(newSelected);
    };

    const toggleAll = () => {
        if (selected.size === filteredResumes.length) setSelected(new Set());
        else setSelected(new Set(filteredResumes.map(r => r.id)));
    };

    const stopOneCall = async (e: React.MouseEvent, callId: string, candidateId: string) => {
        e.stopPropagation();

        // Optimistic update: Keep status as 'calling' so polling continues, but update text
        updateResume(candidateId, { callSummary: 'Disconnecting...' });

        try {
            await fetch('/api/outreach/stop', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ call_id: callId })
            });

            // Immediate check (optional, polling will catch it too, but this makes it snappier)
            try {
                const res = await fetch(`/api/outreach/status?call_id=${callId}`);
                if (res.ok) {
                    const data = await res.json();

                    // Only mark completed if we have a summary or if status is definitely completed
                    if (data.status === 'completed' && data.summary) {
                        let interest: 'high' | 'medium' | 'low' | 'neutral' = 'neutral';
                        const text = (data.summary || '').toLowerCase();
                        if (text.includes('highly interested') || text.includes('great fit')) interest = 'high';
                        else if (text.includes('not interested') || text.includes('hang up')) interest = 'low';
                        else if (text.includes('interested')) interest = 'medium';

                        updateResume(candidateId, {
                            outreachStatus: 'completed',
                            callSummary: data.summary,
                            interestLevel: interest
                        });
                    }
                }
            } catch (err) { console.error("Immediate status check failed", err); }

        } catch (e) {
            console.error(e);
            updateResume(candidateId, { outreachStatus: 'error', callSummary: 'Failed to disconnect.' });
        }
    };

    if (resumes.length === 0) {
        return (
            <div className="w-full h-64 flex flex-col items-center justify-center text-muted-foreground/50 border-t border-white/5 font-light tracking-wide">
                <div className="p-4 bg-white/5 rounded-full mb-4 animate-pulse-slow">
                    <FileText className="w-8 h-8 opacity-40" />
                </div>
                <p>Awaiting documents...</p>
            </div>
        );
    }

    return (
        <div className="w-full overflow-hidden bg-white/[0.02] border-t border-white/5 backdrop-blur-xl relative">

            {/* Campaign Selection Bar */}
            <AnimatePresence>
                {selected.size > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="absolute top-0 left-0 right-0 z-20 bg-primary/10 backdrop-blur-md border-b border-primary/20 p-3 flex items-center justify-between"
                    >
                        <div className="flex items-center gap-4 text-sm font-medium text-white px-4">
                            <span className="bg-primary/20 text-primary px-2 py-1 rounded text-xs font-bold border border-primary/20">
                                {selected.size}
                            </span>
                            Selected Candidates
                        </div>
                        <div className="flex items-center gap-3">
                            {isCampaignRunning && (
                                <button
                                    onClick={stopCampaign}
                                    className="px-4 py-2 bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500 hover:text-white text-xs font-bold rounded-lg transition-all"
                                >
                                    STOP
                                </button>
                            )}
                            <button
                                onClick={initiateCampaign}
                                disabled={isCampaignRunning}
                                className={cn(
                                    "px-4 py-2 text-white text-xs font-bold rounded-lg flex items-center gap-2 transition-all shadow-lg hover:shadow-primary/20",
                                    isCampaignRunning ? "bg-primary/50 cursor-not-allowed" : "bg-primary hover:bg-primary/90"

                                )}
                            >
                                {isCampaignRunning ? (
                                    <>
                                        <Sparkles className="w-3 h-3 animate-spin" /> DISPATCHING AGENTS...
                                    </>
                                ) : (
                                    <>
                                        <Phone className="w-3 h-3 fill-current" />
                                        START CAMPAIGN
                                    </>
                                )}
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
            {/* Table Header */}
            <div className="flex items-center gap-4 p-4 text-[10px] uppercase tracking-widest font-bold text-muted-foreground border-b border-white/5 select-none">
                <div className="w-8 flex items-center justify-center">
                    <input
                        type="checkbox"
                        checked={selected.size === filteredResumes.length && filteredResumes.length > 0}
                        onChange={toggleAll}
                        className="w-4 h-4 rounded border-white/20 bg-white/5 text-primary focus:ring-primary focus:ring-offset-0 cursor-pointer"
                    />
                </div>
                <div className="flex-[3] min-w-[150px]">Candidate</div>
                {visibleColumns.phone && <div className="flex-[2] min-w-[100px]">Phone</div>}
                {visibleColumns.summary && <div className="flex-[4] min-w-[200px]">Summary</div>}
                {visibleColumns.atsScore && <div className="flex-1 min-w-[60px]">ATS</div>}
                {visibleColumns.matchScore && jobDescription && <div className="flex-[1.5] min-w-[80px]">Match</div>}
                {visibleColumns.interest && <div className="flex-[1.5] min-w-[80px]">Interest</div>}
                {visibleColumns.experience && <div className="flex-1 min-w-[60px]">Exp</div>}
                {visibleColumns.visa && <div className="flex-[1.5] min-w-[80px]">Visa</div>}
                {visibleColumns.outreach && <div className="flex-[1.5] min-w-[100px]">Actions</div>}
            </div>

            {/* Table Body */}
            <div className="flex flex-col">
                <AnimatePresence mode='popLayout'>
                    {filteredResumes.map((resume, index) => (
                        <motion.div
                            layout
                            key={resume.id}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ delay: index * 0.03 }}
                            className={cn(
                                "border-b border-white/5 transition-all duration-300 cursor-pointer group relative overflow-hidden",
                                expandedRow === resume.id ? "bg-white/[0.03]" : "hover:bg-white/[0.02]"
                            )}
                        >
                            {/* Active Selection Indicator */}
                            {selected.has(resume.id) && (
                                <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />
                            )}

                            {/* Row Content */}
                            <div
                                className="flex items-center gap-4 p-4 relative z-10"
                                onClick={() => setExpandedRow(expandedRow === resume.id ? null : resume.id)}
                            >
                                <div className="w-8 flex items-center justify-center">
                                    <input
                                        type="checkbox"
                                        checked={selected.has(resume.id)}
                                        onClick={(e) => toggleSelect(resume.id, e)}
                                        onChange={() => { }}
                                        className="w-4 h-4 rounded border-white/20 bg-white/5 text-primary focus:ring-primary cursor-pointer"
                                    />
                                </div>

                                <div className="flex-[3] min-w-[150px] flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 border border-white/10 flex items-center justify-center text-white text-sm font-bold shadow-glass shrink-0">
                                        {resume.candidateName ? resume.candidateName.charAt(0) : <FileText className="w-4 h-4 text-white/50" />}
                                    </div>
                                    <div className="flex flex-col min-w-0">
                                        <span className="font-semibold text-white/90 text-sm group-hover:text-primary transition-colors truncate">
                                            {resume.candidateName || resume.filename}
                                        </span>
                                        <span className="text-xs text-muted-foreground truncate">{resume.location || 'Processing...'}</span>
                                    </div>
                                </div>

                                {visibleColumns.phone && (
                                    <div className="flex-[2] min-w-[100px] text-xs text-gray-400 truncate">
                                        {resume.phone || '-'}
                                    </div>
                                )}

                                {visibleColumns.summary && (
                                    <div className="flex-[4] min-w-[200px] text-xs text-gray-400 line-clamp-2 leading-relaxed">
                                        {resume.summary || '-'}
                                    </div>
                                )}

                                {visibleColumns.atsScore && (
                                    <div className="flex-1 min-w-[60px]">
                                        {resume.atsScore ? (
                                            <span className={cn(
                                                "text-xs font-bold px-2 py-0.5 rounded border",
                                                resume.atsScore > 80 ? "text-green-400 border-green-500/20 bg-green-500/10" : "text-amber-400 border-amber-500/20 bg-amber-500/10"
                                            )}>
                                                {resume.atsScore}%
                                            </span>
                                        ) : '-'}
                                    </div>
                                )}

                                {visibleColumns.matchScore && jobDescription && (
                                    <div className="flex-[1.5] min-w-[80px]">
                                        {resume.matchScore ? (
                                            <div className="flex items-center gap-2">
                                                <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
                                                    <svg className="w-full h-full -rotate-90">
                                                        <circle cx="20" cy="20" r="16" className="text-white/5 stroke-current" strokeWidth="3" fill="none" />
                                                        <circle
                                                            cx="20" cy="20" r="16"
                                                            className={cn(
                                                                "stroke-current transition-all duration-1000 ease-out",
                                                                resume.matchScore > 80 ? "text-green-500" : resume.matchScore > 50 ? "text-yellow-500" : "text-red-500"
                                                            )}
                                                            strokeWidth="3"
                                                            fill="none"
                                                            strokeDasharray="100"
                                                            strokeDashoffset={100 - resume.matchScore}
                                                        />
                                                    </svg>
                                                    <span className="absolute text-[10px] font-bold">{resume.matchScore}</span>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="h-1.5 w-12 bg-white/10 rounded-full animate-pulse" />
                                        )}
                                    </div>
                                )}

                                {visibleColumns.interest && (
                                    <div className="flex-[1.5] min-w-[80px]">
                                        {resume.interestLevel ? (
                                            <span className={cn(
                                                "text-[10px] uppercase font-bold px-2 py-1 rounded border tracking-wider",
                                                resume.interestLevel === 'high' ? "text-green-400 border-green-400/20 bg-green-400/5" :
                                                    resume.interestLevel === 'medium' ? "text-yellow-400 border-yellow-400/20 bg-yellow-400/5" :
                                                        "text-red-400 border-red-400/20 bg-red-400/5"
                                            )}>
                                                {resume.interestLevel}
                                            </span>
                                        ) : '-'}
                                    </div>
                                )}

                                {visibleColumns.experience && (
                                    <div className="flex-1 min-w-[60px] text-sm text-gray-400 font-medium">
                                        {resume.experienceYears !== undefined ? `${resume.experienceYears} Yrs` : '-'}
                                    </div>
                                )}

                                {visibleColumns.visa && (
                                    <div className="flex-[1.5] min-w-[80px]">
                                        {resume.visaStatus ? (
                                            <span className={cn(
                                                "text-[10px] uppercase font-bold px-2 py-1 rounded border tracking-wider whitespace-nowrap",
                                                resume.visaStatus.toLowerCase().includes('citizen')
                                                    ? "text-blue-400 border-blue-400/20 bg-blue-400/5 shadow-[0_0_10px_rgba(96,165,250,0.2)]"
                                                    : "text-amber-400 border-amber-400/20 bg-amber-400/5"
                                            )}>
                                                {resume.visaStatus}
                                            </span>
                                        ) : '-'}
                                    </div>
                                )}

                                {visibleColumns.outreach && (
                                    <div className="flex-[1.5] min-w-[100px] flex items-center justify-end">
                                        {(resume.outreachStatus === 'calling' || resume.outreachStatus === 'contacted') && resume.callId ? (
                                            <div className="flex items-center gap-2">
                                                {resume.callSummary === 'Disconnecting...' ? (
                                                    <div className="flex items-center gap-1.5 px-2 py-1 bg-yellow-500/10 rounded border border-yellow-500/20">
                                                        <RotateCw className="w-3 h-3 text-yellow-500 animate-spin" />
                                                        <span className="text-[10px] uppercase font-bold text-yellow-500 tracking-wider">Stopping</span>
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center gap-1.5 px-2 py-1 bg-primary/10 rounded border border-primary/20">
                                                        <span className="relative flex h-2 w-2">
                                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                                                            <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                                                        </span>
                                                        <span className="text-[10px] uppercase font-bold text-primary tracking-wider">Live</span>
                                                    </div>
                                                )}
                                                <button
                                                    onClick={(e) => stopOneCall(e, resume.callId!, resume.id)}
                                                    className="p-1.5 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white rounded border border-red-500/20 transition-colors"
                                                    title="Disconnect Call"
                                                    disabled={resume.callSummary === 'Disconnecting...'}
                                                >
                                                    <div className="w-2.5 h-2.5 bg-current rounded-[1px]" />
                                                </button>
                                            </div>
                                        ) : resume.outreachStatus === 'completed' ? (
                                            <div className="flex items-center gap-2">
                                                <span className="text-[10px] uppercase font-bold text-green-500 px-2 py-1 border border-green-500/20 bg-green-500/10 rounded flex items-center gap-1">
                                                    <CheckCircle2 className="w-3 h-3" /> Done
                                                </span>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); setActiveCallCandidate(resume); }}
                                                    className="p-1.5 opacity-50 hover:opacity-100 hover:bg-white/10 rounded transition-all"
                                                    title="Call Again"
                                                >
                                                    <RotateCw className="w-3 h-3" />
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); setActiveCallCandidate(resume); }}
                                                    className="p-2 bg-white/5 hover:bg-green-500/20 hover:text-green-400 rounded-lg transition-all border border-transparent hover:border-green-500/30 group/btn"
                                                    title="Start AI Call"
                                                >
                                                    <Phone className="w-4 h-4" />
                                                </button>
                                                <button className="p-2 hover:bg-white/10 rounded-lg transition-colors text-muted-foreground hover:text-white">
                                                    <ArrowUpRight className="w-4 h-4" />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>


                            {/* Expanded Details */}
                            <AnimatePresence>
                                {expandedRow === resume.id && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: 'auto', opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        className="overflow-hidden bg-black/40 border-t border-white/5"
                                    >
                                        <div className="p-6 grid grid-cols-2 lg:grid-cols-3 gap-8">
                                            {/* Analysis Card */}
                                            <div className="lg:col-span-2 space-y-6">
                                                {/* Call Result Section */}
                                                {resume.callSummary && (
                                                    <div className="space-y-2 p-4 bg-primary/5 border border-primary/10 rounded-lg">
                                                        <h4 className="text-xs font-bold text-primary uppercase tracking-widest flex items-center gap-2">
                                                            <Phone className="w-3 h-3" /> Call Outcome
                                                        </h4>
                                                        <p className="text-sm text-gray-200 leading-relaxed font-normal">
                                                            {resume.callSummary}
                                                        </p>
                                                    </div>
                                                )}

                                                <div className="space-y-2">
                                                    <h4 className="text-xs font-bold text-white/60 uppercase tracking-widest flex items-center gap-2">
                                                        <Sparkles className="w-3 h-3" /> Resume AI Summary
                                                    </h4>
                                                    <p className="text-sm text-gray-300 leading-relaxed font-light">
                                                        {resume.summary || "Generating deep analysis..."}
                                                    </p>
                                                </div>

                                                <div>
                                                    <h4 className="text-xs font-bold text-white/40 uppercase tracking-widest mb-3">Key Competencies</h4>
                                                    <div className="flex flex-wrap gap-2">
                                                        {resume.skills?.map(skill => (
                                                            <span key={skill} className="px-2.5 py-1 bg-white/5 hover:bg-white/10 rounded border border-white/10 text-xs text-gray-300 transition-colors cursor-default">
                                                                {skill}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Side Stats */}
                                            <div className="space-y-6 border-l border-white/5 pl-6">
                                                <div className="space-y-3">
                                                    <h4 className="text-xs font-bold text-white/40 uppercase tracking-widest">Risk Assessment</h4>
                                                    {resume.redFlags && resume.redFlags.length > 0 ? (
                                                        <ul className="space-y-2">
                                                            {resume.redFlags.map(flag => (
                                                                <li key={flag} className="flex items-start gap-2 text-xs text-red-400/90 font-medium">
                                                                    <AlertCircle className="w-3 h-3 mt-0.5 shrink-0" />
                                                                    {flag}
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    ) : (
                                                        <div className="flex items-center gap-2 text-xs text-green-400/90 font-medium p-2 bg-green-400/5 rounded border border-green-400/10">
                                                            <CheckCircle2 className="w-3 h-3" />
                                                            Clean Profile
                                                        </div>
                                                    )}
                                                </div>

                                                {resume.email && (
                                                    <div className="space-y-1">
                                                        <h4 className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Contact</h4>
                                                        <p className="text-xs text-gray-400">{resume.email}</p>
                                                        <p className="text-xs text-gray-400">{resume.phone}</p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>
        </div>
    );
}
