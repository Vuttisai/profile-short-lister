import { create } from 'zustand';

export type ResumeStatus = 'idle' | 'parsing' | 'analyzing' | 'complete' | 'error';
export type VisaStatus = 'Citizen' | 'Green Card' | 'H1B' | 'OPT' | 'Unknown';

export interface ResumeData {
    id: string;
    filename: string;
    content: string; // Extracted text
    status: ResumeStatus;

    // AI Analysis Results
    atsScore?: number;
    matchScore?: number;
    candidateName?: string;
    email?: string;
    phone?: string;
    skills?: string[];
    experienceYears?: number;
    visaStatus?: VisaStatus | string;
    summary?: string;
    location?: string;
    redFlags?: string[];

    // Outreach
    outreachStatus?: 'idle' | 'calling' | 'contacted' | 'no-answer' | 'completed' | 'error';
    callId?: string;
    callSummary?: string;
    interestLevel?: 'high' | 'medium' | 'low' | 'neutral';
}

export interface FilterState {
    minMatchScore: number;
    minExperience: number;
    requiredSkills: string[];
    visaStatuses: string[];
    searchQuery: string;
}

export interface VisibleColumns {
    matchScore: boolean;
    experience: boolean;
    visa: boolean;
    location: boolean;
    outreach: boolean;
    atsScore: boolean;
    phone: boolean;
    summary: boolean;
    interest: boolean;
}

interface ResumeStore {
    resumes: ResumeData[];
    jobDescription: string;
    isAnalyzing: boolean;

    // Filter State
    filters: FilterState;
    visibleColumns: VisibleColumns;

    // Modal State
    activeCallCandidate: ResumeData | null;
    setActiveCallCandidate: (candidate: ResumeData | null) => void;

    // Actions
    addResumes: (newResumes: ResumeData[]) => void;
    updateResume: (id: string, updates: Partial<ResumeData>) => void;
    setJobDescription: (jd: string) => void;
    setAnalyzing: (isAnalyzing: boolean) => void;
    removeResume: (id: string) => void;

    updateFilters: (updates: Partial<FilterState>) => void;
    toggleColumn: (col: keyof VisibleColumns) => void;
    resetFilters: () => void;
}

const initialFilters: FilterState = {
    minMatchScore: 0,
    minExperience: 0,
    requiredSkills: [],
    visaStatuses: [],
    searchQuery: '',
};

const initialColumns: VisibleColumns = {
    matchScore: true,
    experience: true,
    visa: true,
    location: true,
    outreach: true,
    atsScore: false,
    phone: false,
    summary: false,
    interest: true,
};

export const useResumeStore = create<ResumeStore>((set) => ({
    resumes: [],
    jobDescription: '',
    isAnalyzing: false,
    filters: initialFilters,
    visibleColumns: initialColumns,
    activeCallCandidate: null,
    setActiveCallCandidate: (candidate) => set({ activeCallCandidate: candidate }),

    addResumes: (newResumes) => set((state) => ({
        resumes: [...state.resumes, ...newResumes]
    })),

    updateResume: (id, updates) => set((state) => ({
        resumes: state.resumes.map((r) =>
            r.id === id ? { ...r, ...updates } : r
        )
    })),

    setJobDescription: (jd) => set({ jobDescription: jd }),
    setAnalyzing: (isAnalyzing) => set({ isAnalyzing }),

    removeResume: (id) => set((state) => ({
        resumes: state.resumes.filter((r) => r.id !== id)
    })),

    updateFilters: (updates) => set((state) => ({
        filters: { ...state.filters, ...updates }
    })),

    toggleColumn: (col) => set((state) => ({
        visibleColumns: { ...state.visibleColumns, [col]: !state.visibleColumns[col] }
    })),

    resetFilters: () => set({ filters: initialFilters }),
}));
