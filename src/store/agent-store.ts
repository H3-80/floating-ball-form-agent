import { create } from 'zustand';

type BallStatus = 'idle' | 'parsing' | 'recognizing' | 'filling' | 'success' | 'error';
type ActivePanel = 'none' | 'drop' | 'recognizing' | 'filling' | 'knowledge' | 'records';

export interface KnowledgeEntry {
  id: string;
  category: string;
  fieldKey: string;
  fieldLabel: string;
  fieldValue: string;
  confidence: number;
  source: string;
  resumeId?: string | null;
}

export interface ResumeFile {
  id: string;
  fileName: string;
  fileSize: number;
  fields: number;
  parsedAt: string;
}

export interface RecognizedField {
  id: string;
  name: string;
  type: string;
  required: boolean;
  format: string | null;
  htmlType: string;
  placeholder?: string;
  options?: string[];
}

export interface FillResult {
  fieldId: string;
  fieldName: string;
  fieldType: string;
  required: boolean;
  matched: boolean;
  matchedKey: string;
  filledValue: string;
  confidence: number;
  status: 'filled' | 'missing' | 'skipped';
}

interface AgentStore {
  ballStatus: BallStatus;
  activePanel: ActivePanel;
  isCollapsed: boolean;
  ballPosition: { x: number; y: number };

  knowledgeEntries: KnowledgeEntry[];
  recognizedFields: RecognizedField[];
  fillResults: FillResult[];
  fillSummary: { total: number; filled: number; missing: number; skipped: number; fillRate: number } | null;

  resumes: ResumeFile[];
  activeResumeId: string | null;

  isDraggingFile: boolean;
  dragHover: boolean;

  currentlyFillingFieldId: string | null;

  activityLog: Array<{id: string; time: string; message: string; type: 'success' | 'info' | 'warning'}>;

  formValues: Record<string, string>;

  setBallStatus: (status: BallStatus) => void;
  setActivePanel: (panel: ActivePanel) => void;
  toggleCollapse: () => void;
  setBallPosition: (pos: { x: number; y: number }) => void;
  setKnowledgeEntries: (entries: KnowledgeEntry[]) => void;
  setRecognizedFields: (fields: RecognizedField[]) => void;
  setFillResults: (results: FillResult[], summary: any) => void;
  setFormValues: (values: Record<string, string>) => void;
  updateFormValue: (fieldId: string, value: string) => void;
  setDraggingFile: (dragging: boolean) => void;
  setDragHover: (hover: boolean) => void;
  setCurrentlyFillingFieldId: (id: string | null) => void;
  addActivityLog: (message: string, type: 'success' | 'info' | 'warning') => void;
  clearActivityLog: () => void;
  resetDemo: () => void;

  setResumes: (resumes: ResumeFile[]) => void;
  setActiveResumeId: (id: string | null) => void;
  addResume: (resume: ResumeFile) => void;
  removeResume: (id: string) => void;
}

const getInitialBallPosition = (): { x: number; y: number } => {
  if (typeof window !== 'undefined' && window.innerWidth < 640) {
    return { x: window.innerWidth - 70, y: window.innerHeight - 100 };
  }
  return { x: 40, y: 300 };
};

export const useAgentStore = create<AgentStore>((set) => ({
  ballStatus: 'idle',
  activePanel: 'none',
  isCollapsed: false,
  ballPosition: getInitialBallPosition(),
  knowledgeEntries: [],
  recognizedFields: [],
  fillResults: [],
  fillSummary: null,
  resumes: [],
  activeResumeId: null,
  isDraggingFile: false,
  dragHover: false,
  currentlyFillingFieldId: null,
  activityLog: [],
  formValues: {},

  setBallStatus: (status) => set({ ballStatus: status }),
  setActivePanel: (panel) => set({ activePanel: panel }),
  toggleCollapse: () => set((state) => ({ isCollapsed: !state.isCollapsed })),
  setBallPosition: (pos) => set({ ballPosition: pos }),
  setKnowledgeEntries: (entries) => set({ knowledgeEntries: entries }),
  setRecognizedFields: (fields) => set({ recognizedFields: fields }),
  setFillResults: (results, summary) => set({ fillResults: results, fillSummary: summary }),
  setFormValues: (values) => set({ formValues: values }),
  updateFormValue: (fieldId, value) => set((state) => ({
    formValues: { ...state.formValues, [fieldId]: value },
  })),
  setDraggingFile: (dragging) => set({ isDraggingFile: dragging }),
  setDragHover: (hover) => set({ dragHover: hover }),
  setCurrentlyFillingFieldId: (id) => set({ currentlyFillingFieldId: id }),
  addActivityLog: (message, type) => set((state) => ({
    activityLog: [
      { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), time: new Date().toLocaleTimeString('zh-CN', { hour12: false }), message, type },
      ...state.activityLog,
    ],
  })),
  clearActivityLog: () => set({ activityLog: [] }),
  resetDemo: () => set({
    ballStatus: 'idle',
    activePanel: 'none',
    recognizedFields: [],
    fillResults: [],
    fillSummary: null,
    formValues: {},
    dragHover: false,
    currentlyFillingFieldId: null,
    activityLog: [],
  }),

  setResumes: (resumes) => set({ resumes }),
  setActiveResumeId: (id) => set({ activeResumeId: id }),
  addResume: (resume) => set((state) => ({
    resumes: [resume, ...state.resumes],
    activeResumeId: resume.id,
  })),
  removeResume: (id) => set((state) => ({
    resumes: state.resumes.filter((r) => r.id !== id),
    activeResumeId: state.activeResumeId === id ? null : state.activeResumeId,
  })),
}));
