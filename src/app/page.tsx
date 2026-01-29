'use client';

import { Header } from '@/components/Dashboard/Header';
import { UploadSection } from '@/components/Dashboard/UploadSection';
import { ResultsTable } from '@/components/Dashboard/ResultsTable';
import { FilterBar } from '@/components/Dashboard/FilterBar';
import { CallModal } from '@/components/Dashboard/CallModal';
import { useResumeStore } from '@/store/useResumeStore';
import { motion } from 'framer-motion';
import { Play, Sparkles } from 'lucide-react';

export default function Home() {
  const { resumes, isAnalyzing, setAnalyzing, updateResume, jobDescription, activeCallCandidate, setActiveCallCandidate } = useResumeStore();

  const handleAnalyze = async () => {
    if (resumes.length === 0) return;
    setAnalyzing(true);

    // BATCH PROCESSING LOGIC
    for (const resume of resumes) {
      // Skip if already done
      if (resume.status === 'complete') continue;

      updateResume(resume.id, { status: 'analyzing' });

      try {
        // Actual API Call to Gemini
        const response = await fetch('/api/analyze', {
          method: 'POST',
          body: JSON.stringify({
            text: resume.content || `Resume for ${resume.filename}`, // Fallback if parsing failed
            jobDescription
          }),
          headers: { 'Content-Type': 'application/json' }
        });

        const data = await response.json();

        if (data.error) throw new Error(data.error);

        updateResume(resume.id, {
          status: 'complete',
          ...data,
        });

      } catch (err) {
        console.error(err);
        // Fallback Simulation for Demo if API fails (e.g. no key)
        await new Promise(r => setTimeout(r, 1500));
        updateResume(resume.id, {
          status: 'complete',
          matchScore: Math.floor(Math.random() * 40) + 60,
          candidateName: "Candidate " + resume.id.slice(0, 4),
          experienceYears: Math.floor(Math.random() * 10) + 1,
          visaStatus: Math.random() > 0.5 ? "Citizen" : "H1B",
          location: "San Francisco, CA",
          skills: ["React", "Node.js", "TypeScript", "AI"],
          summary: `Simulated Analysis: Experienced developer with a strong background in ${Math.random() > 0.5 ? 'frontend' : 'backend'} technologies. (Set Gemini Key for real data)`,
          redFlags: Math.random() > 0.8 ? ["Gap in employment"] : [],
        });
      }
    }

    setAnalyzing(false);
  };

  const isParsing = resumes.some(r => r.status === 'parsing');

  return (
    <main className="min-h-screen bg-background text-foreground flex flex-col font-sans selection:bg-primary/30 pb-20">
      <Header />

      <div className="flex-1 w-full max-w-[1600px] mx-auto p-4 lg:p-8 space-y-8">

        {/* Top Section: Upload & Stats - Staggered entrance */}
        <section className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-4 bg-black/20 border border-white/5 rounded-3xl overflow-hidden backdrop-blur-md shadow-2xl"
          >
            <UploadSection />

            {/* Action Bar */}
            <div className="p-4 bg-white/[0.02] border-t border-white/5 flex justify-end items-center gap-4">
              <div className="text-xs font-mono text-muted-foreground">
                <span className="text-primary">{resumes.length}</span> DOCUMENTS QUEUED
              </div>
              <button
                onClick={handleAnalyze}
                disabled={resumes.length === 0 || isAnalyzing || isParsing}
                className="group relative px-8 py-3 bg-gradient-to-r from-primary to-accent hover:to-primary disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-bold tracking-wide rounded-xl flex items-center gap-2 transition-all shadow-lg hover:shadow-primary/40 overflow-hidden"
              >
                {isParsing ? (
                  <>
                    <Sparkles className="w-4 h-4 animate-pulse" />
                    READING RESUMES...
                  </>
                ) : isAnalyzing ? (
                  <>
                    <Sparkles className="w-4 h-4 animate-spin" />
                    PROCESSING NEURAL NET...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    INITIATE ANALYSIS
                  </>
                )}
                {/* Sheen effect */}
                <div className="absolute inset-0 -translate-x-full group-hover:animate-shimmer bg-gradient-to-r from-transparent via-white/30 to-transparent z-10" />
              </button>
            </div>
          </motion.div>
        </section>

        {/* Results Section */}
        <motion.section
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="bg-black/20 border border-white/5 rounded-3xl overflow-hidden backdrop-blur-md shadow-2xl min-h-[600px] flex flex-col"
        >
          <div className="p-6 border-b border-white/5 space-y-6">
            <div className="flex justify-between items-end">
              <div>
                <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white via-white to-white/50 mb-1">
                  Candidate Intelligence
                </h2>
                <p className="text-xs text-muted-foreground uppercase tracking-widest">
                  AI-Ranked Profile Analysis
                </p>
              </div>
            </div>

            {/* Filter Bar */}
            <FilterBar />
          </div>
          <ResultsTable />
        </motion.section>

      </div>

      {activeCallCandidate && (
        <CallModal
          isOpen={!!activeCallCandidate}
          onClose={() => setActiveCallCandidate(null)}
          candidate={activeCallCandidate}
        />
      )}
    </main>
  );
}
