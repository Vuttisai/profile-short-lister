'use client';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Phone, PhoneOff, Loader2, Sparkles, AlertCircle, CheckCircle } from 'lucide-react';
import { ResumeData } from '@/store/useResumeStore';
import { cn } from '@/lib/utils';

interface CallModalProps {
    isOpen: boolean;
    onClose: () => void;
    candidate: ResumeData;
}

export function CallModal({ isOpen, onClose, candidate }: CallModalProps) {
    const [status, setStatus] = useState<'idle' | 'calling' | 'connected' | 'error'>('idle');
    const [callId, setCallId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Initial Auto-Dial
    useEffect(() => {
        if (isOpen && candidate && status === 'idle') {
            startCall();
        }
    }, [isOpen]);

    const startCall = async () => {
        setStatus('calling');
        setError(null);

        try {
            const response = await fetch('/api/outreach/call', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    phoneNumber: candidate.phone, // Ensure this exists
                    candidateName: candidate.candidateName,
                    summary: candidate.summary,
                    skills: candidate.skills?.join(', ') || 'General Tech'
                })
            });

            const data = await response.json();

            if (!response.ok) {
                // If 500 error, likely missing key, show helpful message
                if (data.status === 'error' && data.message?.includes('BLAND_API_KEY')) {
                    throw new Error("Configuration Missing: Add BLAND_API_KEY to .env.local to enable real calling.");
                }
                throw new Error(data.error || 'Failed to connect');
            }

            setCallId(data.call_id);
            setStatus('connected');

        } catch (err: any) {
            console.error(err);
            setError(err.message || "Failed to start call");
            setStatus('error');
        }
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
            >
                <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    className="w-full max-w-md bg-[#0F1115] border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col items-center p-8 relative"
                >
                    {/* Background Glow */}
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

                    {/* Candidate Avatar */}
                    <div className="w-24 h-24 rounded-full bg-gradient-to-br from-white/10 to-white/5 border border-white/10 flex items-center justify-center mb-6 relative z-10">
                        {status === 'calling' && (
                            <div className="absolute inset-0 rounded-full border-2 border-primary/50 animate-ping" />
                        )}
                        <span className="text-3xl font-bold text-white">{candidate.candidateName?.charAt(0)}</span>

                        <div className={cn(
                            "absolute bottom-0 right-0 w-8 h-8 rounded-full border-4 border-[#0F1115] flex items-center justify-center",
                            status === 'connected' ? "bg-green-500" : status === 'error' ? "bg-red-500" : "bg-primary"
                        )}>
                            {status === 'connected' ? <CheckCircle className="w-4 h-4 text-white" /> :
                                status === 'error' ? <AlertCircle className="w-4 h-4 text-white" /> :
                                    <Phone className="w-4 h-4 text-white fill-current" />}
                        </div>
                    </div>

                    <h2 className="text-xl font-bold text-white mb-2 text-center">{candidate.candidateName}</h2>
                    <p className="text-sm text-gray-400 mb-8 font-mono">{candidate.phone || 'No Phone Number'}</p>

                    {/* Status Message */}
                    <div className="w-full bg-white/5 rounded-xl p-6 mb-8 min-h-[120px] flex items-center justify-center text-center overflow-auto max-h-[200px]">
                        {status === 'calling' && (
                            <div className="flex flex-col items-center gap-3">
                                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                                <p className="text-sm text-gray-300 font-medium">Connecting to AI Agent...</p>
                                <p className="text-xs text-white/30">Dialing {candidate.phone}...</p>
                            </div>
                        )}

                        {status === 'connected' && (
                            <div className="space-y-3">
                                <div className="flex items-center justify-center gap-2 text-green-400 font-bold text-lg">
                                    <Sparkles className="w-5 h-5" /> Call Dispatched!
                                </div>
                                <p className="text-sm text-gray-300">
                                    The AI Recruiter is now calling.
                                </p>
                                <div className="mt-2 p-2 bg-black/20 rounded font-mono text-xs text-white/50">
                                    ID: {callId}
                                </div>
                            </div>
                        )}

                        {status === 'error' && (
                            <div className="space-y-2 w-full">
                                <p className="text-red-400 font-bold text-base flex items-center justify-center gap-2">
                                    <AlertCircle className="w-4 h-4" /> Call Failed
                                </p>
                                <p className="text-xs text-red-300/70 leading-relaxed px-2 break-words">
                                    {error}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Actions */}
                    <button
                        onClick={onClose}
                        className="p-4 rounded-full bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500 hover:text-white transition-all transform hover:scale-105 active:scale-95"
                    >
                        <PhoneOff className="w-6 h-6" />
                    </button>
                    <p className="text-[10px] text-gray-500 mt-6 uppercase tracking-widest font-medium opacity-50">
                        powered by Bland.ai
                    </p>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}
