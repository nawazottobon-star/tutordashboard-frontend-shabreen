export interface Asset {
  id: string;
  title: string;
  type: "video" | "slides" | "document";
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

export interface ContentBlock {
  id: string;
  type: "material" | "video" | "slides" | "simulation" | "quiz" | "test";
  title: string;
  content?: string;
  assetId?: string | null;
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
