'use client';
import { motion } from 'framer-motion';
import { Filter, Search, SlidersHorizontal, CheckCircle2, Columns } from 'lucide-react';
import { useResumeStore, FilterState, VisibleColumns } from '@/store/useResumeStore';
import { cn } from '@/lib/utils';
import { useState } from 'react';

export function FilterBar() {
    const { filters, updateFilters, visibleColumns, toggleColumn, resetFilters } = useResumeStore();
    const [showFilters, setShowFilters] = useState(false);
    const [showColumns, setShowColumns] = useState(false);
    const [colSearch, setColSearch] = useState('');

    const [mounted, setMounted] = useState(false);

    // Initial mount to prevent hydration mismatch
    useState(() => {
        setMounted(true);
    });

    if (!mounted) return null;

    return (
        <div className="w-full space-y-4">
            <div className="flex flex-wrap gap-4 items-center justify-between p-1">
                {/* Search */}
                <div className="relative flex-1 min-w-[300px] group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                    <input
                        type="text"
                        placeholder="Search candidates by name, skills, or keywords..."
                        value={filters.searchQuery}
                        onChange={(e) => updateFilters({ searchQuery: e.target.value })}
                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-black/20 border border-white/5 focus:border-primary/50 focus:bg-black/40 outline-none text-sm transition-all shadow-inner"
                        suppressHydrationWarning
                    />
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setShowFilters(!showFilters)}
                        className={cn(
                            "px-4 py-3 rounded-xl border flex items-center gap-2 text-sm font-medium transition-all",
                            showFilters
                                ? "bg-primary/20 border-primary/50 text-white"
                                : "bg-white/5 border-white/10 text-muted-foreground hover:bg-white/10 hover:text-white"
                        )}
                    >
                        <Filter className="w-4 h-4" />
                        Filters
                    </button>

                    <button
                        onClick={() => setShowColumns(!showColumns)}
                        className={cn(
                            "px-4 py-3 rounded-xl border flex items-center gap-2 text-sm font-medium transition-all relative",
                            showColumns
                                ? "bg-accent/20 border-accent/50 text-white"
                                : "bg-white/5 border-white/10 text-muted-foreground hover:bg-white/10 hover:text-white"
                        )}
                    >
                        <Columns className="w-4 h-4" />
                        Columns
                    </button>
                </div>
            </div>

            {/* Expanded Filters Panel */}
            <motion.div
                initial={false}
                animate={{ height: showFilters ? 'auto' : 0, opacity: showFilters ? 1 : 0 }}
                className="overflow-hidden"
            >
                <div className="glass-card p-6 rounded-2xl grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-3">
                        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Min Match Score: {filters.minMatchScore}%</label>
                        <input
                            type="range"
                            min="0"
                            max="100"
                            step="5"
                            value={filters.minMatchScore}
                            onChange={(e) => updateFilters({ minMatchScore: parseInt(e.target.value) })}
                            className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
                        />
                    </div>

                    <div className="space-y-3">
                        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Min Experience (Years)</label>
                        <div className="flex gap-2">
                            {[0, 2, 5, 8].map(yrs => (
                                <button
                                    key={yrs}
                                    onClick={() => updateFilters({ minExperience: yrs })}
                                    className={cn(
                                        "px-3 py-1.5 rounded-lg text-xs font-medium border transition-all",
                                        filters.minExperience === yrs
                                            ? "bg-primary text-white border-primary"
                                            : "bg-white/5 text-muted-foreground border-white/10 hover:border-white/30"
                                    )}
                                >
                                    {yrs}+
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-3">
                        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Visa Status</label>
                        <div className="flex flex-wrap gap-2">
                            {['Citizen', 'Green Card', 'H1B', 'OPT'].map(status => {
                                const isActive = filters.visaStatuses.includes(status);
                                return (
                                    <button
                                        key={status}
                                        onClick={() => {
                                            const current = filters.visaStatuses;
                                            const next = current.includes(status)
                                                ? current.filter(s => s !== status)
                                                : [...current, status];
                                            updateFilters({ visaStatuses: next });
                                        }}
                                        className={cn(
                                            "px-3 py-1.5 rounded-lg text-xs font-medium border transition-all",
                                            isActive
                                                ? "bg-accent/20 text-accent border-accent/50"
                                                : "bg-white/5 text-muted-foreground border-white/10 hover:border-white/30"
                                        )}
                                    >
                                        {status}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="md:col-span-3 flex justify-end">
                        <button onClick={resetFilters} className="text-xs text-muted-foreground hover:text-white underline">
                            Reset Filters
                        </button>
                    </div>
                </div>
            </motion.div>

            {/* Expanded Columns Panel */}
            <motion.div
                initial={false}
                animate={{ height: showColumns ? 'auto' : 0, opacity: showColumns ? 1 : 0 }}
                className="overflow-hidden"
            >
                <div className="glass-card p-4 rounded-2xl space-y-3">
                    <input
                        type="text"
                        placeholder="Search columns..."
                        value={colSearch}
                        onChange={(e) => setColSearch(e.target.value)}
                        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-xs focus:ring-1 focus:ring-primary/50 outline-none placeholder:text-muted-foreground/50"
                    />
                    <div className="flex flex-wrap gap-3">
                        {Object.keys(visibleColumns)
                            .filter(col => col.toLowerCase().includes(colSearch.toLowerCase()))
                            .map((col) => (
                                <button
                                    key={col}
                                    onClick={() => toggleColumn(col as keyof VisibleColumns)}
                                    className={cn(
                                        "flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border transition-all",
                                        visibleColumns[col as keyof VisibleColumns]
                                            ? "bg-white/10 text-white border-white/20"
                                            : "bg-transparent text-muted-foreground border-transparent hover:bg-white/5"
                                    )}
                                >
                                    <div className={cn("w-3 h-3 rounded-full border", visibleColumns[col as keyof VisibleColumns] ? "bg-green-500 border-green-500" : "border-white/30")} />
                                    {col.replace(/([A-Z])/g, ' $1').trim()}
                                </button>
                            ))}
                    </div>
                </div>
            </motion.div>
        </div>
    );
}
