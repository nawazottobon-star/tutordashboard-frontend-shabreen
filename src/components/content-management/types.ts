export interface Asset {
  id: string;
  title: string;
  type: "video" | "slides" | "document" | "image";
  size: string;
  url: string;
  thumbnail?: string;
  source: "tutor" | "cm" | "local";
  uploadedBy?: string;
  createdAt: string;
}

export interface QuizOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

export interface QuizQuestion {
  id: string;
  text: string;
  options: QuizOption[];
}

export type MaterialSectionType = "text" | "image";

export interface MaterialSection {
  id: string;
  type: MaterialSectionType;
  value?: string; // Markdown for text sections
  assetId?: string | null; // For image sections
}

export interface ContentBlock {
  id: string;
  type: "material" | "video" | "slides" | "simulation" | "quiz" | "test" | "image";
  title: string;
  content?: string; // Serialized MaterialSection[] for 'material', JSON for 'quiz'/'simulation'
  assetId?: string | null; // Primary asset for video/slides/image standalone blocks
  isAssessment?: boolean;
}

export interface SubModule {
  id: string;
  title: string;
  type: "learning" | "quiz";
  isModuleQuiz?: boolean;
  videoAssetId?: string | null;
  slidesAssetId?: string | null;
  content: ContentBlock[];
  quizData?: {
    questions: QuizQuestion[];
  };
}

export interface Module {
  id: string;
  title: string;
  subModules: SubModule[];
}
