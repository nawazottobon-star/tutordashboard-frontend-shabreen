import { COURSE_REGISTRY } from '../data/courses';
import { Module, Asset } from '../components/content-management/types';
import { apiRequest } from './queryClient';
import { readAdminSession } from '../utils/session';

const STORAGE_KEY = 'tutor_course_storage';

export interface CourseData {
  id: string;
  title: string;
  tutor: string;
  category: string;
  description: string;
  complexity: "simple" | "advanced";
  mode: "on-demand" | "cohort" | "workshop";
  phase: "to_view" | "waiting_approval" | "edit_requested" | "approved";
  feedback?: string;
  expectedModules: number;
  modules: Module[];
  assets: Asset[];
}

// 1. Storage Helpers
const getStorage = (): Record<string, CourseData> => {
  if (typeof window === 'undefined') return {};
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved ? JSON.parse(saved) : {};
};

const saveToStorage = (data: Record<string, CourseData>) => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
};

// 2. Service Logic
export const courseService = {
  /**
   * Fetches all courses with unified metadata and content.
   * Merges JSON defaults with LocalStorage overrides.
   */
  async fetchCourses(): Promise<CourseData[]> {
    const storage = getStorage();
    const courses = { ...COURSE_REGISTRY, ...storage };
    return Object.values(courses);
  },

  /**
   * Fetches a specific course by ID.
   */
  async fetchCourseById(id: string): Promise<CourseData | null> {
    const storage = getStorage();
    if (storage[id]) return storage[id];
    
    // Fallback to Registry (JSON/Mock)
    const jsonCourse = COURSE_REGISTRY[id];
    if (jsonCourse) {
      return jsonCourse;
    }

    // Try Backend (Real DB)
    try {
      const session = readAdminSession();
      if (!session?.token) return null;

      const res = await apiRequest('GET', `/api/admin/course-submissions/${id}`, undefined, {
        headers: { 'Authorization': `Bearer ${session.token}` }
      });

      const data = await res.json();
      if (data.submission) {
        const sub = data.submission;
        
        // Map DB Submission to CourseData
        const modules: Module[] = (sub.structuredCurriculum as any)?.modules || [
          {
            id: `mod-${id}-default`,
            title: sub.courseName || "Tutor Blueprint",
            subModules: []
          }
        ];

        const assets: Asset[] = (sub.structuredCurriculum as any)?.assets || [];

        return {
          id: sub.submissionId,
          title: sub.courseName,
          tutor: sub.tutor?.user?.fullName || "Tutor",
          category: sub.category || "General",
          description: sub.description || "",
          complexity: sub.submissionMode === 'advanced' ? 'advanced' : 'simple',
          mode: 'on-demand',
          phase: sub.status === 'rejected' ? 'edit_requested' : 
                 sub.status === 'pending_review' ? 'waiting_approval' : 'to_view',
          expectedModules: sub.moduleCount || 1,
          modules: modules,
          assets: assets
        };
      }
    } catch (error) {
      console.error("[courseService] Failed to fetch course from backend:", error);
    }
    
    return null;
  },

  /**
   * Persists course updates to LocalStorage.
   * NOTE: To sync back to physical JSON files, the user must request a 'Sync to Disk' 
   * which Antigravity (the assistant) can handle.
   */
  async saveCourse(course: CourseData): Promise<void> {
    const storage = getStorage();
    storage[course.id] = course;
    saveToStorage(storage);
    console.log(`[courseService] Course ${course.id} saved to LocalStorage.`);
  },

  /**
   * Clears specific course storage to revert to JSON source.
   */
  async revertCourse(id: string): Promise<void> {
    const storage = getStorage();
    delete storage[id];
    saveToStorage(storage);
  }
};
