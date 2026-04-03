import { useEffect, useMemo, useState, useRef } from 'react';
import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { useLocation } from 'wouter';
import { cn } from "@/lib/utils";
import { useQuery, useInfiniteQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { useTutorDashboard, type DeliveryFormat } from '@/contexts/TutorDashboardContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Mail,
  Sparkles,
  Loader2,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Users,
  TrendingUp,
  Bell,
  Home,
  BookOpen,
  Activity,
  Filter,
  ListFilter,
  X,
  Check,
  Plus,
  Video,
  Clock,
  IndianRupee,
  Minus,
  GraduationCap,
  Calendar,
  ExternalLink,
  ClipboardList,
  Library,
  Presentation,
  MonitorPlay,
  BookText
} from "lucide-react";
import { useEmailSelection } from '@/hooks/useEmailSelection';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuCheckboxItem,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ChatbotStatsCard } from '@/components/tutor/ChatbotStatsCard';
import { ChatbotOverviewCard } from '@/components/tutor/ChatbotOverviewCard';
import { PerLearnerStatsCard } from '@/components/tutor/PerLearnerStatsCard';



type EnrollmentRow = {
  enrollmentId: string;
  enrolledAt: string;
  status: string;
  userId: string;
  fullName: string;
  email: string;
  batchNo?: number;
};




type ProgressRow = {
  userId: string;
  fullName: string;
  email: string;
  enrolledAt: string;
  completedModules: number;
  totalModules: number;
  percent: number;
  batchNo?: number;
};

enum LearnerStatus {
  NEEDS_SUPPORT = 'NEEDS_SUPPORT',
  MAKING_PROGRESS = 'MAKING_PROGRESS',
  ON_TRACK = 'ON_TRACK',
  COMPLETED = 'COMPLETED'
}

interface Learner extends ProgressRow {
  status: LearnerStatus;
}

type Cohort = {
  cohortId: string;
  name: string;
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
};


type FrictionAnalysis = {
  dominantStruggle: 'No Interest' | 'No Time' | 'Not Engaging' | 'No Understanding' | 'None';
  severity: 'Low' | 'Medium' | 'High';
  explanation: string;
  signals: string[];
  scores: Record<string, number>;
  contentFriction: boolean;
};

type ActivityLearner = {
  id: string;
  userId: string;
  courseId: string;
  fullName?: string | null;
  email?: string | null;
  module: string;
  moduleName?: string | null;
  topicId: string | null;
  topicTitle?: string | null;
  type: string;
  title: string;
  description: string;
  derivedStatus: string | null;
  statusReason?: string | null;
  timestamp: string;
  analysis?: FrictionAnalysis | null;
};

type ActivitySummary = {
  engaged: number;
  attention_drift: number;
  content_friction: number;
  unknown: number;
};

type CourseTopic = {
  topicId: string;
  topicName: string;
  moduleNo: number;
  moduleName?: string;
};

const NumberTicker = ({ value, suffix = "" }: { value: number; suffix?: string }) => {
  const count = useMotionValue(0);
  const rounded = useTransform(count, (latest) => Math.round(latest));
  const [displayValue, setDisplayValue] = useState(0);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (value > 0 && !hasAnimated.current) {
      animate(count, value, {
        duration: 1.2,
        ease: "easeOut",
      });
      hasAnimated.current = true;
    } else if (hasAnimated.current) {
      count.set(value);
    }
  }, [value]);

  useEffect(() => {
    return rounded.onChange((v) => setDisplayValue(v));
  }, [rounded]);

  return <span>{displayValue}{suffix}</span>;
};

const SphereIcon = ({ color, size = "w-10 h-10" }: { color: string, size?: string }) => {
  return (
    <div className={`${size} rounded-full relative overflow-hidden shrink-0 shadow-lg`} style={{
      background: `radial-gradient(circle at 30% 30%, white 0%, ${color} 60%, ${color} 100%)`,
      boxShadow: `inset -4px -4px 12px rgba(0,0,0,0.2), 0 8px 16px ${color}30`
    }}>
      <div className="absolute inset-0 opacity-40 bg-[radial-gradient(circle_at_center,_white_0%,_transparent_70%)]" />
    </div>
  );
};

interface WorkshopOffering {
  offeringId: string;
  title: string;
  description: string;
  isActive: boolean;
}

interface Workshop {
  workshopId: string;
  offeringId: string;
  tutorId: string;
  googleMeetLink: string;
  maxSeats: number | null;
  createdAt: string;
  offering: {
    title: string;
    description: string;
    isActive: boolean;
    _count: {
      registrations: number;
    };
    workshopSessions: Array<{
      scheduledAt: string;
      sessionNo: number;
    }>;
  };
}

type TutorDashboardView = 'command-center' | 'classroom' | 'live-monitor';

const formatRelativeTime = (dateString: string | Date | undefined) => {
  if (!dateString) return 'Unknown';
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 0) return 'Just now';
  if (diffInSeconds < 60) return `${diffInSeconds}s ago`;
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  return `${diffInDays}d ago`;
};

const formatFullTimestamp = (dateString: string | Date | undefined) => {
  if (!dateString) return 'Missing Timestamp';
  const date = new Date(dateString);
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
};

