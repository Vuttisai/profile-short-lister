'use client';
import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadCloud, Folder, FileText, X, ChevronRight, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useResumeStore, ResumeData } from '@/store/useResumeStore';
import { v4 as uuidv4 } from 'uuid';
import { cn } from '@/lib/utils';

export function UploadSection() {
    const { addResumes, setJobDescription, jobDescription, resumes, updateResume } = useResumeStore();
    const [isHovering, setIsHovering] = useState(false);

    const onDrop = useCallback((acceptedFiles: File[]) => {
        const newResumes: ResumeData[] = acceptedFiles.map(file => ({
            id: uuidv4(),
            filename: file.name,
            content: '', // Will be filled after parsing
            status: 'idle',
        }));

        addResumes(newResumes);
        processFiles(acceptedFiles, newResumes);
    }, [addResumes]);

    const processFiles = async (files: File[], placeholders: ResumeData[]) => {
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const placeholder = placeholders[i];

            updateResume(placeholder.id, { status: 'parsing' });

            try {
                const formData = new FormData();
                formData.append('file', file);

                const response = await fetch('/api/parse', {
                    method: 'POST',
                    body: formData,
                });

                if (!response.ok) {
                    const contentType = response.headers.get("content-type");
                    if (contentType && contentType.indexOf("application/json") !== -1) {
                        const err = await response.json();
                        throw new Error(err.error || 'Parse failed');
                    } else {
                        const text = await response.text();
                        console.error("Non-JSON Error Response:", text);
                        throw new Error(`Server Error: ${response.status} ${response.statusText}`);
                    }
                }

                const data = await response.json();

                // Should get 'text' back from the API
                updateResume(placeholder.id, {
                    content: data.text || '',
                    status: 'idle'
                });

            } catch (error: any) {
                console.error(`File parse error for ${file.name}:`, error);
                updateResume(placeholder.id, {
                    status: 'error',
                    redFlags: [`Failed to parse file: ${error.message}`]
                });
            }
        }
    };

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        // @ts-ignore - webkitdirectory is not standard but supported
        webkitdirectory: false
    });

    const [analysisMode, setAnalysisMode] = useState<'generic' | 'job'>('generic');

    const [mounted, setMounted] = useState(false);

    // Initial mount to prevent hydration mismatch
    useState(() => {
        setMounted(true);
    });

    if (!mounted) return null;

    return (
        <div className="w-full grid grid-cols-1 lg:grid-cols-3 gap-6 p-6">
            {/* Left: Upload Area */}
            <div className="lg:col-span-2 space-y-4">
                <div
                    {...getRootProps()}
                    className={cn(
                        "relative h-64 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all duration-300 overflow-hidden group",
                        isDragActive ? "border-primary bg-primary/5" : "border-white/10 hover:border-white/20 hover:bg-white/5"
                    )}
                    onMouseEnter={() => setIsHovering(true)}
                    onMouseLeave={() => setIsHovering(false)}
                >
                    <input {...getInputProps()} />
                    <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 via-transparent to-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />

                    <motion.div
                        animate={{ y: isDragActive || isHovering ? -10 : 0, scale: isDragActive ? 1.1 : 1 }}
                        className="mb-4 p-4 rounded-full bg-white/5 border border-white/10 shadow-xl backdrop-blur-sm"
                    >
                        <UploadCloud className="w-8 h-8 text-primary" />
                    </motion.div>

                    <div className="text-center z-10 space-y-2">
                        <h3 className="text-lg font-medium text-white">Drop resumes or folder here</h3>
                        <p className="text-sm text-muted-foreground">Supports PDF, DOCX, TXT</p>
                    </div>
                </div>
            </div>

            {/* Right: Job Description */}
            <div className="space-y-4 flex flex-col h-64">
                <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                        Analysis Mode
                    </label>
                    <div className="flex bg-white/5 rounded-lg p-1 border border-white/10">
                        <button
                            onClick={() => { setAnalysisMode('generic'); setJobDescription(''); }}
                            className={cn(
                                "px-3 py-1 text-xs font-bold rounded-md transition-all",
                                analysisMode === 'generic' ? "bg-primary text-white shadow-lg" : "text-muted-foreground hover:text-white"
                            )}
                        >
                            Generic
                        </button>
                        <button
                            onClick={() => setAnalysisMode('job')}
                            className={cn(
                                "px-3 py-1 text-xs font-bold rounded-md transition-all",
                                analysisMode === 'job' ? "bg-primary text-white shadow-lg" : "text-muted-foreground hover:text-white"
                            )}
                        >
                            Job Specific
                        </button>
                    </div>
                </div>

                <AnimatePresence mode="wait">
                    {analysisMode === 'job' ? (
                        <motion.div
                            key="job-input"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="flex-1 flex flex-col space-y-2"
                        >
                            <textarea
                                value={jobDescription}
                                onChange={(e) => setJobDescription(e.target.value)}
                                placeholder="Paste job description here..."
                                className="flex-1 w-full bg-white/5 border border-white/10 rounded-xl p-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none transition-all"
                            />
                            {!jobDescription && (
                                <p className="text-xs text-amber-400 font-medium animate-pulse">
                                    * Job Description is required for specific analysis
                                </p>
                            )}
                        </motion.div>
                    ) : (
                        <motion.div
                            key="generic-info"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="flex-1 flex items-center justify-center p-6 border border-white/5 rounded-xl bg-white/5 text-center"
                        >
                            <div className="space-y-2 max-w-[200px]">
                                <FileText className="w-8 h-8 text-primary/50 mx-auto" />
                                <p className="text-sm text-gray-400">
                                    Resumes will be analyzed for general strengths, red flags, and standard competence without a specific JD.
                                </p>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
