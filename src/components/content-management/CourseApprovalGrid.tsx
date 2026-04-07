import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'wouter';
import {
  FileEdit,
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  ChevronRight,
  Inbox,
  Send,
  Globe,
  MessageSquare
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { apiRequest } from '@/lib/queryClient';
import { readAdminSession } from '@/utils/session';

// 1. Required Course Schema
export interface Course {
  id: string;
  title: string;
  tutor: string;
  category: string;
  description: string;
  feedback?: string;
  modules?: unknown[]; // Tracks completed content blocks
  expectedModules: number; // The target milestone
  complexity: "simple" | "advanced";
  mode: "on-demand" | "cohort" | "workshop";
  phase: "to_view" | "waiting_approval" | "edit_requested" | "approved";
}

// Mock Data incorporating all interface properties
const MOCK_COURSES: Course[] = [
  {
    id: 'course_101',
    title: 'Advanced React Patterns',
    tutor: 'Jane Doe',
    category: 'Software Engineering',
    description: 'Deep dive into concurrent rendering, highly reusable hooks, and standard architecture patterns for large scale applications. Requires basic knowledge of functional components.',
    feedback: 'Missing quiz modules in section 2. Need better transitions.',
    modules: [{}, {}, {}, {}, {}, {}, {}, {}], // Full modules
    expectedModules: 8,
    complexity: 'advanced',
    mode: 'cohort',
    phase: 'edit_requested'
  },
  {
    id: 'course_102',
    title: 'Intro to UI/UX Principles',
    tutor: 'John Smith',
    category: 'Design Systems',
    description: 'Learn color theory, grid layouts, and accessibility basics for digital products.',
    modules: [{}, {}, {}], // Completed payload
    expectedModules: 3,
    complexity: 'simple',
    mode: 'on-demand',
    phase: 'to_view'
  },
  {
    id: 'course_105',
    title: 'Figma for Complete Beginners',
    tutor: 'John Smith',
    category: 'Design Systems',
    description: 'Walkthrough of auto-layout, components, and basic prototyping in Figma.',
    modules: [{}], // Incomplete payload
    expectedModules: 4,
    complexity: 'simple',
    mode: 'on-demand',
    phase: 'to_view'
  },
  {
    id: 'course_103',
    title: 'Cloud Architecture Workshop',
    tutor: 'Alice Wang',
    category: 'DevOps',
    description: 'Hands on live session building highly available infrastructure on AWS.',
    modules: [{}, {}, {}, {}, {}],
    expectedModules: 5,
    complexity: 'advanced',
    mode: 'workshop',
    phase: 'waiting_approval'
  },
  {
    id: 'course_104',
    title: 'Python for Data Analysis',
    tutor: 'Bob Miller',
    category: 'Data Science',
    description: 'Pandas, NumPy, and beginner statistical models. The complete starter pack for analysts.',
    feedback: 'Passed all final review checks safely.',
    modules: [{}, {}, {}, {}, {}, {}],
    expectedModules: 6,
    complexity: 'advanced',
    mode: 'on-demand',
    phase: 'approved'
  }
];

import { courseService, CourseData } from '@/lib/courseService';

export const CourseApprovalGrid = () => {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  // 1. Unified State Management
  const [courses, setCourses] = useState<CourseData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [phaseFilter, setPhaseFilter] = useState<string>('all');
  const [complexityFilter, setComplexityFilter] = useState<string>('all');
  const [deliveryFilter, setDeliveryFilter] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isActionLoading, setIsActionLoading] = useState<string | null>(null);

  // Load from both Simulated Backend (Mock) and Real API
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        // 1. Fetch Mock Data
        const mockData = await courseService.fetchCourses();
        
        // 2. Fetch Real Submissions if Admin is logged in
        const session = readAdminSession();
        let realData: CourseData[] = [];
        
        if (session?.token) {
          try {
            const res = await apiRequest('GET', '/api/admin/course-submissions', undefined, { 
              headers: { 'Authorization': `Bearer ${session.token}` } 
            });
            const data = await res.json();
            
            if (data.submissions) {
              realData = data.submissions.map((sub: any) => ({
                id: sub.submissionId,
                title: sub.courseName,
                tutor: sub.tutor?.user?.fullName || "Tutor",
                category: sub.category,
                description: sub.description || "Blueprint submission details.",
                expectedModules: sub.moduleCount || 1,
                modules: [],
                complexity: sub.submissionMode === 'advanced' ? 'advanced' : 'simple',
                mode: 'on-demand',
                phase: sub.status === 'pending_review' ? 'waiting_approval' : 
                       sub.status === 'accepted' ? 'approved' :
                       sub.status === 'rejected' ? 'edit_requested' : 'to_view'
              }));
            }
          } catch (e) {
            console.error("Real submissions fetch failed:", e);
          }
        }

        // 3. Unify Datasets
        setCourses([...mockData, ...realData]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // Data Filtering via useMemo
  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      const matchPhase = phaseFilter === 'all' || course.phase === phaseFilter;
      const matchComp = complexityFilter === 'all' || course.complexity === complexityFilter;
      const matchDelivery = deliveryFilter === 'all' || course.mode === deliveryFilter;
      return matchPhase && matchComp && matchDelivery;
    });
  }, [courses, phaseFilter, complexityFilter, deliveryFilter]);

  const handleEditCourse = (courseId: string, complexity: string) => {
    setLocation(`/admin/builder/${courseId}?complexity=${complexity}`);
  };

  const handlePublish = (id: string) => {
    setIsActionLoading(id);
    // Simulate async publishing action
    setTimeout(() => {
      setIsActionLoading(null);
      toast({ title: 'Course Published', description: 'The course is now live on the platform ecosystem.' });
    }, 1000);
  };

  const getPhaseConfig = (phase: string) => {
    switch (phase) {
      case 'to_view': return { topColor: 'bg-amber-400', color: 'text-amber-700', bg: 'bg-amber-100/50', label: 'To be Viewed' };
      case 'edit_requested': return { topColor: 'bg-rose-400', color: 'text-rose-700', bg: 'bg-rose-100/50', label: 'Requested for Edit' };
      case 'waiting_approval': return { topColor: 'bg-blue-400', color: 'text-blue-700', bg: 'bg-blue-100/50', label: 'Waiting for Approval' };
      case 'approved': return { topColor: 'bg-emerald-400', color: 'text-emerald-700', bg: 'bg-emerald-100/50', label: 'Approved' };
      default: return { topColor: 'bg-slate-400', color: 'text-slate-600', bg: 'bg-slate-50', label: 'Pending' };
    }
  };

  const getComplexityConfig = (comp: string) => {
    if (comp === 'advanced') return { color: 'text-rose-600', bg: 'bg-rose-50' };
    return { color: 'text-emerald-600', bg: 'bg-emerald-50' };
  };

  const getModeConfig = (mode: string) => {
    if (mode === 'on-demand') return { color: 'text-blue-600', bg: 'bg-blue-50' };
    if (mode === 'cohort') return { color: 'text-purple-600', bg: 'bg-purple-50' };
    return { color: 'text-orange-600', bg: 'bg-orange-50' };
  };

  return (
    <div className="space-y-8 pb-12">
      {/* 2. Advanced Multi-Filter Header */}
      <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-[#1E3A47]/5 space-y-6">
        <div className="flex justify-between items-center border-b border-[#1E3A47]/5 pb-4">
          <div>
            <h2 className="text-2xl font-black tracking-tight text-[#1E3A47]">Review Hub</h2>
            <p className="text-sm font-bold text-[#1E3A47]/40">Manage sub-phases, reviews, and builder environments.</p>
          </div>
          {/* Metric Tracker */}
          <div className="bg-[#1E3A47]/5 px-4 py-2 rounded-xl border border-[#1E3A47]/10">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#1E3A47]/60">Total Active: </span>
            <span className="text-lg font-black">{filteredCourses.length}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Group 1: Phase */}
          <div className="space-y-3">
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#B24531]">Phase Filter</h4>
            <div className="flex flex-wrap gap-2">
              {['all', 'to_view', 'waiting_approval', 'edit_requested', 'approved'].map(p => (
                <button
                  key={p}
                  onClick={() => setPhaseFilter(p)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors border ${phaseFilter === p
                    ? 'bg-[#1E3A47] text-white border-[#1E3A47]'
                    : 'bg-[#F8FAFB] text-[#1E3A47]/60 border-[#1E3A47]/10 hover:bg-[#1E3A47]/5'
                    }`}
                >
                  {p.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* Group 2: Complexity */}
          <div className="space-y-3">
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#B24531]">Complexity Tier</h4>
            <div className="flex flex-wrap gap-2">
              {['all', 'simple', 'advanced'].map(c => (
                <button
                  key={c}
                  onClick={() => setComplexityFilter(c)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors border ${complexityFilter === c
                    ? 'bg-[#1E3A47] text-white border-[#1E3A47]'
                    : 'bg-[#F8FAFB] text-[#1E3A47]/60 border-[#1E3A47]/10 hover:bg-[#1E3A47]/5'
                    }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Group 3: Mode */}
          <div className="space-y-3">
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#B24531]">Delivery Engine</h4>
            <div className="flex flex-wrap gap-2">
              {['all', 'on-demand', 'cohort', 'workshop'].map(m => (
                <button
                  key={m}
                  onClick={() => setDeliveryFilter(m)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors border ${deliveryFilter === m
                    ? 'bg-[#1E3A47] text-white border-[#1E3A47]'
                    : 'bg-[#F8FAFB] text-[#1E3A47]/60 border-[#1E3A47]/10 hover:bg-[#1E3A47]/5'
                    }`}
                >
                  {m.replace('-', ' ')}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Dynamic Course Card Grid Rendering */}
      {filteredCourses.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-[#1E3A47]/10 rounded-3xl p-16 flex flex-col items-center justify-center text-center opacity-60 mt-8">
          <Inbox size={48} className="text-[#1E3A47]/20 mb-4" />
          <p className="text-xl font-black italic uppercase tracking-tighter">No specific pipeline results</p>
          <p className="text-sm font-bold mt-2">Try widening the selected filter lanes.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredCourses.map((course, idx) => {
            const isExpanded = expandedId === course.id;
            const ProgressMath = Math.min(100, ((course.modules?.length || 0) / course.expectedModules) * 100);
            const isPayloadComplete = ProgressMath >= 100;

            return (
              <motion.div
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2, delay: idx * 0.05 }}
                key={course.id}
                className={`bg-white shadow-sm rounded-[2rem] p-6 pt-7 flex flex-col hover:shadow-md transition-[box-shadow,grid-column] relative overflow-hidden group ${isExpanded ? 'md:col-span-2 xl:col-span-2' : 'col-span-1'
                  }`}
              >
                {/* Top strip */}
                <div className={`absolute top-0 left-0 right-0 h-1.5 ${getPhaseConfig(course.phase).topColor}`} />

                {/* Dynamic Badges */}
                <div className="flex items-center justify-between gap-2 mb-6">
                  <div className={`px-3 py-1 rounded-full text-[10px] font-bold ${getPhaseConfig(course.phase).bg} ${getPhaseConfig(course.phase).color}`}>
                    {getPhaseConfig(course.phase).label}
                  </div>
                  <div className="flex gap-2">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold capitalize ${getComplexityConfig(course.complexity).bg} ${getComplexityConfig(course.complexity).color}`}>
                      {course.complexity}
                    </span>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold capitalize ${getModeConfig(course.mode).bg} ${getModeConfig(course.mode).color}`}>
                      {course.mode.replace('-', ' ')}
                    </span>
                  </div>
                </div>

                {/* Typography Layer */}
                <h3 className="text-xl font-bold leading-tight mb-2 text-[#1E3A47]">{course.title}</h3>
                <p className="text-sm font-medium text-[#B24531] mb-4">
                  {course.tutor} · {course.category}
                </p>

                {/* Card Body Conditioning */}
                <p className={`text-sm text-slate-500 leading-relaxed mb-6 ${isExpanded ? '' : 'line-clamp-2'}`}>
                  {course.description}
                </p>

                {/* 4. Expansion Insights Drawer */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden border-t border-[#1E3A47]/5 pt-6 mt-2 mb-6 space-y-6"
                    >

                      {/* Course Payload Tracking Progress Bar */}
                      <div className="bg-[#F8FAFB] p-5 rounded-2xl border border-[#1E3A47]/5">
                        <div className="flex justify-between items-end mb-4">
                          <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#B24531]">Course Structure</h4>
                          <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-md ${isPayloadComplete ? 'bg-emerald-100 text-emerald-700' : 'bg-[#1E3A47]/10 text-[#1E3A47]/60'
                            }`}>
                            {course.expectedModules} modules target
                          </span>
                        </div>

                        <div className="h-3 w-full bg-[#1E3A47]/10 rounded-full overflow-hidden mb-3">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${ProgressMath}%` }}
                            transition={{ duration: 0.5, ease: "easeOut" }}
                            className={`h-full rounded-full ${isPayloadComplete ? 'bg-emerald-500' : 'bg-[#1E3A47]'}`}
                          />
                        </div>

                        <p className="text-xs font-bold text-[#1E3A47]/60">
                          {isPayloadComplete ? (
                            <span className="text-emerald-700 flex items-center gap-1.5"><CheckCircle2 size={14} /> Everything assembled. Ready.</span>
                          ) : (
                            `${course.expectedModules - (course.modules?.length || 0)} modules left to generate payload`
                          )}
                        </p>
                      </div>

                      {/* 5. Integrated Task Preview (ONLY for Phase: Edit Requested) */}
                      {course.phase === 'edit_requested' && (
                        <div className="space-y-4">
                          <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#B24531]">Active Review Tasks</h4>

                          <div className="space-y-2">
                            {[
                              { text: "Update thumbnail for Module 2", status: "verified" },
                              { text: "Fix typo in Lesson 4 description", status: "pending" },
                              { text: "HLS video segment #4 is lagging", status: "pending" }
                            ].map((task, i) => (
                              <div key={i} className="flex items-center justify-between p-3 bg-white border border-[#1E3A47]/5 rounded-xl text-xs font-bold shadow-sm">
                                <div className="flex items-center gap-3">
                                  <div className={cn(
                                    "w-4 h-4 rounded-full border-2 flex items-center justify-center",
                                    task.status === 'verified' ? "bg-emerald-500 border-emerald-500 text-white" : "border-slate-200"
                                  )}>
                                    {task.status === 'verified' && <CheckCircle2 size={10} />}
                                  </div>
                                  <span className={task.status === 'verified' ? "line-through text-slate-400" : "text-[#1E3A47]"}>
                                    {task.text}
                                  </span>
                                </div>
                                <Badge variant="outline" className={cn(
                                  "text-[8px] font-black uppercase tracking-widest",
                                  task.status === 'verified' ? "text-emerald-600 bg-emerald-50 border-emerald-100" : "text-amber-600 bg-amber-50 border-amber-100"
                                )}>
                                  {task.status}
                                </Badge>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* 5. Phase-Specific Action Dispatcher */}
                <div className="mt-auto pt-6 border-t border-slate-100 flex flex-col gap-3">
                  <div className="flex gap-3">
                    <button
                      onClick={() => setExpandedId(isExpanded ? null : course.id)}
                      className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${course.phase === 'edit_requested'
                        ? 'bg-rose-50 text-rose-600 hover:bg-rose-100'
                        : 'bg-[#F8FAFB] hover:bg-slate-100 text-[#1E3A47]'
                        }`}
                    >
                      Details
                    </button>

                    {/* dynamic phase actions maps */}
                    {course.phase === 'to_view' && (
                      <button
                        onClick={() => handleEditCourse(course.id, course.complexity)}
                        className="flex-1 flex items-center justify-center gap-2 bg-[#2A3F4C] hover:bg-slate-800 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-colors"
                      >
                        <FileEdit size={14} /> Edit
                      </button>
                    )}

                    {course.phase === 'waiting_approval' && (
                      <button
                        onClick={() => handleEditCourse(course.id, course.complexity)}
                        className="flex-1 flex items-center justify-center gap-2 bg-[#006BFF] hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-lg shadow-blue-500/10"
                      >
                        <FileEdit size={14} /> Review & Edit
                      </button>
                    )}

                    {course.phase === 'edit_requested' && (
                      <button
                        onClick={() => handleEditCourse(course.id, course.complexity)}
                        className="flex-1 flex items-center justify-center gap-2 bg-[#B24531] hover:bg-red-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-colors"
                      >
                        <Send size={14} className="-rotate-45" /> Edit
                      </button>
                    )}

                    {course.phase === 'approved' && (
                      <button
                        onClick={() => handlePublish(course.id)}
                        disabled={isActionLoading === course.id}
                        className="flex-1 flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-600/50 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-colors"
                      >
                        {isActionLoading === course.id ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <><Globe size={14} /> Publish</>
                        )}
                      </button>
                    )}
                  </div>

                  <p className="text-[9px] font-black uppercase tracking-[0.2em] text-center text-slate-300 mt-2">
                    Review Actions Only
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};
