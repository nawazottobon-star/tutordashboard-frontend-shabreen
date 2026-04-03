import { Asset, Module } from "./types";

export const MOCK_ASSETS: Asset[] = [
  // Tutor Uploads
  { id: '1', title: 'React Hooks Intro', size: '45MB', type: 'video', url: 'https://www.w3schools.com/html/mov_bbb.mp4', source: 'tutor', uploadedBy: 'Tutor Sarah', createdAt: '2026-03-20T10:30:00Z' },
  { id: '2', title: 'Full Syllabus PDF', size: '1.2MB', type: 'document', url: 'https://www.learningcontainer.com/wp-content/uploads/2019/09/sample-pdf-file.pdf', source: 'tutor', uploadedBy: 'Tutor Sarah', createdAt: '2026-03-21T09:15:00Z' },
  { id: '3', title: 'Advanced patterns', size: '8.5MB', type: 'slides', url: 'https://scholar.harvard.edu/files/tanya_monestier/files/sample_powerpoint_presentation.pptx', source: 'tutor', uploadedBy: 'Tutor Sarah', createdAt: '2026-03-22T14:45:00Z' },
  {
    id: "img-1",
    title: "Lesson Diagram.png",
    type: "image",
    size: "1.2MB",
    url: "https://images.unsplash.com/photo-1633356122544-f134324a6cee?q=80&w=2070&auto=format&fit=crop",
    source: "cm",
    uploadedBy: "Admin Alex",
    createdAt: "2024-03-20T10:00:00Z"
  },
  {
    id: "img-2",
    title: "Project Overview Cover.jpg",
    type: "image",
    size: "2.5MB",
    url: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=2015&auto=format&fit=crop",
    source: "tutor",
    uploadedBy: "Tutor Sarah",
    createdAt: "2024-03-21T09:30:00Z"
  },
  
  // CM Uploads (Team Pool)
  { id: 'cm_1', title: 'Branded Slide Deck v2', size: '12MB', type: 'slides', url: 'https://www.learningcontainer.com/wp-content/uploads/2020/05/sample-pptx-file.pptx', source: 'cm', uploadedBy: 'Admin Alex', createdAt: '2026-03-28T11:00:00Z' },
  { id: 'cm_4', title: 'Strategy Framework 2026.pptx', size: '18.5MB', type: 'slides', url: 'https://www.vt.edu/content/dam/vt_edu/about/brand/VPT-PowerPoint-Slides.pptx', source: 'cm', uploadedBy: 'Manager Mike', createdAt: '2026-03-31T10:00:00Z' },
  { id: 'cm_5', title: 'Sample PPT Presentation.ppt', size: '500KB', type: 'slides', url: 'https://file-examples.com/storage/fe0f7b6b9b8c1b6c2c6f2d2/2017/08/file_example_PPT_500kB.ppt', source: 'cm', uploadedBy: 'Admin Alex', createdAt: '2026-04-01T12:00:00Z' },
  { id: 'cm_2', title: 'Quiz Guidelines PDF', size: '2.1MB', type: 'document', url: 'https://www.learningcontainer.com/wp-content/uploads/2019/09/sample-pdf-file.pdf', source: 'cm', uploadedBy: 'Manager Mike', createdAt: '2026-03-29T16:20:00Z' },
  { id: 'cm_3', title: 'Approved Intro B-Roll', size: '250MB', type: 'video', url: 'https://www.w3schools.com/html/mov_bbb.mp4', source: 'cm', uploadedBy: 'Admin Alex', createdAt: '2026-03-30T08:45:00Z' }
];

export const INITIAL_MODULES: Module[] = [
  {
    id: "m1",
    title: "MODULE 2: CORE CONCEPTS",
    subModules: [
      {
        id: "s1",
        title: "State & Props",
        type: "learning",
        content: []
      },
      {
        id: "s3",
        title: "Module Final Assessment",
        type: "learning",
        isModuleQuiz: true,
        content: [
          {
            id: "q_final_1",
            type: "quiz",
            title: "Final Assessment",
            content: JSON.stringify({ questions: [] })
          }
        ]
      }
    ]
  }
];

export const MOCK_COURSE_FEEDBACK: Record<string, string> = {
  "default": "Ensure all modules meet the complexity requirements.",
};

// colorSchema for rehype-sanitize - now expanded for full Markdown support
export const colorSchema = {
  tagNames: [
    'span', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 
    'blockquote', 'strong', 'em', 'del', 'ul', 'ol', 'li', 
    'a', 'img', 'br', 'hr', 'code', 'pre'
  ],
  attributes: {
    span: ['style'],
    a: ['href', 'title', 'target'],
    img: ['src', 'alt', 'title', 'width', 'height'],
    code: ['className']
  },
};
