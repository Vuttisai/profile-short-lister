'use client';
import { motion } from 'framer-motion';
import { Sparkles, Activity } from 'lucide-react';

export function Header() {
    return (
        <header className="w-full h-20 px-8 flex justify-between items-center glass border-b border-white/5 sticky top-0 z-50">
            <div className="flex items-center gap-4">
                <div className="relative group cursor-pointer">
                    <div className="absolute inset-0 bg-primary/20 rounded-xl blur-lg group-hover:blur-xl transition-all duration-300" />
                    <div className="relative p-3 bg-black/40 rounded-xl border border-white/10 backdrop-blur-md flex items-center justify-center">
                        <Sparkles className="w-6 h-6 text-primary" />
                    </div>
                </div>

                <div className="flex flex-col">
                    <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
                        Resume Intelligence
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-gradient-to-r from-primary to-accent text-white shadow-lg shadow-primary/20 uppercase tracking-widest">
                            PRO
                        </span>
                    </h1>
                    <p className="text-xs text-muted-foreground/80 font-medium tracking-wide">
                        Next-Gen Candidate Screening & Outreach
                    </p>
                </div>
            </div>

            <div className="flex items-center gap-6">
                <div className="flex items-center gap-3 px-4 py-2 rounded-full glass bg-black/20 border-white/5">
                    <div className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                    </div>
                    <span className="text-xs font-semibold text-white/50 tracking-wider">SYSTEM ACTIVE</span>
                </div>
            </div>
        </header>
    );
}