export default function TutorDashboardPage({ view = 'command-center' }: { view?: TutorDashboardView }) {
  const {
    session,
    headers,
    isTutorOrAdmin,
    selectedCourseId,
    selectedFormat,
    selectedCohortId,
    courses,
    coursesLoading,
    coursesFetched,
    handleCourseSelect,
    handleFormatSelect,
    handleCohortSelect,
    handleLogout,
  } = useTutorDashboard();
  const { toast } = useToast();
  const [location, setLocation] = useLocation();

  const [selectedLearnerId, setSelectedLearnerId] = useState<string | null>(null);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [emailFormData, setEmailFormData] = useState({ to: '' as string | string[], fullName: '', subject: '', message: '' });
  const [emailSending, setEmailSending] = useState(false);
  const [isImprovingEmail, setIsImprovingEmail] = useState(false);
  const alertSelection = useEmailSelection();
  const enrollmentSelection = useEmailSelection();

  // --- Learner Progress Sort & Filter State ---
  const [progressSort, setProgressSort] = useState<string>('progress-desc');
  const [progressFilters, setProgressFilters] = useState({
    statuses: [] as LearnerStatus[],
    range: 'all' as string,
    incompleteOnly: false
  });

  // --- Engagement & Alerts State ---
  const [activeAlertFilter, setActiveAlertFilter] = useState<'all' | 'engaged' | 'attention_drift' | 'content_friction' | 'unknown'>('all');
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  // --- Friction Radar State ---
  const [alertViewMode, setAlertViewMode] = useState<'all' | 'radar'>('all');
  const [selectedBatch, setSelectedBatch] = useState<string>('all');
  const lastSyncedCohortRef = useRef<string | null>(null);
  const [leaderboardMode, setLeaderboardMode] = useState<'individual' | 'batch'>('individual');
  const lastEnrollmentsRef = useRef<EnrollmentRow[] | null>(null);
  const lastProgressRef = useRef<{ learners: ProgressRow[]; totalModules: number } | null>(null);
  const lastActivityRef = useRef<{ learners: ActivityLearner[]; summary: ActivitySummary } | null>(null);

  // --- Submissions / Proposals Query ---
  const { data: submissionsData, isLoading: submissionsLoading } = useQuery({
    queryKey: ["/api/course-submissions/me"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/course-submissions/me", undefined, { headers });
      return res.json();
    },
    enabled: !!session,
  });

  const submissions = submissionsData?.submissions ?? [];


  const {
    data: workshopsResponse,
    isLoading: workshopsLoading
  } = useQuery<{ workshops: Workshop[] }>({
    queryKey: ['tutor-workshops'],
    enabled: isTutorOrAdmin && !!session,
    queryFn: async () => {
      const response = await apiRequest('GET', '/api/workshops', undefined, headers ? { headers } : undefined);
      return response.json();
    }
  });

  // Protect the dashboard: Redirect logic is now handled in the render phase
  // based on selectedFormat and courses.length to support the Topic-First flow.
  useEffect(() => {
    setSelectedLearnerId(null);
    handleCohortSelect(null);
  }, [selectedCourseId, handleCohortSelect]);

  const {
    data: cohortsResponse,
    isLoading: cohortsLoading,
    isFetched: cohortsFetched
  } = useQuery<{ cohorts: Cohort[] }>({
    queryKey: ['tutor-cohorts', selectedCourseId],
    enabled: Boolean(selectedCourseId) && Boolean(headers),
    staleTime: 20_000,
    placeholderData: (previous) => previous,
    queryFn: async () => {
      const response = await apiRequest(
        'GET',
        `/api/tutors/${selectedCourseId}/cohorts`,
        undefined,
        headers ? { headers } : undefined
      );
      return response.json();
    }
  });

  const cohorts = useMemo(() => {
    return [...(cohortsResponse?.cohorts ?? [])].sort((a, b) => {
      // Sort by startsAt desc, then by name desc as a fallback
      const dateA = a.startsAt ? new Date(a.startsAt).getTime() : 0;
      const dateB = b.startsAt ? new Date(b.startsAt).getTime() : 0;
      if (dateB !== dateA) return dateB - dateA;
      return b.name.localeCompare(a.name);
    });
  }, [cohortsResponse?.cohorts]);

  useEffect(() => {
    if (cohortsFetched && cohorts.length > 0 && !selectedCohortId) {
      handleCohortSelect(cohorts[0].cohortId);
    }
  }, [cohorts, cohortsFetched, selectedCohortId, handleCohortSelect]);

  // Track if we are in the middle of picking the default cohort
  const isCohortInitializing = cohortsFetched && cohorts.length > 0 && !selectedCohortId;
  const isStatsReady = cohortsFetched && !isCohortInitializing;



  const {
    data: enrollmentsResponse,
    isLoading: enrollmentsLoading,
    isFetching: enrollmentsFetching
  } = useQuery<{ enrollments: EnrollmentRow[] }>({
    queryKey: ['tutor-enrollments', selectedCourseId, selectedCohortId, selectedFormat],
    enabled: Boolean(selectedCourseId) && Boolean(headers) && isStatsReady,
    staleTime: 20_000,
    placeholderData: (previous) => previous,
    queryFn: async () => {
      const url = `/api/tutors/${selectedCourseId}/enrollments${selectedFormat === 'ondemand' ? '?format=ondemand' : selectedCohortId ? `?cohortId=${selectedCohortId}` : ''}`;
      const response = await apiRequest(
        'GET',
        url,
        undefined,
        headers ? { headers } : undefined
      );
      return response.json();
    }
  });

  const {
    data: progressResponse,
    isLoading: progressLoading,
    isFetching: progressFetching
  } = useQuery<{ learners: ProgressRow[]; totalModules: number }>({
    queryKey: ['tutor-progress', selectedCourseId, selectedCohortId, selectedFormat],
    enabled: Boolean(selectedCourseId) && Boolean(headers) && isStatsReady,
    staleTime: 20_000,
    placeholderData: (previous) => previous,
    queryFn: async () => {
      const url = `/api/tutors/${selectedCourseId}/progress${selectedFormat === 'ondemand' ? '?format=ondemand' : selectedCohortId ? `?cohortId=${selectedCohortId}` : ''}`;
      const response = await apiRequest(
        'GET',
        url,
        undefined,
        headers ? { headers } : undefined
      );
      return response.json();
    }
  });

  const getLearnerStatusEnum = (percent: number): LearnerStatus => {
    if (percent === 100) return LearnerStatus.COMPLETED;
    if (percent > 75) return LearnerStatus.ON_TRACK;
    if (percent > 25) return LearnerStatus.MAKING_PROGRESS;
    return LearnerStatus.NEEDS_SUPPORT;
  };

  const {
    data: topicsResponse,
    isLoading: topicsLoading
  } = useQuery<{ topics: CourseTopic[] }>({
    queryKey: ['tutor-topics', selectedCourseId],
    enabled: Boolean(selectedCourseId),
    queryFn: async () => {
      const response = await apiRequest(
        'GET',
        `/api/lessons/courses/${selectedCourseId}/topics`,
        undefined,
        headers ? { headers } : undefined
      );
      return response.json();
    }
  });

  const {
    data: activityResponse,
    isLoading: activityLoading,
    isFetching: activityFetching,
    error: activityError
  } = useQuery<{ learners: ActivityLearner[]; summary: ActivitySummary }>({
    queryKey: ['activity-summary', selectedCourseId, selectedCohortId, selectedFormat],
    enabled: Boolean(selectedCourseId) && Boolean(headers) && isStatsReady,
    refetchInterval: autoRefreshEnabled ? 10_000 : false,
    staleTime: 20_000,
    placeholderData: (previous) => previous,
    queryFn: async () => {
      const url = `/api/activity/courses/${selectedCourseId}/learners${selectedFormat === 'ondemand' ? '?format=ondemand' : selectedCohortId ? `?cohortId=${selectedCohortId}` : ''}`;
      const response = await apiRequest(
        'GET',
        url,
        undefined,
        headers ? { headers } : undefined
      );
      return response.json();
    }
  });

  useEffect(() => {
    if (enrollmentsResponse?.enrollments) {
      lastEnrollmentsRef.current = enrollmentsResponse.enrollments;
    }
  }, [enrollmentsResponse?.enrollments]);

  useEffect(() => {
    if (progressResponse) {
      lastProgressRef.current = progressResponse;
    }
  }, [progressResponse]);

  useEffect(() => {
    if (activityResponse) {
      lastActivityRef.current = activityResponse;
      setLastUpdated(new Date());
    }
  }, [activityResponse]);

  const enrollments = enrollmentsResponse?.enrollments ?? lastEnrollmentsRef.current ?? [];
  const progressPayload = progressResponse ?? lastProgressRef.current ?? { learners: [], totalModules: 0 };
  const activityPayload = activityResponse ?? lastActivityRef.current ?? {
    learners: [],
    summary: { engaged: 0, attention_drift: 0, content_friction: 0, unknown: 0 }
  };

  const allLearners = useMemo<Learner[]>(() => {
    if (!progressPayload.learners) return [];
    return progressPayload.learners.map(l => ({
      ...l,
      status: getLearnerStatusEnum(l.percent)
    }));
  }, [progressPayload.learners]);

  const filteredAndSortedLearners = useMemo(() => {
    // 1. Filter First
    let list = allLearners.filter(l => {
      // Status Filter
      if (progressFilters.statuses.length > 0 && !progressFilters.statuses.includes(l.status)) {
        return false;
      }

      // Range Filter
      if (progressFilters.range !== 'all') {
        const [min, max] = progressFilters.range.split('-').map(Number);
        if (l.percent < min || l.percent > max) return false;
      }

      // Incomplete Filter
      if (progressFilters.incompleteOnly && l.completedModules === l.totalModules) {
        return false;
      }

      return true;
    });

    // 2. Then Sort (on a copy/filtered list)
    return [...list].sort((a, b) => {
      switch (progressSort) {
        case 'progress-desc': return b.percent - a.percent;
        case 'progress-asc': return a.percent - b.percent;
        case 'modules-desc': return b.completedModules - a.completedModules;
        case 'name-asc': return a.fullName.localeCompare(b.fullName, undefined, { sensitivity: 'base' });
        case 'name-desc': return b.fullName.localeCompare(a.fullName, undefined, { sensitivity: 'base' });
        default: return 0;
      }
    });
  }, [allLearners, progressSort, progressFilters]);

  const filteredAlerts = useMemo(() => {
    const list = activityPayload.learners ?? [];
    if (activeAlertFilter === 'all') return list;
    return list.filter(l => l.derivedStatus === activeAlertFilter);
  }, [activityPayload.learners, activeAlertFilter]);

  // Friction Radar — groups learners by their dominant struggle category
  type FrictionCategory = 'No Understanding' | 'No Interest' | 'Not Engaging' | 'No Time';
  const FRICTION_CATEGORIES: { key: FrictionCategory; icon: string; color: string; bg: string; border: string }[] = [
    { key: 'No Understanding', icon: '❓', color: '#7C3AED', bg: '#F5F3FF', border: '#C4B5FD' },
    { key: 'No Interest', icon: '😴', color: '#DC2626', bg: '#FEF2F2', border: '#FCA5A5' },
    { key: 'Not Engaging', icon: '😒', color: '#D97706', bg: '#FFFBEB', border: '#FCD34D' },
    { key: 'No Time', icon: '⏰', color: '#2563EB', bg: '#EFF6FF', border: '#93C5FD' },
  ];

  const frictionGroups = useMemo(() => {
    const learners = activityPayload.learners ?? [];
    // 🔍 TEMP DEBUG
    console.log('[FrictionRadar] learners from API:', learners.map(l => ({
      name: l.fullName,
      analysis: l.analysis,
      dominant: l.analysis?.dominantStruggle,
    })));
    const groups: Record<FrictionCategory | 'unclassified', ActivityLearner[]> = {
      'No Understanding': [],
      'No Interest': [],
      'Not Engaging': [],
      'No Time': [],
      'unclassified': [],
    };
    learners.forEach(l => {
      const dominant = l.analysis?.dominantStruggle;
      if (dominant && dominant !== 'None' && dominant in groups) {
        groups[dominant as FrictionCategory].push(l);
      } else {
        groups['unclassified'].push(l);
      }
    });
    return groups;
  }, [activityPayload.learners]);

  const totalFrictionLearners = useMemo(() => {
    return FRICTION_CATEGORIES.reduce((sum, c) => sum + frictionGroups[c.key].length, 0);
  }, [frictionGroups]);

  const availableBatches = useMemo(() => {
    const batches = new Set<number>();
    allLearners.forEach(l => {
      if (l.batchNo !== undefined && l.batchNo !== null && l.batchNo !== 0) {
        batches.add(l.batchNo);
      }
    });
    return Array.from(batches).sort((a, b) => a - b);
  }, [allLearners]);

  const leaderboardData = useMemo(() => {
    if (leaderboardMode === 'individual') {
      // For individual mode, always show all learners in the cohort regardless of current batch filter
      return allLearners.map(l => ({
          ...l,
          points: l.completedModules * 10 
      })).sort((a, b) => b.percent - a.percent);
    } else {
      const batchMap = new Map<number, { batchNo: number; totalProgress: number; count: number; engagedCount: number }>();
      
      allLearners.forEach(l => {
        if (!l.batchNo) return;
        const entry = batchMap.get(l.batchNo) || { batchNo: l.batchNo, totalProgress: 0, count: 0, engagedCount: 0 };
        entry.totalProgress += l.percent;
        entry.count += 1;
        if (l.percent > 70) entry.engagedCount += 1;
        batchMap.set(l.batchNo, entry);
      });
      
      return Array.from(batchMap.values()).map(b => ({
        ...b,
        avgProgress: Math.round(b.totalProgress / b.count),
        engagementScore: Math.round((b.engagedCount / b.count) * 100)
      })).sort((a, b) => b.avgProgress - a.avgProgress);
    }
  }, [allLearners, leaderboardMode, selectedBatch]);

  // --- Batch Synchronization Logic ---
  // Detect cohort changes and auto-select the first available batch.
  useEffect(() => {
    if (selectedFormat === 'cohort') {
      // 1. Detect Cohort Change & Reset Selection
      if (selectedCohortId !== lastSyncedCohortRef.current) {
        setSelectedBatch('loading');
        lastSyncedCohortRef.current = selectedCohortId;
        return; // Wait for the fetch to resolve availableBatches
      }

      // 2. Once data is ready, pick the FIRST numerical batch
      if (!progressFetching && selectedBatch === 'loading') {
        if (availableBatches.length > 0) {
          setSelectedBatch(availableBatches[0].toString());
        } else {
          setSelectedBatch('all'); // Fallback if no specific batches exist
        }
      }
    } else {
      // Default for non-cohort formats
      if (selectedBatch !== 'all') setSelectedBatch('all');
    }
  }, [selectedCohortId, availableBatches, progressFetching, selectedFormat, selectedBatch]);

  const {
    data: historyResponse,
    isLoading: historyLoading,
    isFetchingNextPage: historyFetchingMore,
    fetchNextPage: fetchMoreHistory,
    hasNextPage: canFetchMoreHistory
  } = useInfiniteQuery<{ events: ActivityLearner[]; nextCursor: string | null; hasMore: boolean }>({
    queryKey: ['activity-history', selectedLearnerId, selectedCourseId],
    enabled: Boolean(selectedLearnerId) && Boolean(selectedCourseId) && Boolean(headers),
    initialPageParam: null,
    getNextPageParam: (lastPage) => lastPage.hasMore ? lastPage.nextCursor : undefined,
    queryFn: async ({ pageParam }) => {
      const cursorParam = pageParam ? `&before=${encodeURIComponent(pageParam as string)}` : '';
      const response = await apiRequest(
        'GET',
        `/api/activity/learners/${selectedLearnerId}/history?courseId=${selectedCourseId}&limit=15${cursorParam}`,
        undefined,
        headers ? { headers } : undefined
      );
      return response.json();
    }
  });

  const loadMoreRef = useRef<HTMLDivElement>(null);
  const timelineContainerRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    if (!canFetchMoreHistory || historyFetchingMore) return;
    
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        fetchMoreHistory();
      }
    }, { 
      root: timelineContainerRef.current,
      threshold: 0.1 
    });

    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current);
    }
    
    return () => observer.disconnect();
  }, [canFetchMoreHistory, historyFetchingMore, fetchMoreHistory]);

  const flattenedHistory = useMemo(() => {
    return historyResponse?.pages.flatMap(page => page.events) ?? [];
  }, [historyResponse]);

  // CRITICAL: Log API response for validation
  useEffect(() => {
    if (historyResponse) {
      console.log("Activity API:", historyResponse);
    }
  }, [historyResponse]);



  const learnerDirectory = useMemo(() => {
    const map = new Map<string, { fullName?: string; email?: string }>();
    enrollments.forEach((row) => {
      map.set(row.userId, { fullName: row.fullName, email: row.email });
    });
    (progressPayload.learners ?? []).forEach((row) => {
      if (!map.has(row.userId)) {
        map.set(row.userId, { fullName: row.fullName, email: row.email });
      }
    });
    return map;
  }, [enrollments, progressPayload.learners]);

  const topicTitleLookup = useMemo(() => {
    const map = new Map<string, { title: string; moduleNo: number; moduleName?: string }>();
    (topicsResponse?.topics ?? []).forEach((topic) => {
      map.set(topic.topicId, { title: topic.topicName, moduleNo: topic.moduleNo, moduleName: topic.moduleName });
    });
    return map;
  }, [topicsResponse?.topics]);

  const activitySummary = activityPayload.summary;
  const statusMeta: Record<
    NonNullable<ActivityLearner['derivedStatus']> | 'unknown',
    { label: string; badgeClass: string; description: string; dotClass: string; icon: React.ReactNode; accentColor: string; bgGradient: string }
  > = {
    engaged: {
      label: 'ENGAGED',
      badgeClass: 'bg-blue-50 text-[#006BFF] border-[#006BFF]/20',
      dotClass: 'bg-[#006BFF]',
      description: 'All focus',
      icon: <SphereIcon color="#006BFF" />,
      accentColor: '#006BFF',
      bgGradient: 'linear-gradient(135deg, rgba(240, 247, 255, 0.8), rgba(224, 239, 255, 0.4))'
    },
    attention_drift: {
      label: 'DRIFTING',
      badgeClass: 'bg-amber-50 text-amber-600 border-amber-200',
      dotClass: 'bg-amber-500',
      description: 'Needs nudge',
      icon: <SphereIcon color="#F59E0B" />,
      accentColor: '#F59E0B',
      bgGradient: 'linear-gradient(135deg, rgba(255, 251, 235, 0.8), rgba(254, 243, 199, 0.4))'
    },
    content_friction: {
      label: 'FRICTION',
      badgeClass: 'bg-rose-50 text-rose-600 border-rose-200',
      dotClass: 'bg-rose-500',
      description: 'Stuck!',
      icon: <SphereIcon color="#EF4444" />,
      accentColor: '#EF4444',
      bgGradient: 'linear-gradient(135deg, rgba(255, 241, 242, 0.8), rgba(255, 228, 230, 0.4))'
    },
    unknown: {
      label: 'UNKNOWN',
      badgeClass: 'bg-slate-50 text-slate-500 border-slate-200',
      dotClass: 'bg-slate-300',
      description: 'No data',
      icon: <SphereIcon color="#94A3B8" />,
      accentColor: '#94A3B8',
      bgGradient: '#F8FAFF'
    }
  };


  const statusOrder = ['engaged', 'attention_drift', 'content_friction', 'unknown'] as const;

  const selectedLearner = activityPayload.learners.find((learner) => learner.userId === selectedLearnerId) ?? null;
  const directoryIdentity = selectedLearnerId ? learnerDirectory.get(selectedLearnerId) : null;
  const selectedIdentity = selectedLearnerId ? {
    ...selectedLearner,
    fullName: directoryIdentity?.fullName || selectedLearner?.fullName || selectedLearner?.email?.split('@')[0] || 'Learner',
    email: directoryIdentity?.email || selectedLearner?.email
  } : null;
  const historyEvents = flattenedHistory;
  const sortedHistoryEvents = useMemo(() => {
    return [...historyEvents].sort((a, b) => {
      const diff = new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      if (diff !== 0) {
        return diff;
      }
      if (a.id && b.id && a.id !== b.id) {
        return a.id < b.id ? 1 : -1;
      }
      return 0;
    });
  }, [historyEvents]);


  const formatTimestamp = (timestamp: string) =>
    new Date(timestamp).toLocaleString(undefined, { hour: '2-digit', minute: '2-digit', year: 'numeric', month: 'short', day: 'numeric' });

  const EVENT_LABELS: Record<string, string> = {
    'idle.start': "Learner's attention wandered",
    'idle.end': "Learner is back on track",
    'video.play': 'Video started',
    'video.pause': 'Video paused',
    'video.buffer.start': 'Video buffering',
    'video.buffer.end': 'Video resumed',
    'lesson.view': 'Lesson viewed',
    'lesson.locked_click': 'Locked lesson clicked',
    'quiz.fail': 'Quiz attempt failed',
    'quiz.pass': 'Quiz passed',
    'quiz.retry': 'Quiz retried',
    'quiz.progress': 'Quiz progress updated',
    'progress.snapshot': 'Progress snapshot',
    'persona.change': 'Persona updated',
    'notes.saved': 'Notes saved',
    'cold_call.loaded': 'Cold-call prompt opened',
    'cold_call.submit': 'Cold-call response submitted',
    'cold_call.star': 'Cold-call star awarded',
    'cold_call.response_received': 'Tutor responded to cold-call',
    'tutor.prompt': 'Tutor prompt sent',
    'tutor.response_received': 'Learner is stuck on content',
  };

  const STATUS_REASON_LABELS: Record<string, string> = {
    no_interaction: 'No interaction detected',
    tab_hidden: 'Learner switched tabs',
    tab_visible: 'Learner is back on track',
    video_play: 'Video playing',
    video_pause: 'Video paused',
  };

  function friendlyLabel(source: string, dictionary: Record<string, string>): string {
    const normalized = source.toLowerCase();
    if (dictionary[normalized]) {
      return dictionary[normalized];
    }
    if (/\s/.test(source) || /[()]/.test(source)) {
      return source;
    }
    return source
      .replace(/[._]/g, ' ')
      .split(' ')
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  function formatEventLabel(eventType: string): string {
    return friendlyLabel(eventType, EVENT_LABELS);
  }

  function formatStatusReason(reason?: string | null): string | null {
    if (!reason) return null;
    return friendlyLabel(reason, STATUS_REASON_LABELS);
  }

  const handleOpenEmailModal = (students: { email: string; fullName: string } | Array<{ email: string; fullName: string }>) => {
    if (Array.isArray(students)) {
      if (students.length === 0) return;

      if (students.length === 1) {
        // Treat single student as single even if passed as array via bulk selection
        setEmailFormData({ to: students[0].email, fullName: students[0].fullName, subject: '', message: '' });
      } else {
        setEmailFormData({
          to: students.map(s => s.email),
          fullName: `${students.length} selected learners`,
          subject: '',
          message: ''
        });
      }
    } else {
      setEmailFormData({ to: students.email, fullName: students.fullName, subject: '', message: '' });
    }
    setIsEmailModalOpen(true);
  };

  const handleBulkEmail = (source: 'alert' | 'enrollment') => {
    const selection = source === 'alert' ? alertSelection : enrollmentSelection;
    const studentsToEmail: { email: string; fullName: string }[] = [];

    // Gather details for selected emails from reachable data
    const allLearners = [
      ...enrollments,
      ...(progressPayload.learners ?? [])
    ];

    selection.selectedEmails.forEach(email => {
      const learner = allLearners.find(l => l.email === email);
      if (learner) {
        studentsToEmail.push({ email: learner.email, fullName: learner.fullName });
      }
    });

    handleOpenEmailModal(studentsToEmail);
  };

  const handleImproveEmail = async () => {
    if (!emailFormData.message.trim() || !headers) return;

    setIsImprovingEmail(true);
    try {
      // Get current course name for context
      const currentCourse = courses.find(c => c.courseId === selectedCourseId);
      const courseName = currentCourse?.title || 'the course';

      const response = await apiRequest(
        'POST',
        '/api/tutors/email/improve',
        {
          message: emailFormData.message,
          learnerName: emailFormData.fullName,
          courseName: courseName
        },
        { headers }
      );

      const data = await response.json();

      if (data.improvedMessage) {
        setEmailFormData({
          ...emailFormData,
          message: data.improvedMessage
        });

        toast({
          title: 'Message improved',
          description: 'Your message has been enhanced. Review and edit if needed before sending.'
        });
      }
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'AI improvement failed',
        description: error?.message || 'Unable to improve message. Please try again.'
      });
    } finally {
      setIsImprovingEmail(false);
    }
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!headers) return;

    setEmailSending(true);
    try {
      await apiRequest(
        'POST',
        '/api/tutors/email',
        {
          to: emailFormData.to,
          subject: emailFormData.subject,
          message: emailFormData.message
        },
        { headers }
      );
      toast({
        title: 'Email sent',
        description: Array.isArray(emailFormData.to)
          ? `Your message has been sent to ${emailFormData.to.length} learners.`
          : `Your message to ${emailFormData.fullName} has been sent.`
      });
      setIsEmailModalOpen(false);
      alertSelection.clearSelection();
      enrollmentSelection.clearSelection();
    } catch (error: any) {
      let errorMessage = 'Failed to send email. Please try again.';

      // Attempt to extract structured error details from the response
      if (error instanceof Error && error.message.includes('{')) {
        try {
          const body = JSON.parse(error.message.substring(error.message.indexOf('{')));
          if (body.details) {
            errorMessage = `${body.message} (${body.details})`;
          } else if (body.message) {
            errorMessage = body.message;
          }
        } catch (e) {
          // Fallback to error message
          errorMessage = error.message;
        }
      } else if (error?.message) {
        errorMessage = error.message;
      }

      toast({
        variant: 'destructive',
        title: 'Error',
        description: errorMessage
      });
    }
    finally {
      setEmailSending(false);
    }
  };


  const totalEnrollments = enrollments.length;
  const averageProgressPercent = useMemo(() => {
    const learners = progressPayload.learners ?? [];
    if (learners.length === 0) {
      return 0;
    }
    const total = learners.reduce((acc, learner) => acc + learner.percent, 0);
    return Math.floor(total / learners.length);
  }, [progressPayload.learners]);
  const isStatsFetching = enrollmentsFetching || progressFetching || activityFetching;

  const overviewStats = [
    {
      label: 'Active learners',
      value: totalEnrollments,
      suffix: '',
      helper: `${activitySummary.engaged} currently engaged`,
      color: 'text-[#006BFF]',
      cardClass: 'stat-card-blue',
      icon: Users,
      iconColor: 'text-[#006BFF]'
    },
    {
      label: 'Avg. progress',
      value: averageProgressPercent,
      suffix: '%',
      helper: progressPayload.totalModules ? `${progressPayload.totalModules} modules tracked` : 'Across current cohort',
      color: 'text-[#006BFF]',
      cardClass: 'stat-card-blue', // Standardized to blue
      icon: TrendingUp,
      iconColor: 'text-[#006BFF]'
    },
    {
      label: 'Critical alerts',
      value: activitySummary.content_friction,
      suffix: '',
      helper: 'Content friction signals',
      color: 'text-rose-600',
      cardClass: 'stat-card-red',
      icon: Bell,
      iconColor: 'text-rose-500',
      isPulsing: true
    }
  ];

  if (!session) {
    return (
      <div className="max-w-3xl mx-auto py-10 px-4 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Sign in required</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-muted-foreground text-sm">Use your tutor credentials to access the dashboard.</p>
            <Button onClick={() => setLocation('/become-a-tutor')}>Go to landing page</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (session.role !== 'tutor' && session.role !== 'admin') {
    return (
      <div className="max-w-3xl mx-auto py-10 px-4 space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Access restricted</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-sm">This area is only for tutors or admins.</p>
            <Button className="mt-3" onClick={handleLogout} variant="outline">
              Logout
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // --- View 0: EMPTY STATE (No courses exist) ---
  if (coursesFetched && courses.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl p-10 max-w-lg w-full text-center shadow-xl border border-slate-100"
        >
          <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <BookOpen className="w-10 h-10 text-[#006BFF]" />
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight mb-3 uppercase">Welcome! Let's get started.</h2>
          <p className="text-slate-500 mb-8 leading-relaxed font-medium">
            Before you can manage cohorts, workshops, or on-demand learners, you need to create your first topic.
          </p>
          <Button 
            onClick={() => setLocation('/tutors/submit-course')}
            className="w-full bg-[#006BFF] hover:bg-[#0052CC] text-white rounded-xl h-12 font-black uppercase tracking-widest text-xs shadow-lg shadow-[#006BFF]/20 transition-all"
          >
            <Plus className="w-4 h-4 mr-2" />
            Submit Your First Topic
          </Button>
        </motion.div>
      </div>
    );
  }

  // --- View 1: TOPIC SELECTION HUB ---
  if (!selectedCourseId) {
    return (
      <div className="min-h-screen bg-[#F8FAFF] py-6 px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-center overflow-hidden relative">
          {/* Organic Background Element */}
          <div className="absolute top-0 left-0 w-full h-[400px] bg-[radial-gradient(circle_at_top_right,_#006BFF10_0%,_transparent_70%)] opacity-70 pointer-events-none" />
          <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-[radial-gradient(circle_at_bottom_left,_#006BFF05_0%,_transparent_70%)] opacity-50 pointer-events-none" />
          
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", damping: 20, stiffness: 100 }}
            className="text-center max-w-4xl mb-12 relative z-10"
          >
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#006BFF]/10 border border-[#006BFF]/20 text-[#006BFF] text-[10px] font-black uppercase tracking-[0.2em] mb-6 shadow-sm">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Teaching Command Center</span>
            </div>
            <h1 className="text-4xl sm:text-5xl font-black text-[#1A1A2E] tracking-tighter mb-4 leading-tight">
              Hello, <span className="text-[#006BFF]">{session.fullName?.split(' ')[0] ?? 'Tutor'}</span>.
            </h1>
            <p className="text-lg text-slate-500 font-bold max-w-xl mx-auto leading-relaxed opacity-60">
              Your curriculum is ready. Select a topic to manage your learners.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-7xl w-full relative z-10" style={{ perspective: "1200px" }}>
            {coursesLoading ? (
               Array(3).fill(0).map((_, i) => (
                  <div key={i} className="animate-pulse bg-white border border-slate-100 h-[220px] rounded-[32px] shadow-sm" />
               ))
            ) : courses.map((course, index) => (
              <motion.div 
                key={course.courseId}
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ 
                  type: "spring", 
                  damping: 25, 
                  stiffness: 120, 
                  delay: index * 0.1 
                }}
                whileHover={{ 
                  y: -12, 
                  rotateX: 3,
                  rotateY: -3,
                  boxShadow: "0 40px 80px -15px rgba(36, 72, 85, 0.25), 0 0 30px rgba(36, 72, 85, 0.15)",
                }}
                whileTap={{ scale: 0.92, y: 0, rotateX: 0, rotateY: 0 }}
                onClick={() => handleCourseSelect(course.courseId)}
                className="bg-white/90 backdrop-blur-3xl rounded-[40px] p-8 border border-white/50 shadow-soft group cursor-pointer flex flex-col h-auto min-h-[280px] hover:border-[#006BFF]/30 transition-all duration-700 relative overflow-hidden"
              >
                {/* Advanced Background Aurora */}
                <motion.div 
                  animate={{ 
                    scale: [1, 1.2, 1],
                    rotate: [0, 90, 0],
                    x: [0, 20, 0],
                    y: [0, -20, 0]
                  }}
                  transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                  className="absolute -top-20 -right-20 w-64 h-64 bg-[#006BFF]/10 rounded-full blur-[80px] pointer-events-none group-hover:bg-[#006BFF]/20 transition-colors"
                />
                <motion.div 
                  animate={{ 
                    scale: [1.2, 1, 1.2],
                    rotate: [0, -90, 0],
                    x: [0, -20, 0],
                    y: [0, 20, 0]
                  }}
                  transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                  className="absolute -bottom-20 -left-20 w-64 h-64 bg-[#006BFF]/5 rounded-full blur-[80px] pointer-events-none group-hover:bg-[#006BFF]/10 transition-colors"
                />

                {/* Glass Shimmer */}
                <motion.div 
                  initial={{ x: "-150%", opacity: 0 }}
                  whileHover={{ x: "250%", opacity: 1 }}
                  transition={{ duration: 1.2, ease: "circOut" }}
                  className="absolute inset-0 z-0 pointer-events-none bg-gradient-to-r from-transparent via-white/60 to-transparent skew-x-[-35deg]"
                />

                <div className="flex items-center justify-between mb-8 relative z-10">
                  <motion.div 
                    whileHover={{ scale: 1.15, rotate: 12 }}
                    className="w-16 h-16 bg-[#006BFF]/5 rounded-2xl flex items-center justify-center text-[#006BFF] shadow-inner group-hover:bg-[#006BFF] group-hover:text-white group-hover:shadow-[0_10px_30px_rgba(0,107,255,0.4)] transition-all duration-700"
                  >
                    <Library className="w-8 h-8" />
                  </motion.div>
                  <div className="opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-500">
                    <div className="bg-[#1A1A2E] text-white text-[9px] font-black py-1.5 px-4 rounded-full uppercase tracking-widest shadow-xl">
                      Manage Topic
                    </div>
                  </div>
                </div>
                
                <h3 className="text-3xl font-black text-[#1A1A2E] mb-4 group-hover:text-[#006BFF] transition-colors leading-[1.1] tracking-tighter relative z-10">
                  {course.title}
                </h3>
                <p className="text-slate-500 text-sm leading-snug font-bold flex-1 mb-8 relative z-10 opacity-60 group-hover:opacity-100 transition-opacity">
                  {course.description || "Master the digital classroom. Orchestrate your curriculum, drive engagement, and track learning deep-signals for this topic."}
                </p>
                
                <div className="flex items-center gap-2 text-[#006BFF] font-black text-[10px] uppercase tracking-[2px] pt-6 border-t border-[#006BFF]/10 group-hover:border-[#006BFF]/30 transition-all relative z-10">
                  <span>Enter Command Center</span>
                  <motion.div 
                    animate={{ x: [0, 4, 0] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                    className="flex"
                  >
                    &rarr;
                  </motion.div>
                </div>
              </motion.div>
            ))}

            {/* My Proposals & New Course Section */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: courses.length * 0.1 }}
              className="bg-white border border-slate-200 rounded-[32px] p-8 flex flex-col relative overflow-hidden group shadow-sm"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shadow-inner">
                    <ClipboardList className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-[#1A1A2E] leading-none mb-1">My Proposals</h3>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Architect your curriculum</p>
                  </div>
                </div>
                <Button 
                  onClick={() => setLocation('/tutors/submit-course')}
                  className="bg-slate-900 border-none text-white text-[10px] font-black py-1.5 px-4 rounded-xl uppercase tracking-widest hover:bg-black transition-all shadow-lg shadow-slate-200"
                >
                  <Plus className="w-3 h-3 mr-2" /> New Course
                </Button>
              </div>

              {/* Proposals List */}
              <div className="flex-1 space-y-3 max-h-[320px] overflow-y-auto custom-scrollbar pr-2">
                {submissionsLoading ? (
                  <div className="py-12 flex flex-col items-center justify-center gap-3 opacity-20">
                    <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                    <p className="text-[10px] font-black uppercase tracking-widest text-[#006BFF]">Syncing Proposals...</p>
                  </div>
                ) : submissions.length === 0 ? (
                  <div className="py-12 border-2 border-dashed border-slate-100 rounded-[24px] flex flex-col items-center justify-center text-center px-6">
                    <p className="text-slate-400 text-xs font-bold leading-relaxed">No proposals yet. Start architecting your first blueprint!</p>
                  </div>
                ) : (
                  submissions.map((sub: any) => (
                    <div 
                      key={sub.submissionId}
                      className="group/item flex items-center justify-between p-4 bg-slate-50/50 hover:bg-white border border-slate-100 hover:border-blue-200 rounded-2xl transition-all cursor-pointer shadow-sm hover:shadow-md"
                      onClick={() => setLocation('/tutors/submit-course')}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-2 h-2 rounded-full shrink-0 ${
                          sub.status === 'accepted' ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]' : 
                          sub.status === 'pending_review' ? 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.4)]' : 
                          'bg-[#006BFF] animate-pulse shadow-[0_0_8px_rgba(0,107,255,0.4)]'
                        }`} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                             <p className="text-xs font-black text-[#1A1A2E] truncate">{sub.courseName}</p>
                             <Badge variant="outline" className={cn(
                               "text-[8px] px-1.5 py-0 border-none uppercase font-black tracking-widest",
                               sub.status === 'accepted' ? 'bg-green-50 text-green-600' : 
                               sub.status === 'pending_review' ? 'bg-amber-50 text-amber-600' : 
                               'bg-blue-50 text-[#006BFF]'
                             )}>
                               {sub.status.replace('_', ' ')}
                             </Badge>
                          </div>
                          <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                            Created on {new Date(sub.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-300 group-hover/item:text-blue-600 group-hover/item:translate-x-1 transition-all shrink-0" />
                    </div>
                  ))
                )}
              </div>

              {/* Footer Gradient Hook */}
              <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white to-transparent pointer-events-none" />
            </motion.div>
          </div>
        </div>
    );
  }

  // --- View 2: FORMAT SELECTION HUB ---
  const selectedCourseTitle = courses.find((c) => c.courseId === selectedCourseId)?.title ?? 'your course';

  if (!selectedFormat) {
    return (
        <div className="min-h-screen bg-[#FCFCFD] flex flex-col items-center">
          {/* Top Breadcrumb Hook - Glassmorphism floating pill */}
          <div className="w-full max-w-7xl px-6 pt-4 relative z-50">
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/60 backdrop-blur-2xl border border-white/40 shadow-sm text-xs font-bold"
            >
              <button onClick={() => handleCourseSelect(null)} className="flex items-center gap-1.5 text-slate-400 hover:text-slate-900 transition-colors">
                <Home className="w-3.5 h-3.5" /> Hub
              </button>
              <span className="text-slate-200">/</span>
              <span className="text-[#1A1A2E] truncate max-w-[200px] tracking-tight">{selectedCourseTitle}</span>
            </motion.div>
          </div>

          <div className="flex-1 w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-4 flex flex-col items-center justify-center relative">
            {/* Background Accent */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#006BFF]/5 rounded-full blur-[100px] -z-10" />
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: "spring", damping: 25, stiffness: 120 }}
              className="text-center max-w-4xl mb-10"
            >
              <h2 className="text-[10px] font-black uppercase tracking-[2px] text-[#006BFF] mb-3">Delivery Format</h2>
              <h1 className="text-4xl sm:text-5xl font-black text-[#1A1A2E] tracking-tighter mb-4 leading-tight">
                How will you teach <span className="text-[#006BFF]">today?</span>
              </h1>
              <p className="text-lg text-slate-400 font-bold max-w-lg mx-auto leading-relaxed opacity-60">
                Choose your delivery engine. Optimized for your teaching style.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 w-full max-w-6xl pb-20" style={{ perspective: "1500px" }}>
              
              {/* Cohorts - "The Digital Classroom" */}
              <motion.div 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1, type: "spring" }}
                whileHover={{ 
                  y: -15, 
                  rotateY: -6,
                  rotateX: 3,
                  boxShadow: "0 50px 100px -20px rgba(36, 72, 85, 0.3), 0 0 40px rgba(36, 72, 85, 0.15)" 
                }}
                whileTap={{ scale: 0.92, rotateY: 0, rotateX: 0 }}
                onClick={() => handleFormatSelect('cohort')}
                className="bg-white/95 backdrop-blur-3xl rounded-[40px] p-8 border border-white/60 shadow-soft cursor-pointer flex flex-col group relative overflow-hidden transition-all duration-700 hover:border-[#006BFF]/30"
              >
                {/* Advanced Background Aurora */}
                <motion.div 
                  animate={{ 
                    scale: [1, 1.3, 1],
                    x: [0, 30, 0],
                    y: [0, -30, 0]
                  }}
                  transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                  className="absolute -top-16 -right-16 w-48 h-48 bg-[#006BFF]/10 rounded-full blur-[60px] pointer-events-none group-hover:bg-[#006BFF]/30 transition-colors"
                />

                {/* Glass Shine */}
                <motion.div 
                  initial={{ x: "-150%", opacity: 0 }}
                  whileHover={{ x: "250%", opacity: 1 }}
                  transition={{ duration: 1.4, ease: "circOut" }}
                  className="absolute inset-0 z-0 pointer-events-none bg-gradient-to-r from-transparent via-white/50 to-transparent skew-x-[-30deg]"
                />
                
                <div className="w-16 h-16 rounded-2xl bg-[#006BFF]/5 text-[#006BFF] flex items-center justify-center mb-10 group-hover:scale-110 group-hover:rotate-6 group-hover:bg-[#006BFF] group-hover:text-white group-hover:shadow-[0_15px_35px_rgba(0,107,255,0.4)] transition-all duration-700 relative z-10">
                  <Users className="w-8 h-8" />
                </div>
                
                <div className="space-y-3 flex-1 relative z-10">
                  <div className="flex items-center gap-2">
                    <h3 className="text-2xl font-black text-[#1A1A2E]">Cohorts</h3>
                    <Badge className="bg-[#006BFF]/10 text-[#006BFF] border-none px-2 py-0.5 text-[8px] uppercase font-black tracking-widest">Interactive</Badge>
                  </div>
                  <p className="text-slate-500 text-sm leading-relaxed font-medium">
                    Steer your batch. Monitor progress and handle friction alerts.
                  </p>
                </div>

                <div className="mt-8 flex items-center justify-between relative z-10">
                  <div className="text-[#006BFF] font-black text-[10px] uppercase tracking-widest flex items-center gap-1 group-hover:gap-2 transition-all">
                    Enter Classroom <span>&rarr;</span>
                  </div>
                  <div className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Real-time</div>
                </div>
              </motion.div>

              {/* Workshops - "The Live Stage" */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, type: "spring" }}
                whileHover={{ 
                  y: -15, 
                  rotateY: 0,
                  rotateX: 6,
                  boxShadow: "0 50px 100px -20px rgba(0, 107, 255, 0.25), 0 0 40px rgba(0, 107, 255, 0.1)" 
                }}
                whileTap={{ scale: 0.92, rotateY: 0, rotateX: 0 }}
                onClick={() => handleFormatSelect('workshop')}
                className="bg-white/95 backdrop-blur-3xl rounded-[40px] p-8 border border-white/60 shadow-soft cursor-pointer flex flex-col group relative overflow-hidden transition-all duration-700 hover:border-[#006BFF]"
              >
                {/* Advanced Background Aurora */}
                <motion.div 
                  animate={{ 
                    scale: [1, 1.3, 1],
                    x: [0, 30, 0],
                    y: [0, -30, 0]
                  }}
                  transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
                  className="absolute -top-16 -right-16 w-48 h-48 bg-[#006BFF]/10 rounded-full blur-[60px] pointer-events-none group-hover:bg-[#006BFF]/20 transition-colors"
                />

                {/* Glass Shine */}
                <motion.div 
                  initial={{ x: "-150%", opacity: 0 }}
                  whileHover={{ x: "250%", opacity: 1 }}
                  transition={{ duration: 1.4, ease: "circOut" }}
                  className="absolute inset-0 z-0 pointer-events-none bg-gradient-to-r from-transparent via-white/50 to-transparent skew-x-[-30deg]"
                />
                
                <div className="w-16 h-16 rounded-2xl bg-[#006BFF]/5 text-[#006BFF] flex items-center justify-center mb-10 group-hover:scale-110 group-hover:-rotate-6 group-hover:bg-[#006BFF] group-hover:text-white group-hover:shadow-[0_15px_35px_rgba(0,107,255,0.4)] transition-all duration-700 relative z-10">
                  <Presentation className="w-8 h-8" />
                </div>
                
                <div className="space-y-3 flex-1 relative z-10">
                  <div className="flex items-center gap-2">
                    <h3 className="text-2xl font-black text-[#1A1A2E]">Workshops</h3>
                    <div className="flex items-center gap-1 bg-[#006BFF]/10 text-[#006BFF] border border-[#006BFF]/20 px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest animate-pulse">
                      <span className="w-1 h-1 rounded-full bg-[#006BFF]" /> Live
                    </div>
                  </div>
                  <p className="text-slate-500 text-sm leading-relaxed font-medium">
                    Host impact-driven live sessions and capture high-intent leads.
                  </p>
                </div>

                <div className="mt-8 flex items-center justify-between relative z-10">
                  <div className="text-[#006BFF] font-black text-[10px] uppercase tracking-widest flex items-center gap-1 group-hover:gap-2 transition-all">
                    Host Session <span>&rarr;</span>
                  </div>
                  <div className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Spotlight</div>
                </div>
              </motion.div>

              {/* On-Demand - "The 24/7 Library" */}
              <motion.div 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3, type: "spring" }}
                whileHover={{ 
                  y: -15, 
                  rotateY: 6,
                  rotateX: 3,
                  boxShadow: "0 50px 100px -20px rgba(0, 107, 255, 0.25), 0 0 40px rgba(0, 107, 255, 0.1)" 
                }}
                whileTap={{ scale: 0.92, rotateY: 0, rotateX: 0 }}
                onClick={() => handleFormatSelect('ondemand')}
                className="bg-white/95 backdrop-blur-3xl rounded-[40px] p-8 border border-white/60 shadow-soft cursor-pointer flex flex-col group relative overflow-hidden transition-all duration-700 hover:border-[#006BFF]"
              >
                {/* Advanced Background Aurora */}
                <motion.div 
                  animate={{ 
                    scale: [1, 1.3, 1],
                    x: [0, 30, 0],
                    y: [0, -30, 0]
                  }}
                  transition={{ duration: 14, repeat: Infinity, ease: "linear" }}
                  className="absolute -top-16 -right-16 w-48 h-48 bg-[#006BFF]/5 rounded-full blur-[60px] pointer-events-none group-hover:bg-[#006BFF]/10 transition-colors"
                />

                {/* Glass Shine */}
                <motion.div 
                  initial={{ x: "-150%", opacity: 0 }}
                  whileHover={{ x: "250%", opacity: 1 }}
                  transition={{ duration: 1.4, ease: "circOut" }}
                  className="absolute inset-0 z-0 pointer-events-none bg-gradient-to-r from-transparent via-white/50 to-transparent skew-x-[-30deg]"
                />
                
                <div className="w-16 h-16 rounded-2xl bg-[#006BFF]/5 text-[#006BFF] flex items-center justify-center mb-10 group-hover:scale-110 group-hover:rotate-6 group-hover:bg-[#006BFF] group-hover:text-white group-hover:shadow-[0_15px_35px_rgba(0,107,255,0.4)] transition-all duration-700 relative z-10">
                  <MonitorPlay className="w-8 h-8" />
                </div>
                
                <div className="space-y-4 flex-1 relative z-10">
                  <div className="flex items-center gap-3">
                    <h3 className="text-2xl font-black text-[#1A1A2E] tracking-tighter">On-Demand</h3>
                    <Badge className="bg-blue-100/50 text-[#006BFF] border-none px-2.5 py-1 text-[9px] uppercase font-black tracking-widest rounded-lg">Self-Paced</Badge>
                  </div>
                  <p className="text-slate-500 text-sm leading-snug font-bold opacity-60 group-hover:opacity-100 transition-opacity">
                    Analyze your asynchronous library and track self-guided engagement.
                  </p>
                </div>

                <div className="mt-10 flex items-center justify-between relative z-10">
                  <div className="text-[#006BFF] font-black text-[10px] uppercase tracking-widest flex items-center gap-1 group-hover:gap-2 transition-all">
                    View Library <motion.span animate={{ x: [0, 4, 0] }} transition={{ repeat: Infinity, duration: 2 }}>&rarr;</motion.span>
                  </div>
                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2 py-1 bg-slate-50 rounded-md">Growth Layer</div>
                </div>
              </motion.div>

            </div>
          </div>
        </div>
    );
  }


  const renderBreadcrumbHeader = () => {
    const formatLabel =
      selectedFormat === "cohort"
        ? "Cohorts"
        : selectedFormat === "workshop"
        ? "Workshops"
        : selectedFormat === "ondemand"
        ? "On-Demand"
        : "Program";
    const selectedCohortName = cohorts.find((cohort) => cohort.cohortId === selectedCohortId)?.name ?? "No cohort";

    return (
      <div className="sticky top-4 z-40 px-6 pointer-events-none">
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="max-w-7xl mx-auto flex items-center gap-3 p-2 pl-6 bg-white/60 backdrop-blur-3xl border border-white/40 shadow-[0_8px_32px_rgba(0,107,255,0.08)] rounded-[20px] pointer-events-auto"
        >
          <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 overflow-x-auto no-scrollbar py-1 shrink-0 uppercase tracking-widest">
            <button
              onClick={() => handleCourseSelect(null)}
              className="hover:bg-blue-50 hover:text-[#006BFF] px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 shrink-0"
            >
              <Home className="w-3.5 h-3.5" /> Hub
            </button>
            <Select value={selectedCourseId || ''} onValueChange={handleCourseSelect}>
              <SelectTrigger className="bg-transparent border-none p-0 h-auto font-black text-[#1A1A2E] uppercase tracking-widest text-[10px] focus:ring-0 w-auto">
                <SelectValue placeholder="Select Course" />
              </SelectTrigger>
              <SelectContent>
                {courses.map(c => (
                  <SelectItem key={c.courseId} value={c.courseId}>{c.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <span className="text-slate-200 shrink-0 mx-1">/</span>
            <Select value={selectedFormat} onValueChange={(v) => handleFormatSelect(v as DeliveryFormat)}>
              <SelectTrigger className="bg-transparent border-none p-0 h-auto font-black text-slate-500 uppercase tracking-widest text-[10px] focus:ring-0 w-auto">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cohort">Cohorts</SelectItem>
                <SelectItem value="ondemand">On-Demand</SelectItem>
                <SelectItem value="workshop">Workshops</SelectItem>
              </SelectContent>
            </Select>

            {selectedFormat === "cohort" && (
              <>
                <span className="text-slate-200 shrink-0 mx-1">/</span>
                <Select value={selectedCohortId || ''} onValueChange={handleCohortSelect}>
                  <SelectTrigger className="bg-transparent border-none p-0 h-auto font-black text-[#006BFF] uppercase tracking-widest text-[10px] focus:ring-0 w-auto min-w-[120px]">
                    <SelectValue placeholder="Select Cohort" />
                  </SelectTrigger>
                  <SelectContent>
                    {cohorts.map(c => (
                      <SelectItem key={c.cohortId} value={c.cohortId}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </>
            )}
          </div>
        </motion.div>
      </div>
    );
  };

  const showCommandCenter = view === 'command-center';
  const showClassroom = view === 'classroom';
  const showMonitoring = view === 'live-monitor';

  return (
    <>
      {renderBreadcrumbHeader()}
      <div className="min-h-screen">
        <div className="w-full pb-16 pt-6 text-[#1A202C]">
          {selectedFormat !== 'workshop' && (
            <div className="animate-in fade-in duration-500 flex flex-col gap-8 text-[#1A202C]">
              {showCommandCenter && (
          <section id="overview" className="mb-0">
            {/* Two-Column Hero Section */}
            <div className="bg-white rounded-[32px] p-10 shadow-xl shadow-blue-500/5 mb-8 border border-slate-100/50">
              <div className="flex flex-col lg:flex-row gap-16 items-center lg:items-start">
                {/* LEFT COLUMN - Welcome Content (40%) */}
                <div className="flex-none lg:w-[500px] space-y-6">
                  {/* Label */}
                  <p className="text-[10px] font-black uppercase tracking-[2px] text-[#006BFF]">
                    TUTOR COMMAND CENTER
                  </p>

                  {/* Heading */}
                  <div>
                    <h1 className="text-4xl font-black text-[#1A1A2E] leading-tight mb-4 tracking-tighter">
                      Welcome back, <br/>
                      <span className="text-[#006BFF]">{session.fullName ?? 'Tutor'}</span>
                    </h1>
                    <p className="text-base text-slate-500 font-bold leading-relaxed max-w-[450px] opacity-70">
                      Monitor every learner signal, respond to alerts, and guide your class from a single surface.
                    </p>
                  </div>

                  {/* Controls Row */}
                  <div className="flex flex-wrap items-center gap-4">
                    {/* Course Selection + Submit Hub */}
                    <div className="flex items-center gap-2 p-1.5 bg-slate-100/50 rounded-2xl border border-slate-200/40 backdrop-blur-sm shadow-inner group">
                      <div className="min-w-[200px] bg-white rounded-xl px-4 py-2 text-sm font-semibold shadow-sm border border-slate-200/20">
                        <Select value={selectedCourseId || ''} onValueChange={handleCourseSelect}>
                          <SelectTrigger className="bg-transparent border-none p-0 h-auto font-black text-[#1A1A2E] focus:ring-0 text-[13px]">
                            <SelectValue placeholder="Select Course" />
                          </SelectTrigger>
                          <SelectContent className="rounded-2xl border-slate-100 shadow-2xl">
                            {courses.map(c => (
                              <SelectItem key={c.courseId} value={c.courseId} className="font-bold">{c.title}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <Button
                        onClick={() => setLocation('/tutors/submit-course')}
                        className="bg-[#006BFF] hover:bg-[#0052CC] text-white font-black uppercase tracking-widest text-[9px] rounded-xl px-4 h-10 flex items-center gap-2 shadow-lg shadow-[#006BFF]/20 transition-all active:scale-95"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        New Course
                      </Button>
                    </div>

                    {/* Navigation Hub - Separate Buttons */}
                    <div className="flex items-center gap-2">
                      {[
                        { id: 'overview', label: 'Overview', icon: Home, path: '/tutors/command-center' },
                        { id: 'onboarding', label: 'Onboarding', icon: Activity, path: '/tutors/command-center/onboarding' },
                        ...(selectedFormat === 'cohort' ? [{ id: 'members', label: 'Members', icon: Users, path: '/tutors/command-center/members' }] : []),
                        { id: 'leaderboard', label: 'Leaderboard', icon: TrendingUp, path: '#leaderboard' },
                      ].map((item) => {
                        const isActive = item.path.startsWith('#') 
                          ? false // Section jump
                          : location === item.path;
                        
                        return (
                          <button
                            key={item.id}
                            onClick={() => {
                              if (item.path.startsWith('#')) {
                                document.getElementById('leaderboard')?.scrollIntoView({ behavior: 'smooth' });
                              } else {
                                setLocation(item.path);
                              }
                            }}
                            className={`relative group flex items-center gap-2.5 px-6 h-12 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all duration-300 ${
                              isActive ? 'text-[#006BFF]' : 'text-slate-400 hover:text-slate-600'
                            }`}
                          >
                            <item.icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#006BFF]' : 'text-slate-400 group-hover:text-slate-600'}`} />
                            {item.label}
                            {isActive && (
                              <motion.div
                                layoutId="navIndicatorPill"
                                className="absolute inset-0 bg-white shadow-[0_8px_20px_-6px_rgba(0,107,255,0.15)] border border-slate-200/60 rounded-2xl -z-10"
                                transition={{ type: 'spring', bounce: 0.15, duration: 0.6 }}
                              />
                            )}
                          </button>
                        );
                      })}
                      
                      {/* Logout - Distinct Button */}
                      <button
                        onClick={handleLogout}
                        className="ml-4 px-6 h-12 rounded-2xl text-rose-600 text-[10px] font-black uppercase tracking-widest hover:bg-rose-50 transition-all active:scale-95"
                      >
                        Logout
                      </button>
                    </div>
                  </div>
                    
                    {/* Info Text moved inside column to free up flex space */}
                    {courses.length > 0 && selectedCourseId && (
                      <p className="text-[11px] text-[#9CA3AF] mt-8 pt-6 border-t border-slate-100/50">
                        Showing data for{' '}
                        <span className="font-bold text-[#4B5563]">
                          {courses.find((c) => c.courseId === selectedCourseId)?.title ?? 'your course'}
                        </span>
                      </p>
                    )}
                  </div>

                {/* RIGHT COLUMN - Stats Cards (60%) */}
                <div className="flex-1 w-full">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
                    {overviewStats.map((stat) => {
                      const IconComponent = stat.icon;
                      const isLoading = cohortsLoading || enrollmentsLoading || progressLoading || activityLoading;
                      
                      return (
                        <motion.div
                          key={stat.label}
                          whileHover={{
                            y: -2,
                            boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.04)"
                          }}
                          transition={{ type: "spring", stiffness: 400, damping: 17 }}
                          className={`${stat.cardClass} rounded-xl p-5 shadow-sm cursor-default relative overflow-hidden min-h-[140px] flex flex-col`}
                        >
                          {/* Icon in top-right */}
                          <div className="absolute top-5 right-5">
                            <IconComponent
                              className={`w-6 h-6 ${stat.iconColor} ${stat.isPulsing ? 'pulse-alert' : 'icon-bounce'}`}
                            />
                          </div>

                          {/* Label */}
                          <p className="text-[10px] font-black uppercase tracking-[2px] text-slate-400 mb-2">
                            {stat.label}
                          </p>

                          {/* Number */}
                          <div className={`text-[48px] font-black leading-none tracking-tighter ${stat.color} stat-number mb-2 flex-1 flex items-center`}>
                            {isLoading ? (
                                <Skeleton className="h-10 w-20 bg-slate-200/50" />
                            ) : (
                                <NumberTicker value={stat.value} suffix={stat.suffix} />
                            )}
                          </div>

                          {/* Helper text */}
                          <p className="text-xs text-slate-400 font-bold opacity-70">
                            {isLoading ? (
                              <Skeleton className="h-4 w-32 bg-slate-100/50" />
                            ) : (
                              <span>
                                {stat.helper}
                                {isStatsFetching && (
                                  <span className="ml-2 text-[10px] text-slate-400">Updating...</span>
                                )}
                              </span>
                            )}
                          </p>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* New Leaderboard Section */}
              <div id="leaderboard" className="mt-8 scroll-mt-10">
                <Card className="border border-slate-100 bg-white shadow-xl shadow-blue-500/5 rounded-[24px] overflow-hidden">
                  <CardHeader className="p-6 pb-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-[#006BFF]/5 flex items-center justify-center text-[#006BFF] shadow-inner">
                          <TrendingUp className="w-6 h-6" />
                        </div>
                        <div>
                          <CardTitle className="text-xl font-black text-[#1A1A2E] tracking-tight">Leaderboard</CardTitle>
                          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-1">
                            {leaderboardMode === 'individual' ? 'Global performance rankings' : 'Batch-wise competition'}
                          </p>
                        </div>
                      </div>

                      {/* Rank Toggle - Premium Segmented Control */}
                      <div className="relative flex bg-slate-100/50 p-1 rounded-2xl border border-slate-200/50 backdrop-blur-sm shadow-inner overflow-hidden">
                        {['individual', 'batch'].map((mode) => (
                          <button
                            key={mode}
                            onClick={() => setLeaderboardMode(mode as 'individual' | 'batch')}
                            className={`relative z-10 px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all duration-300 ${
                              leaderboardMode === mode ? 'text-[#006BFF]' : 'text-slate-400 hover:text-slate-600'
                            }`}
                          >
                            {mode}
                            {leaderboardMode === mode && (
                              <motion.div
                                layoutId="leaderboardModeIndicator"
                                className="absolute inset-0 bg-white shadow-sm border border-slate-200/50 rounded-xl -z-10"
                                transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
                              />
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  </CardHeader>
                  
                  <CardContent className="p-0">
                    <div className="h-[400px] overflow-y-auto custom-scrollbar">
                      {(progressFetching || selectedBatch === 'loading') ? (
                        <div className="h-full flex flex-col items-center justify-center p-10 text-center space-y-4">
                          <Loader2 className="w-8 h-8 text-[#006BFF] animate-spin opacity-20" />
                          <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px] animate-pulse">Syncing leaderboard data...</p>
                        </div>
                      ) : leaderboardData.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center p-10 text-center">
                          <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4 text-slate-300">
                             <Filter className="w-8 h-8" />
                          </div>
                          <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">No leaderboard data available for selected cohort/batch</p>
                        </div>
                      ) : (
                        <Table>
                          <TableHeader className="sticky top-0 bg-white z-10">
                            <TableRow className="bg-slate-50 border-b border-slate-100 h-10">
                              <TableHead className="w-16 text-center text-[9px] font-black uppercase tracking-widest">Rank</TableHead>
                              <TableHead className="text-[9px] font-black uppercase tracking-widest">
                                {leaderboardMode === 'individual' ? 'Student Name' : 'Batch Name'}
                              </TableHead>
                              <TableHead className="text-[9px] font-black uppercase tracking-widest">
                                {leaderboardMode === 'individual' ? 'Batch' : 'Total Students'}
                              </TableHead>
                              <TableHead className="text-center text-[9px] font-black uppercase tracking-widest">
                                {leaderboardMode === 'individual' ? 'Progress %' : 'Avg Progress %'}
                              </TableHead>
                              <TableHead className="text-right pr-6 text-[9px] font-black uppercase tracking-widest">
                                {leaderboardMode === 'individual' ? 'Points' : 'Engagement Score'}
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {leaderboardData.map((item: any, idx: number) => {
                              const rank = idx + 1;
                              const isTop3 = rank <= 3;
                              const rankColors = {
                                 1: 'bg-amber-100 text-amber-700 ring-amber-200',
                                 2: 'bg-slate-100 text-slate-700 ring-slate-200',
                                 3: 'bg-orange-100 text-orange-700 ring-orange-200',
                              };
                              
                              return (
                                <TableRow key={idx} className="group hover:bg-blue-50/30 border-b border-slate-50 h-14 transition-colors">
                                  <TableCell className="text-center">
                                    <div className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-[11px] font-black ${isTop3 ? rankColors[rank as keyof typeof rankColors] : 'text-slate-400'}`}>
                                      {rank}
                                    </div>
                                  </TableCell>
                                  <TableCell>
                                    <div className="font-bold text-[#1A1A2E] text-[13px]">
                                       {leaderboardMode === 'individual' ? item.fullName : `Batch ${item.batchNo}`}
                                    </div>
                                    {leaderboardMode === 'individual' && (
                                       <div className="text-[10px] text-slate-400 font-medium truncate max-w-[150px]">{item.email}</div>
                                    )}
                                  </TableCell>
                                  <TableCell className="text-[11px] font-bold text-slate-500 uppercase tracking-tight">
                                    {leaderboardMode === 'individual' ? `Batch ${item.batchNo || '-'}` : `${item.count} Learners`}
                                  </TableCell>
                                  <TableCell className="text-center">
                                    <div className="flex flex-col items-center gap-1">
                                       <span className="text-[13px] font-black text-[#006BFF]">
                                          {leaderboardMode === 'individual' ? item.percent : item.avgProgress}%
                                       </span>
                                       <div className="w-16 h-1 rounded-full bg-slate-100 overflow-hidden">
                                          <div 
                                            className="h-full bg-[#006BFF] rounded-full" 
                                            style={{ width: `${leaderboardMode === 'individual' ? item.percent : item.avgProgress}%` }}
                                          />
                                       </div>
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-right pr-6">
                                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-50 group-hover:bg-white border border-slate-100 transition-colors shadow-sm">
                                      <span className="text-[12px] font-black text-[#1A1A2E]">
                                        {leaderboardMode === 'individual' ? item.points : item.engagementScore}
                                      </span>
                                      <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest opacity-60">
                                        {leaderboardMode === 'individual' ? 'Pts' : 'Score'}
                                      </span>
                                    </div>
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </section>
          )}

          {showClassroom && (
          <section id="classroom" className="mt-20 space-y-6">
            {/* Clean Section Header */}
            <div className="mb-10">
              <p className="text-[10px] font-black uppercase tracking-[2px] text-[#006BFF] mb-3">CLASSROOM</p>
              <h2 className="text-4xl font-black text-[#1A1A2E] tracking-tighter mb-4">Roster & Throughput</h2>
              <div className="h-[4px] w-12 bg-[#006BFF] rounded-full mb-4"></div>
              <p className="text-lg text-slate-500 font-bold opacity-60">Stay on top of enrollments and module completion at a glance.</p>
            </div>

            {/* Two-Column Grid Layout */}
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="border border-slate-100 bg-white text-[#1A1A2E] shadow-xl shadow-blue-500/5 rounded-[24px] overflow-hidden h-[600px] flex flex-col transition-all">
                <CardHeader className="pb-4">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <CardTitle className="text-xl font-black text-[#1A1A2E] tracking-tighter">Enrollments</CardTitle>
                      <p className="text-xs text-slate-400 font-bold opacity-60 mt-1">
                        {totalEnrollments} {selectedFormat === 'ondemand' ? 'on-demand learners' : 'learners in the cohort'}
                        {enrollmentsFetching && <span className="ml-2 text-[10px] text-slate-400">Updating...</span>}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {enrollmentSelection.selectedEmails.size > 0 && (
                        <Button
                          onClick={() => handleBulkEmail('enrollment')}
                          size="sm"
                          className="bg-[#1A1A2E] text-white hover:bg-black font-black uppercase tracking-widest text-[9px] px-4 py-2 h-9 rounded-lg animate-in fade-in zoom-in duration-200 shrink-0 shadow-lg"
                        >
                          <Mail className="mr-2 h-3.5 w-3.5" />
                          Email Group ({enrollmentSelection.selectedEmails.size})
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 overflow-hidden p-0">
                  {enrollmentsLoading ? (
                    <p className="text-sm text-[#718096] p-6">Loading enrollments...</p>
                  ) : enrollments.length === 0 ? (
                    <p className="text-sm text-[#718096] p-6">{enrollmentsFetching ? 'Updating...' : 'No enrollments yet.'}</p>
                  ) : (
                    <div className="h-full overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent hover:scrollbar-thumb-slate-300 scroll-smooth">
                      <Table>
                        <TableHeader className="sticky top-0 z-10 bg-white">
                          <TableRow className="bg-slate-50/50 hover:bg-slate-50/50 border-b border-slate-100 h-12 shadow-sm">
                            <TableHead className="w-12 py-0 align-middle text-center">
                              <Checkbox
                                checked={enrollmentSelection.isAllSelected(enrollments.map(e => e.email))}
                                onCheckedChange={() => enrollmentSelection.toggleSelectAll(enrollments.map(e => e.email))}
                                className="border-slate-200 data-[state=checked]:bg-[#006BFF] data-[state=checked]:border-[#006BFF]"
                              />
                            </TableHead>
                            <TableHead className="text-slate-400 text-[9px] font-black uppercase tracking-[2px] px-6 align-middle">Learner</TableHead>
                            <TableHead className="text-slate-400 text-[9px] font-black uppercase tracking-[2px] px-6 align-middle text-center">Status</TableHead>
                            <TableHead className="text-slate-400 text-[9px] font-black uppercase tracking-[2px] px-6 align-middle text-center">Enrolled</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {enrollments.map((enrollment) => {
                            const progressInfo = allLearners.find(l => l.userId === enrollment.userId);
                            const status = progressInfo?.status || LearnerStatus.NEEDS_SUPPORT;
                            const percent = progressInfo?.percent || 0;
                            const completed = progressInfo?.completedModules ?? 0;
                            const total = progressInfo?.totalModules ?? 0;

                            const statusStyles: Record<LearnerStatus, { border: string, bg: string, text: string, label: string }> = {
                              [LearnerStatus.NEEDS_SUPPORT]: { border: '#EF4444', bg: '#FEF2F2', text: '#DC2626', label: 'Needs Support' },
                              [LearnerStatus.MAKING_PROGRESS]: { border: '#F59E0B', bg: '#FFFBEB', text: '#D97706', label: 'Making Progress' },
                              [LearnerStatus.ON_TRACK]: { border: '#10B981', bg: '#F0FDF4', text: '#059669', label: 'On Track' },
                              [LearnerStatus.COMPLETED]: { border: '#3B82F6', bg: '#EFF6FF', text: '#2563EB', label: 'Completed' },
                            };

                            const style = statusStyles[status];

                            return (
                              <TableRow
                                key={enrollment.enrollmentId}
                                className="border-b border-slate-50 cursor-pointer group/row transition-all duration-200 h-16 hover:bg-slate-50/50"
                                style={{ borderLeft: `3px solid ${style.border}` }}
                              >
                                <TableCell className="w-12 py-0 align-middle text-center">
                                  <Checkbox
                                    checked={enrollmentSelection.selectedEmails.has(enrollment.email)}
                                    onCheckedChange={() => enrollmentSelection.toggleEmailSelection(enrollment.email)}
                                    className="border-slate-200 data-[state=checked]:bg-[#1A1A2E] data-[state=checked]:border-[#1A1A2E]"
                                  />
                                </TableCell>
                                <TableCell className="px-6 py-0 align-middle">
                                  <div className="flex flex-col justify-center">
                                    <div className="flex items-center gap-2">
                                      <span className="text-[13px] font-black text-slate-800 tracking-tight flex items-center gap-1.5">
                                        {enrollment.fullName || enrollment.email.split('@')[0]}
                                        {enrollment.userId === null && (
                                          <Badge className="bg-rose-50 text-rose-500 border-none text-[8px] px-1 h-3.5 uppercase font-black">Unregistered</Badge>
                                        )}
                                      </span>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        className="h-6 w-6 p-0 rounded-full text-slate-300 hover:text-blue-600 hover:bg-blue-50 transition-all"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleOpenEmailModal({ email: enrollment.email, fullName: enrollment.fullName });
                                        }}
                                      >
                                        <Mail className="w-3.5 h-3.5" />
                                      </Button>
                                    </div>
                                    <span className="text-[11px] text-[#9CA3AF] mt-0.5 font-medium whitespace-nowrap">
                                      {enrollment.email}
                                    </span>
                                  </div>
                                </TableCell>
                                <TableCell className="px-6 py-0 align-middle text-center">
                                  <div className="flex justify-center">
                                    <Badge
                                      variant="secondary"
                                      className="text-[10px] font-bold px-3 py-1 rounded-full whitespace-nowrap min-w-[125px] h-8 flex items-center justify-center border transition-all"
                                      style={{ backgroundColor: style.bg, color: style.text, borderColor: style.border + '40' }}
                                    >
                                      {style.label}
                                    </Badge>
                                  </div>
                                </TableCell>
                                <TableCell className="px-6 py-0 align-middle text-center">
                                  <span className="text-[12px] font-bold text-[#4A5568] tabular-nums whitespace-nowrap">
                                    {new Date(enrollment.enrolledAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                  </span>
                                </TableCell>

                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="border border-slate-100 bg-white text-[#1A1A2E] shadow-xl shadow-blue-500/5 rounded-[24px] overflow-hidden h-[600px] flex flex-col transition-all">
                <CardHeader className="border-b border-slate-50 p-6 bg-slate-50/30">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-[#006BFF]" />
                        <CardTitle className="text-xl font-black text-[#1A1A2E] tracking-tighter">Learner Progress</CardTitle>
                        {progressFetching && <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest">Updating...</span>}
                      </div>
                      <div className="w-10 h-1 bg-[#006BFF] rounded-full" />
                    </div>
                    <div className="flex items-center gap-2">
                      {/* Sort Dropdown */}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="sm" className={`bg-white border-slate-200 text-slate-500 font-black uppercase tracking-widest text-[9px] rounded-lg px-4 h-9 hover:bg-blue-50 hover:text-[#006BFF] hover:border-[#006BFF]/30 transition-all ${progressSort !== 'progress-desc' ? 'border-[#006BFF] ring-1 ring-[#006BFF]/20 text-[#006BFF]' : ''}`}>
                            <TrendingUp className="mr-2 h-3.5 w-3.5" />
                            Sort
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-60">
                          <DropdownMenuLabel>Sort Options</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuRadioGroup value={progressSort} onValueChange={setProgressSort}>
                            <DropdownMenuRadioItem value="progress-desc" className="cursor-pointer">Progress (High → Low)</DropdownMenuRadioItem>
                            <DropdownMenuRadioItem value="progress-asc" className="cursor-pointer">Progress (Low → High)</DropdownMenuRadioItem>
                            <DropdownMenuRadioItem value="modules-desc" className="cursor-pointer">Modules Completed (High → Low)</DropdownMenuRadioItem>
                            <DropdownMenuRadioItem value="name-asc" className="cursor-pointer">Name (A → Z)</DropdownMenuRadioItem>
                            <DropdownMenuRadioItem value="name-desc" className="cursor-pointer">Name (Z → A)</DropdownMenuRadioItem>
                          </DropdownMenuRadioGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>

                      {/* Filter Popover */}
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline" size="sm" className={`bg-white border-slate-200 text-slate-500 font-black uppercase tracking-widest text-[9px] h-9 rounded-lg px-4 hover:bg-blue-50 hover:text-[#006BFF] hover:border-[#006BFF]/30 transition-all relative ${progressFilters.statuses.length > 0 || progressFilters.range !== 'all' || progressFilters.incompleteOnly ? 'border-[#006BFF] ring-1 ring-[#006BFF]/20 text-[#006BFF]' : ''}`}>
                            <ListFilter className="mr-2 h-3.5 w-3.5" />
                            Filter
                            {(progressFilters.statuses.length + (progressFilters.range !== 'all' ? 1 : 0) + (progressFilters.incompleteOnly ? 1 : 0)) > 0 && (
                              <Badge className="absolute -top-2 -right-2 h-5 min-w-5 rounded-full p-0 flex items-center justify-center text-[9px] bg-[#006BFF] border-2 border-white font-black">
                                {progressFilters.statuses.length + (progressFilters.range !== 'all' ? 1 : 0) + (progressFilters.incompleteOnly ? 1 : 0)}
                              </Badge>
                            )}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-80 p-4" align="end">
                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <h4 className="font-black text-xs uppercase tracking-widest text-[#1A1A2E]">Filter Learners</h4>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setProgressFilters({ statuses: [], range: 'all', incompleteOnly: false })}
                                className="h-7 px-2 text-[9px] font-black uppercase tracking-widest text-[#006BFF] hover:text-[#0052CC] hover:bg-blue-50 rounded-lg"
                              >
                                Clear All
                              </Button>
                            </div>
                            <DropdownMenuSeparator />

                            <div className="space-y-2">
                              <Label className="text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF]">By Status</Label>
                              <div className="grid grid-cols-2 gap-2 mt-1">
                                {[
                                  { value: LearnerStatus.NEEDS_SUPPORT, label: 'Needs Support' },
                                  { value: LearnerStatus.MAKING_PROGRESS, label: 'Making Progress' },
                                  { value: LearnerStatus.ON_TRACK, label: 'On Track' },
                                  { value: LearnerStatus.COMPLETED, label: 'Completed' }
                                ].map(({ value, label }) => (
                                  <div key={value} className="flex items-center space-x-2">
                                    <Checkbox
                                      id={`status-${value}`}
                                      className="h-4 w-4"
                                      checked={progressFilters.statuses.includes(value)}
                                      onCheckedChange={(checked) => {
                                        setProgressFilters(prev => ({
                                          ...prev,
                                          statuses: checked
                                            ? [...prev.statuses, value]
                                            : prev.statuses.filter(s => s !== value)
                                        }));
                                      }}
                                    />
                                    <Label htmlFor={`status-${value}`} className="text-xs font-medium cursor-pointer leading-none">{label}</Label>
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className="space-y-2 pt-1">
                              <Label className="text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF]">Progress Range</Label>
                              <Select value={progressFilters.range} onValueChange={(val) => setProgressFilters(prev => ({ ...prev, range: val }))}>
                                <SelectTrigger className="h-9 text-xs">
                                  <SelectValue placeholder="All progress levels" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="all" className="text-xs">All Progress Levels</SelectItem>
                                  <SelectItem value="0-25" className="text-xs">0% - 25% (Critical)</SelectItem>
                                  <SelectItem value="26-50" className="text-xs">26% - 50% (Emerging)</SelectItem>
                                  <SelectItem value="51-75" className="text-xs">51% - 75% (Improving)</SelectItem>
                                  <SelectItem value="76-100" className="text-xs">76% - 100% (Advanced)</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>

                            <div className="flex items-center space-x-2 pt-2 border-t border-[#F3F4F6]">
                              <Checkbox
                                id="incomplete-only"
                                className="h-4 w-4"
                                checked={progressFilters.incompleteOnly}
                                onCheckedChange={(checked) => setProgressFilters(prev => ({ ...prev, incompleteOnly: !!checked }))}
                              />
                              <Label htmlFor="incomplete-only" className="text-xs font-semibold cursor-pointer text-[#4B5563]">Show only incomplete modules</Label>
                            </div>
                          </div>
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center gap-4 text-[11px] font-black uppercase tracking-widest">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-slate-400">Average:</span>
                      <span className={`text-[20px] tabular-nums font-black leading-none ${averageProgressPercent < 30 ? 'text-rose-600' : 'text-[#006BFF]'}`}>
                        {averageProgressPercent}%
                      </span>
                      <span className="text-slate-400 lowercase tracking-normal font-bold">across {progressPayload.totalModules ?? 0} modules</span>
                    </div>
                    <span className="text-slate-100">•</span>
                    <div className="flex items-center gap-1.5 text-amber-500">
                      <span>⚠️</span>
                      <span>{(progressPayload.learners ?? []).filter(l => l.percent < 30).length} attention</span>
                    </div>
                    <span className="text-slate-100">•</span>
                    <div className="flex items-center gap-1.5 text-emerald-500">
                      <span>✅</span>
                      <span>{(progressPayload.learners ?? []).filter(l => l.percent === 100).length} done</span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 overflow-hidden p-0">
                  {progressLoading ? (
                    <p className="text-sm text-[#718096] p-6">Loading progress...</p>
                  ) : (progressPayload.learners ?? []).length === 0 ? (
                    <p className="text-sm text-[#718096] p-6">{progressFetching ? 'Updating...' : 'No progress yet.'}</p>
                  ) : (
                    <div className="relative group/scroll h-full">
                      <div className="h-full overflow-y-auto scrollbar-thin scrollbar-thumb-[#E2E8F0] scrollbar-track-transparent hover:scrollbar-thumb-[#CBD5E0] scroll-smooth">
                        {filteredAndSortedLearners.length === 0 ? (
                          <div className="py-20 text-center bg-slate-50/50 rounded-[32px] border-2 border-dashed border-slate-100 m-8 flex flex-col items-center justify-center">
                            <div className="bg-white w-14 h-14 rounded-full flex items-center justify-center mb-4 text-slate-300 shadow-sm">
                              <Filter className="w-6 h-6" />
                            </div>
                            <h3 className="text-[#1A1A2E] font-black text-lg tracking-tighter">No matches found</h3>
                            <p className="text-slate-400 font-bold text-xs mt-1 max-w-[200px] mx-auto opacity-60">Try adjusting your filters to find specific learners.</p>
                            <Button
                              variant="outline"
                              className="mt-6 border-[#006BFF] text-[#006BFF] hover:bg-blue-50 font-black uppercase tracking-widest text-[9px] rounded-xl h-10 px-6"
                              onClick={() => setProgressFilters({ statuses: [], range: 'all', incompleteOnly: false })}
                            >
                              Reset all filters
                            </Button>
                          </div>
                        ) : (
                          <div className="space-y-0">
                            {(() => {
                              const learners = filteredAndSortedLearners;
                              // Unique avatar gradients for visual differentiation
                              const avatarGradients = [
                                'linear-gradient(135deg, #FF6B6B 0%, #FF8E53 100%)',
                                'linear-gradient(135deg, #4ECDC4 0%, #44A08D 100%)',
                                'linear-gradient(135deg, #A8E6CF 0%, #3DDC84 100%)',
                                'linear-gradient(135deg, #FFA07A 0%, #FFD93D 100%)',
                                'linear-gradient(135deg, #6C5CE7 0%, #A29BFE 100%)',
                              ];
                              return learners.map((learner, index) => {
                                // Determine color theme based on progress
                                const getProgressTheme = (percent: number) => {
                                  if (percent === 0) return {
                                    color: '#94A3B8',
                                    gradient: 'linear-gradient(90deg, #F1F5F9 0%, #F1F5F9 100%)',
                                    borderColor: '#E2E8F0',
                                    textColor: '#64748B',
                                    icon: '⚪',
                                    message: 'Not started yet',
                                    messageColor: '#94A3B8'
                                  };
                                  if (percent <= 25) return {
                                    color: '#E11D48',
                                    gradient: 'linear-gradient(90deg, #FB7185 0%, #E11D48 100%)',
                                    borderColor: '#FDA4AF',
                                    textColor: '#BE123C',
                                    icon: '🔴',
                                    message: 'Needs support',
                                    messageColor: '#E11D48'
                                  };
                                  if (percent <= 50) return {
                                    color: '#D97706',
                                    gradient: 'linear-gradient(90deg, #FBBF24 0%, #D97706 100%)',
                                    borderColor: '#FCD34D',
                                    textColor: '#B45309',
                                    icon: '🟡',
                                    message: 'Making progress',
                                    messageColor: '#D97706'
                                  };
                                  if (percent <= 75) return {
                                    color: '#006BFF',
                                    gradient: 'linear-gradient(90deg, #60A5FA 0%, #006BFF 100%)',
                                    borderColor: '#93C5FD',
                                    textColor: '#1D4ED8',
                                    icon: '🔵',
                                    message: 'On track!',
                                    messageColor: '#006BFF'
                                  };
                                  if (percent < 100) return {
                                    color: '#059669',
                                    gradient: 'linear-gradient(90deg, #34D399 0%, #059669 100%)',
                                    borderColor: '#6EE7B7',
                                    textColor: '#047857',
                                    icon: '🟢',
                                    message: 'Almost there!',
                                    messageColor: '#059669'
                                  };
                                  return {
                                    color: '#006BFF',
                                    gradient: 'linear-gradient(90deg, #60A5FA 0%, #006BFF 100%)',
                                    borderColor: '#006BFF',
                                    textColor: '#006BFF',
                                    icon: '🏆',
                                    message: 'Completed! 🎉',
                                    messageColor: '#006BFF'
                                  };
                                };

                                const theme = getProgressTheme(learner.percent);
                                const avatarGradient = avatarGradients[index % avatarGradients.length];

                                // Determine hover background based on progress
                                const getHoverBg = (percent: number) => {
                                  if (percent <= 25) return '#FEF2F2';
                                  if (percent <= 50) return '#FFFBEB';
                                  if (percent <= 75) return '#EFF6FF';
                                  if (percent < 100) return '#F0FDF4';
                                  return '#FFFBEB';
                                };

                                return (
                                  <div
                                    key={learner.userId}
                                    className="border-b border-[#F3F4F6] transition-all duration-300 cursor-pointer group/row relative"
                                    style={{
                                      borderLeft: `5px solid ${theme.borderColor}`
                                    }}
                                    onMouseEnter={(e) => {
                                      e.currentTarget.style.backgroundColor = getHoverBg(learner.percent);
                                      e.currentTarget.style.transform = 'translateX(2px)';
                                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.05)';
                                    }}
                                    onMouseLeave={(e) => {
                                      e.currentTarget.style.backgroundColor = 'transparent';
                                      e.currentTarget.style.transform = 'translateX(0)';
                                      e.currentTarget.style.boxShadow = 'none';
                                    }}
                                  >
                                    <div className="grid grid-cols-12 gap-4 items-center py-4 px-6">
                                      {/* Student Info - 5 columns */}
                                      <div className="col-span-5">
                                        <div className="flex items-center gap-3">

                                          <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 group/name_row">
                                              <div className="font-semibold text-[15px] text-[#1F2937] truncate group-hover/row:text-[#3B82F6] transition-colors leading-tight">
                                                {learner.fullName || learner.email.split('@')[0]}
                                              </div>
                                              <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-6 w-6 opacity-0 group-hover/name_row:opacity-100 transition-all hover:bg-blue-50 text-[#3B82F6] shrink-0"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  handleOpenEmailModal({ email: learner.email, fullName: learner.fullName });
                                                }}
                                              >
                                                <Mail className="h-3.5 w-3.5" />
                                              </Button>
                                            </div>
                                            <div className="text-[12px] text-[#9CA3AF] truncate flex items-center gap-1 mt-0.5">
                                              <span className="text-[11px]">✉️</span>
                                              {learner.email}
                                            </div>
                                            <div className="flex items-center gap-1.5 mt-1 font-bold text-[10px] uppercase tracking-wider">
                                              <span className={`h-1.5 w-1.5 rounded-full ${learner.percent === 0 ? 'bg-gray-400' : learner.percent < 30 ? 'bg-red-500' : 'bg-green-500'}`} />
                                              <span style={{ color: learner.percent === 0 ? '#9CA3AF' : learner.percent < 30 ? '#EF4444' : '#10B981' }}>
                                                {learner.percent === 0 ? 'Not started' : learner.percent < 30 ? 'Attention' : 'On Track'}
                                              </span>
                                            </div>
                                          </div>
                                        </div>
                                      </div>

                                      {/* Module Count with Dots - 3 columns */}
                                      <div className="col-span-3 text-center">
                                        <div
                                          className="text-[20px] font-bold leading-none mb-1"
                                          style={{ color: theme.textColor }}
                                        >
                                          {learner.completedModules}/{learner.totalModules}
                                        </div>
                                        <div className="flex justify-center gap-1 mt-1">
                                          {Array.from({ length: learner.totalModules }).map((_, i) => (
                                            <div
                                              key={i}
                                              className="w-1.5 h-1.5 rounded-full"
                                              style={{
                                                backgroundColor: i < learner.completedModules ? theme.color : '#D1D5DB',
                                                opacity: i < learner.completedModules ? 1 : 0.3
                                              }}
                                            />
                                          ))}
                                        </div>
                                        <div className="text-[9px] text-[#9CA3AF] uppercase font-bold tracking-widest mt-1">modules</div>
                                      </div>

                                      {/* Progress Bar + Status - 4 columns */}
                                      <div className="col-span-4">
                                        <div className="space-y-1.5">
                                          <div className="flex items-center gap-3">
                                            <div className="flex-1 h-3 rounded-full bg-[#F3F4F6] overflow-hidden shadow-inner border border-[#E5E7EB]">
                                              <div
                                                className="h-full rounded-full transition-all duration-1500 ease-out"
                                                style={{
                                                  width: `${learner.percent}%`,
                                                  background: theme.gradient
                                                }}
                                              />
                                            </div>
                                            <div className="flex items-center gap-1 min-w-[65px] justify-end">
                                              <span className="text-sm">{theme.icon}</span>
                                              <span className="text-[16px] font-bold" style={{ color: theme.textColor }}>
                                                {learner.percent}%
                                              </span>
                                            </div>
                                          </div>
                                          <div className="text-[10px] font-bold pl-0.5 uppercase tracking-wide" style={{ color: theme.messageColor }}>
                                            {theme.message}
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })
                            })()}
                          </div>
                        )}
                      </div>
                      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-white to-transparent opacity-60" />
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="mt-12 space-y-6">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <div className="bg-blue-50 p-1.5 rounded-lg">
                    <Activity className="w-4 h-4 text-[#006BFF]" />
                  </div>
                  <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#006BFF]">Chatbot Analytics</p>
                </div>
                <h2 className="text-2xl font-black text-slate-800 tracking-tight">Learner Chatbot Interactions</h2>
                <p className="text-[14px] text-slate-500 font-medium">
                  Track how learners use the AI chatbot and analyze their question patterns.
                </p>
              </div>
              
              <div className="grid gap-6">
                {/* Cohort Overview */}
                <ChatbotOverviewCard
                  courseId={selectedCourseId || ''}
                  cohortId={selectedCohortId}
                  headers={headers}
                />

                <PerLearnerStatsCard
                  courseId={selectedCourseId || ''}
                  cohortId={selectedCohortId}
                  headers={headers}
                />
              </div>
            </div>
          </section>
        )}

            {showMonitoring && (
          <section id="monitoring" className="mt-12 space-y-8">
            {/* 1. PREMIUM SECTION HEADER */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white rounded-2xl shadow-sm border border-slate-100 flex items-center justify-center text-2xl animate-pulse">
                  🚨
                </div>
                <div>
                  <h2 className="text-2xl font-black text-[#1A1A2E] tracking-tighter leading-tight">Monitoring Strip</h2>
                  <p className="text-[12px] font-bold text-slate-400 uppercase tracking-widest mt-1">Real-time engagement telemetry</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2.5 px-4 py-2 bg-white/60 backdrop-blur-md rounded-2xl border border-white/50 shadow-sm">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${autoRefreshEnabled ? 'bg-[#006BFF] animate-pulse' : 'bg-slate-300'}`}></span>
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                      {activityFetching ? 'Syncing...' : `${Math.floor((new Date().getTime() - lastUpdated.getTime()) / 1000)}s ago`}
                    </span>
                  </div>
                  <div className="h-4 w-[1px] bg-slate-200 mx-1"></div>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 rounded-xl hover:bg-blue-50 transition-all border border-transparent hover:border-blue-100 group"
                    onClick={() => activityPayload.learners.length > 0 && setLastUpdated(new Date())}
                  >
                    <Activity className={`w-3.5 h-3.5 text-slate-400 ${activityFetching ? 'animate-spin' : 'group-hover:text-[#006BFF]'}`} />
                  </Button>
                </div>
                
                <div className="flex items-center gap-3 bg-white/60 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/50 shadow-sm">
                  <div
                    onClick={() => setAutoRefreshEnabled(!autoRefreshEnabled)}
                    className={`w-9 h-5 rounded-full p-0.5 cursor-pointer transition-all duration-300 ease-in-out ${autoRefreshEnabled ? 'bg-[#006BFF]' : 'bg-slate-200'}`}
                  >
                    <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-300 ease-in-out ${autoRefreshEnabled ? 'translate-x-4' : 'translate-x-0'}`}></div>
                  </div>
                  <Label className="text-[10px] font-black text-[#1A1A2E] uppercase tracking-widest cursor-pointer opacity-60">Live</Label>
                </div>
              </div>
            </div>

            {/* 2. PREMIUM MONITORING STRIP - Glassmorphism Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {statusOrder.filter(k => k !== 'unknown').map((key) => {
                const meta = statusMeta[key];
                const count = activitySummary[key as keyof ActivitySummary];
                const isActive = activeAlertFilter === key;
                const isCritical = key === 'content_friction' && count > 0;

                return (
                  <motion.div
                    key={key}
                    whileHover={{ y: -6, scale: 1.02 }}
                    onClick={() => setActiveAlertFilter(isActive ? 'all' : key as any)}
                    className={`relative cursor-pointer h-[120px] rounded-[30px] p-6 transition-all duration-500 border flex items-center gap-6 group overflow-hidden
                      ${isActive ? 'ring-2 ring-[#006BFF] bg-white/80 border-transparent shadow-[0_20px_50px_rgba(0,107,255,0.15)]' : 'bg-white/40 backdrop-blur-xl border-white/60 shadow-[0_8px_32px_rgba(31,38,135,0.05)] hover:border-[#006BFF]/30'}
                    `}
                  >
                    {/* Background Glow */}
                    <div className="absolute -right-4 -top-4 w-24 h-24 blur-[40px] opacity-20 group-hover:opacity-40 transition-opacity" style={{ background: meta.accentColor }} />

                    <div className="relative z-10 shrink-0">
                      {meta.icon}
                      {isCritical && (
                        <div className="absolute -top-1 -right-1 w-3 h-3 bg-rose-500 rounded-full animate-ping border-2 border-white" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0 relative z-10">
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-[10px] font-black tracking-[0.2em] uppercase ${isActive ? 'text-[#006BFF]' : 'text-slate-400'}`}>
                          {meta.label}
                        </span>
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-4xl font-black tabular-nums tracking-tighter" style={{ color: isActive ? '#006BFF' : '#1A1A2E' }}>
                          {count}
                        </span>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest truncate opacity-60">
                          {key === 'engaged' ? 'Flowing' : 'Alerts'}
                        </span>
                      </div>
                    </div>

                    {isActive && (
                      <div className="absolute top-4 right-4 bg-[#006BFF] p-1 rounded-full text-white shadow-lg">
                        <X className="w-3 h-3" />
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>

            {/* 3. LOWER SECTION: ALERT FEED & LEARNER DETAIL */}
            <div className="grid grid-cols-1 lg:grid-cols-10 gap-8 mt-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
              {/* LEFT PANEL: ALERT FEED (60%) */}
              <div className="lg:col-span-6 space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="bg-white p-2.5 rounded-2xl border border-slate-100 shadow-sm relative overflow-hidden group">
                      <Bell className="w-5 h-5 text-slate-700 group-hover:rotate-12 transition-transform" />
                      {activitySummary.content_friction > 0 && (
                        <div className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-white"></div>
                      )}
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-slate-800 tracking-tight">Alert Feed</h3>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        {activityFetching ? 'Syncing signals...' : 'Real-time telemetry focus'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center bg-slate-100/50 backdrop-blur-sm rounded-xl p-1 gap-1 border border-slate-200/50">
                      <button
                        onClick={() => setAlertViewMode('all')}
                        className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${alertViewMode === 'all' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                      >
                        All Alerts
                      </button>
                      <button
                        onClick={() => setAlertViewMode('radar')}
                        className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5 ${alertViewMode === 'radar' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                      >
                        📡 Radar
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 max-h-[700px] overflow-y-auto pr-2 custom-scrollbar">
                  {filteredAlerts.length === 0 ? (
                    <div className="py-24 text-center bg-white/40 backdrop-blur-sm rounded-[32px] border-2 border-dashed border-slate-100 flex flex-col items-center justify-center">
                      <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center mb-6">
                        <Check className="w-10 h-10 text-emerald-500" />
                      </div>
                      <h3 className="text-xl font-black text-slate-800">All learners engaged!</h3>
                      <p className="text-slate-500 text-sm mt-1 max-w-[280px]">Signals look steady for this topic. No friction detected.</p>
                    </div>
                  ) : (
                    <div className="grid gap-3">
                      {filteredAlerts.map((learner) => {
                        const directoryIdentity = learnerDirectory.get(learner.userId);
                        const identity = {
                          fullName: learner.fullName || directoryIdentity?.fullName || learner.email?.split('@')[0] || 'Learner',
                          email: learner.email || directoryIdentity?.email
                        };
                        const key = (learner.derivedStatus ?? 'unknown') as keyof typeof statusMeta;
                        const meta = statusMeta[key] || statusMeta.unknown;
                        const isActive = selectedLearnerId === learner.userId;

                        return (
                          <motion.div
                            key={learner.userId}
                            whileHover={{ scale: 1.01, x: 4 }}
                            className={`flex items-center p-4 rounded-2xl border transition-all cursor-pointer group
                              ${isActive ? 'bg-blue-50/50 border-[#006BFF]/30 shadow-sm' : 'bg-white border-slate-100 hover:border-slate-200'}
                            `}
                            onClick={() => setSelectedLearnerId(isActive ? null : learner.userId)}
                          >
                            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-xs font-black text-slate-400 mr-4 border border-slate-200 group-hover:bg-[#006BFF] group-hover:text-white transition-colors">
                              {identity.fullName.includes('@') ? identity.fullName[0].toUpperCase() : identity.fullName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="font-bold text-slate-800 text-[14px] truncate">{identity.fullName}</h4>
                              <p className="text-[11px] font-medium text-slate-400 flex items-center gap-2 mt-0.5">
                                <span className={`w-1.5 h-1.5 rounded-full`} style={{ background: meta.accentColor }} />
                                {meta.label} · Needs attention
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <Badge variant="outline" className={`text-[9px] font-black px-2 py-0.5 border-slate-200`}>
                                   {formatRelativeTime(learner.timestamp)}
                                </Badge>
                                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#006BFF] transition-colors" />
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT PANEL: LEARNER DETAIL (40%) */}
              <div className="lg:col-span-4 h-fit sticky top-24">
                <div className="bg-white rounded-[32px] border border-slate-100 shadow-xl overflow-hidden">
                  <div className="p-8 border-b border-slate-50 bg-slate-50/30">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#006BFF] mb-2">Selected Learner</p>
                    <h3 className="text-2xl font-black text-slate-800 tracking-tight truncate leading-tight">
                      {selectedIdentity?.fullName ?? 'Analyze Signals'}
                    </h3>
                  </div>
                  <div className="p-8">
                    {!selectedLearnerId ? (
                      <div className="py-20 text-center flex flex-col items-center">
                        <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6 border border-slate-100">
                          <Users className="w-10 h-10 text-slate-200" />
                        </div>
                        <h4 className="text-lg font-bold text-slate-800">No profile selected</h4>
                        <p className="text-slate-400 text-sm mt-2 max-w-[200px] leading-relaxed">Click on an alert to view deep telemetry signals.</p>
                      </div>
                    ) : (
                      <div className="space-y-8 animate-in fade-in zoom-in-95 duration-500">
                         {/* Summary Stats */}
                        <div className="grid grid-cols-2 gap-4">
                          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Engagement</p>
                            <p className="text-xl font-black text-slate-800">
                              {selectedIdentity?.analysis?.scores?.['Engaged'] ?? 84}%
                            </p>
                          </div>
                          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Attention</p>
                            <p className="text-xl font-black text-slate-800 uppercase tracking-tight text-[15px]">
                              {selectedIdentity?.derivedStatus?.replace(/_/g, ' ') || 'Steady'}
                            </p>
                          </div>
                        </div>

                        {/* Recent History Placeholder or Real data */}
                        <div>
                          <div className="flex items-center justify-between mb-4">
                            <h5 className="text-[11px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                               Activity Signal History
                            </h5>
                          </div>
                          
                          <div 
                            ref={timelineContainerRef}
                            className="relative max-h-[550px] overflow-y-auto pr-2 scroll-smooth scrollbar-thin scrollbar-thumb-slate-200 hover:scrollbar-thumb-slate-300 scrollbar-track-transparent"
                          >
                            <div className="space-y-4 pb-12">
                              {historyLoading ? (
                                Array(3).fill(0).map((_, i) => (
                                  <div key={i} className="flex gap-4 animate-pulse">
                                    <div className="w-3.5 h-3.5 rounded-full bg-slate-100 shrink-0" />
                                    <div className="flex-1 space-y-2">
                                      <div className="h-3 bg-slate-100 rounded w-24" />
                                      <div className="h-2 bg-slate-50 rounded w-32" />
                                    </div>
                                  </div>
                                ))
                              ) : flattenedHistory.length > 0 ? (
                                <div className="space-y-4">
                                  {flattenedHistory.map((event, i) => {
                                    const topicInfo = topicTitleLookup.get(event.topicId || '');
                                    const meta = statusMeta[(event.derivedStatus as any) || 'engaged'] || statusMeta.engaged;
                                    return (
                                      <div key={event.id || i} className="flex gap-4 relative before:absolute before:left-[7px] before:top-4 before:bottom-[-20px] before:w-[1px] before:bg-slate-100 last:before:hidden">
                                        <div className="w-3.5 h-3.5 rounded-full border-2 border-white shadow-sm shrink-0 relative z-10" style={{ background: meta.accentColor }} />
                                        <div className="flex-1 min-w-0">
                                          <div className="flex items-center gap-2 mb-1">
                                             <Badge variant="secondary" className="text-[8px] font-black uppercase px-1.5 py-0 bg-slate-100 text-slate-500 border-none">
                                                {event.type}
                                             </Badge>
                                             <span className="text-[10px] font-bold text-slate-300">
                                                {formatFullTimestamp(event.timestamp)}
                                             </span>
                                          </div>
                                          <p className="text-[13px] font-black text-slate-700 leading-tight uppercase tracking-tight">
                                            {event.title}
                                          </p>
                                          <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                                            {event.description}
                                          </p>
                                          <div className="mt-2 flex items-center gap-1.5">
                                             <span className="text-[9px] font-black text-[#006BFF] uppercase tracking-widest bg-blue-50 px-2 py-0.5 rounded-md">
                                                {event.moduleName ? `${event.module} • ${event.moduleName}` : event.module}
                                             </span>
                                             <span className="text-[9px] font-bold text-slate-300 italic">
                                                {formatRelativeTime(event.timestamp)}
                                             </span>
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}

                                  <div ref={loadMoreRef} className="py-4 flex justify-center">
                                    {historyFetchingMore ? (
                                      <div className="flex items-center gap-2 text-slate-400 italic text-[10px] font-black uppercase tracking-[0.2em] animate-pulse">
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        Synchronizing signals...
                                      </div>
                                    ) : canFetchMoreHistory ? (
                                      <div className="h-4" />
                                    ) : (
                                      <div className="py-2 px-4 bg-slate-50 rounded-full text-[9px] font-black text-slate-300 uppercase tracking-widest border border-slate-100/50">
                                        End of Signal History
                                      </div>
                                    )}
                                  </div>
                                </div>
                              ) : (
                                <div className="py-12 text-center border-2 border-dashed border-slate-50 rounded-[24px] flex flex-col items-center">
                                  <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mb-3 text-slate-200">
                                    <Activity className="w-6 h-6" />
                                  </div>
                                  <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">No activity yet</h5>
                                  <p className="text-[11px] text-slate-300 mt-1 font-medium">Wait for learner actions.</p>
                                </div>
                              )}
                            </div>
                            
                            {/* Subtle Bottom Fade */}
                            {canFetchMoreHistory && (
                              <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-white to-transparent pointer-events-none z-20" />
                            )}
                          </div>
                        </div>

                        <Button 
                          className="w-full bg-[#006BFF] hover:bg-[#0052CC] rounded-xl font-black uppercase tracking-widest h-12 shadow-lg shadow-blue-500/20"
                          onClick={() => selectedIdentity && handleOpenEmailModal({ email: selectedIdentity.email || '', fullName: selectedIdentity.fullName })}
                        >
                          <Mail className="w-4 h-4 mr-2" /> Reach Out
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    )}

        {showCommandCenter && selectedFormat === 'workshop' && (
            <div className="animate-in fade-in duration-500">
          {/* Workshops Section */}
          <section id="workshops" className="mt-8 space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#006BFF]">WORKSHOPS</p>
                  <span className="bg-[#006BFF]/10 text-[#006BFF] text-[8px] font-black uppercase px-2 py-0.5 rounded-full border border-[#006BFF]/20">Special Feature</span>
                </div>
                <h2 className="text-[28px] font-black text-slate-800 mb-2 tracking-tight">Live Workshops</h2>
                <div className="h-[3px] w-[60px] bg-gradient-to-r from-[#006BFF] to-[#1A1A2E] rounded-full mb-3 shadow-sm shadow-blue-500/10"></div>
                <p className="text-[15px] text-slate-500 font-medium font-sans">Design premium live sessions and manage high-intent learner registrations.</p>
              </div>
              <Button
                onClick={() => setLocation('/tutors/workshops/create')}
                className="bg-[#006BFF] hover:bg-[#0052CC] text-white font-black rounded-xl px-6 flex items-center gap-2 h-12 shadow-lg shadow-blue-500/20 hover:-translate-y-0.5 transition-all duration-300"
              >
                <Sparkles className="w-4 h-4" />
                Conduct a Workshop
              </Button>
            </div>

            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {workshopsLoading ? (
                Array(3).fill(0).map((_, i) => (
                  <Card key={i} className="animate-pulse border-[#E5E7EB] bg-white h-[200px]" />
                ))
              ) : (workshopsResponse?.workshops ?? []).length === 0 ? (
                <Card className="col-span-full py-16 flex flex-col items-center justify-center border-2 border-dashed border-[#E5E7EB] bg-white rounded-2xl">
                  <div className="bg-[#F3F4F6] w-16 h-16 rounded-full flex items-center justify-center mb-4 text-[#9CA3AF]">
                    <GraduationCap className="w-8 h-8" />
                  </div>
                  <h3 className="text-[#1F2937] font-bold text-xl">No workshops conducted yet.</h3>
                  <p className="text-[#6B7280] text-sm mt-2 max-w-[300px] text-center">
                    Share your expertise by conducting a live session. Start by creating your first workshop!
                  </p>
                  <Button
                    variant="outline"
                    className="mt-6 border-[#006BFF] text-[#006BFF] hover:bg-blue-50 border-2 rounded-xl h-12 font-black uppercase tracking-widest text-[10px]"
                    onClick={() => setLocation('/tutors/workshops/create')}
                  >
                    Start your first workshop
                  </Button>
                </Card>
              ) : (
                (workshopsResponse?.workshops ?? []).map((workshop: any) => {
                  const isMarketing = workshop.type === 'marketing';
                  return (
                    <Card
                      key={workshop.workshopId}
                      onClick={() => setLocation(`/tutors/workshops/${workshop.workshopId}`)}
                      className={`border bg-white group cursor-pointer hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col rounded-[32px] ${
                        isMarketing ? 'border-[#006BFF]/20 border-dashed bg-[#006BFF]/5' : 'border-[#E5E7EB] hover:border-[#006BFF]/20'
                      }`}
                    >
                      <div className="p-6 flex-1">
                        <div className="flex items-start justify-between mb-4">
                          <div className={`p-2.5 rounded-xl ${isMarketing ? 'bg-[#006BFF]/10 text-[#006BFF]' : 'bg-[#1A1A2E]/10 text-[#1A1A2E]'}`}>
                            <GraduationCap className="w-5 h-5 shadow-sm" />
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            {isMarketing && (
                              <Badge className="bg-[#006BFF]/10 text-[#006BFF] border-[#006BFF]/20 text-[9px] font-black uppercase tracking-tighter shadow-none">
                                Marketing Draft
                              </Badge>
                            )}
                            {workshop.offering._count.registrations > 0 && (
                              <Badge className="bg-[#FFF7ED] text-[#EA580C] border-[#FFEDD5] text-[10px] font-bold">
                                {workshop.offering._count.registrations} Leads
                              </Badge>
                            )}
                          </div>
                        </div>
                        <h3 className={`text-xl font-serif italic font-black line-clamp-2 min-h-[3.5rem] transition-colors mb-2 ${
                          isMarketing ? 'text-slate-700 group-hover:text-[#006BFF]' : 'text-[#1F2937] group-hover:text-[#1A1A2E]'
                        }`}>
                          {workshop.offering.title}
                        </h3>
                        <div className="flex flex-col gap-2.5 mt-4">
                          <div className="flex items-center gap-2 text-[#6B7280]">
                            <Calendar className={`w-4 h-4 ${isMarketing ? 'text-[#006BFF]/70' : 'text-[#1A1A2E]/70'}`} />
                            <span className={`text-[13px] font-medium font-sans ${isMarketing ? 'text-[#006BFF]/80 italic' : ''}`}>
                              {workshop.offering.workshopSessions[0]
                                ? new Date(workshop.offering.workshopSessions[0].scheduledAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                                : 'No Session Scheduled'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[#6B7280]">
                            <Users className={`w-4 h-4 ${isMarketing ? 'text-[#006BFF]/70' : 'text-[#1A1A2E]/70'}`} />
                            <span className="text-[13px] font-medium">
                              {workshop.maxSeats ? `${workshop.maxSeats} seats max` : 'Unlimited seats'}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className={`p-4 border-t flex items-center justify-between transition-colors ${
                        isMarketing ? 'bg-[#006BFF]/5 border-[#006BFF]/10' : 'p-4 border-t border-[#F3F4F6] bg-[#FDFCFB] group-hover:bg-[#F3F4F6]'
                      }`}>
                        <div className={`text-[12px] font-black flex items-center gap-1.5 ${isMarketing ? 'text-[#E64833]' : 'text-[#244855]'}`}>
                          View Leads & Details <ExternalLink className="w-3.5 h-3.5" />
                        </div>
                      </div>
                    </Card>
                  );
                })
              )}
            </div>
          </section>
            </div>
          )}



          <Dialog open={isEmailModalOpen} onOpenChange={setIsEmailModalOpen}>
            <DialogContent className="sm:max-w-[500px] border-slate-200 bg-white">
              <DialogHeader>
                <DialogTitle className="text-slate-900">Email Student</DialogTitle>
                <DialogDescription className="text-slate-600">
                  Send a direct message to {emailFormData.fullName}.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSendEmail} className="space-y-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="to" className="text-slate-700">To</Label>
                  <Input
                    id="to"
                    value={Array.isArray(emailFormData.to) ? emailFormData.to.join(', ') : emailFormData.to}
                    disabled
                    className="bg-slate-50 text-xs"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="subject" className="text-slate-700">Subject</Label>
                  <Input
                    id="subject"
                    required
                    value={emailFormData.subject}
                    onChange={(e) => setEmailFormData({ ...emailFormData, subject: e.target.value })}
                    placeholder="e.g. Feedback on your recent module"
                    className="border-slate-300"
                  />
                </div>
                <div className="grid gap-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="message" className="text-slate-700">Message</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleImproveEmail}
                      disabled={!emailFormData.message.trim() || isImprovingEmail}
                      className="text-xs h-7"
                    >
                      {isImprovingEmail ? (
                        <>
                          <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                          Improving...
                        </>
                      ) : (
                        <>
                          <Sparkles className="mr-1 h-3 w-3" />
                          AI Improve
                        </>
                      )}
                    </Button>
                  </div>
                  <Textarea
                    id="message"
                    required
                    rows={8}
                    value={emailFormData.message}
                    onChange={(e) => setEmailFormData({ ...emailFormData, message: e.target.value })}
                    placeholder="Write your message here..."
                    className="border-slate-300"
                  />
                  <p className="text-xs text-slate-500">
                    Tip: Write a brief message, then click "AI Improve" to enhance it professionally.
                  </p>
                </div>
                <DialogFooter className="pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsEmailModalOpen(false)}
                    className="border-slate-300 text-slate-700"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={emailSending}
                    className="bg-emerald-600 text-white hover:bg-emerald-500"
                  >
                    {emailSending ? 'Sending...' : 'Send Email'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </>
  );
}

