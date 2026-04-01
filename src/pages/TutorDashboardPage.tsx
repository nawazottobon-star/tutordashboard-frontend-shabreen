import { useEffect, useMemo, useState, useRef } from 'react';
import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { readStoredSession, clearStoredSession, resetSessionHeartbeat } from '@/utils/session';
import { SiteLayout } from '@/components/layout/SiteLayout';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Mail,
  Sparkles,
  Loader2,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Users,
  TrendingUp,
  Bell,
  Home,
  BookOpen,
  Activity,
  Zap,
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
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ChatbotStatsCard } from '@/components/tutor/ChatbotStatsCard';
import { ChatbotOverviewCard } from '@/components/tutor/ChatbotOverviewCard';
import { PerLearnerStatsCard } from '@/components/tutor/PerLearnerStatsCard';



type TutorCourse = {
  courseId: string;
  slug: string;
  title: string;
  description?: string;
  role?: string;
};

type EnrollmentRow = {
  enrollmentId: string;
  enrolledAt: string;
  status: string;
  userId: string;
  fullName: string;
  email: string;
};




type ProgressRow = {
  userId: string;
  fullName: string;
  email: string;
  enrolledAt: string;
  completedModules: number;
  totalModules: number;
  percent: number;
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

type TutorAssistantMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
};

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
  eventId?: string;
  userId: string;
  courseId: string;
  fullName?: string | null;
  email?: string | null;
  moduleNo: number | null;
  topicId: string | null;
  topicTitle?: string | null;
  eventType: string;
  derivedStatus: string | null;
  statusReason: string | null;
  createdAt: string;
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

export type DeliveryFormat = 'cohort' | 'workshop' | 'ondemand' | null;

export default function TutorDashboardPage() {
  const session = readStoredSession();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const didAutoSelectRef = useRef(false);

  // --- NEW: State Machine for View Separation ---
  const [selectedFormat, setSelectedFormat] = useState<DeliveryFormat>(() => {
    return (sessionStorage.getItem('last_selected_format') as DeliveryFormat) || null;
  });

  const handleFormatSelect = (format: DeliveryFormat) => {
    setSelectedFormat(format);
    if (format) {
      sessionStorage.setItem('last_selected_format', format);
    } else {
      sessionStorage.removeItem('last_selected_format');
    }
  };

  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(() => {
    return sessionStorage.getItem('last_selected_course') || null;
  });

  const handleCourseSelect = (courseId: string | null) => {
    setSelectedCourseId(courseId);
    if (courseId) {
      sessionStorage.setItem('last_selected_course', courseId);
    } else {
      sessionStorage.removeItem('last_selected_course');
      handleFormatSelect(null);
    }
  };

  const [selectedLearnerId, setSelectedLearnerId] = useState<string | null>(null);
  const [assistantMessages, setAssistantMessages] = useState<TutorAssistantMessage[]>([]);
  const [assistantInput, setAssistantInput] = useState('');
  const [assistantLoading, setAssistantLoading] = useState(false);
  const [selectedCohortId, setSelectedCohortId] = useState<string | null>(() => {
    // Attempt to recover previous cohort selection from this session
    return sessionStorage.getItem('last_selected_cohort_id');
  });
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [emailFormData, setEmailFormData] = useState({ to: '' as string | string[], fullName: '', subject: '', message: '' });
  const [emailSending, setEmailSending] = useState(false);
  const [isImprovingEmail, setIsImprovingEmail] = useState(false);
  const alertSelection = useEmailSelection();
  const enrollmentSelection = useEmailSelection();
  const [isAssistantSheetOpen, setIsAssistantSheetOpen] = useState(false);
  const assistantChatRef = useRef<HTMLDivElement>(null);
  const lastMessageRef = useRef<HTMLDivElement>(null);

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

  const QUICK_PROMPTS = [
    "Which learners are inactive this week?",
    "Summarize course completion by module",
    "Show engagement trends for my classes"
  ];

  // Manual scroll control for assistant chat
  const scrollAssistantToBottom = () => {
    if (assistantChatRef.current) {
      assistantChatRef.current.scrollTo({
        top: assistantChatRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  };

  const scrollAssistantToLastMessage = () => {
    if (lastMessageRef.current) {
      lastMessageRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  useEffect(() => {
    if (!session) {
      return;
    }
    resetSessionHeartbeat();
  }, [session]);

  const headers = useMemo(() => {
    if (!session?.accessToken) return undefined;
    const h = new Headers();
    h.set('Authorization', `Bearer ${session.accessToken}`);
    return h;
  }, [session?.accessToken]);

  const isTutorOrAdmin = session?.role === 'tutor' || session?.role === 'admin';

  const {
    data: coursesResponse,
    isLoading: coursesLoading,
    isFetched: coursesFetched,
    error: coursesError
  } = useQuery<{ courses: TutorCourse[] }>({
    queryKey: ['tutor-courses'],
    enabled: isTutorOrAdmin,
    queryFn: async () => {
      const response = await apiRequest('GET', '/api/tutors/me/courses', undefined, headers ? { headers } : undefined);
      return response.json();
    }
  });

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

  const courses = coursesResponse?.courses ?? [];

  // Protect the dashboard: Redirect logic is now handled in the render phase
  // based on selectedFormat and courses.length to support the Topic-First flow.
  useEffect(() => {
    if (didAutoSelectRef.current) {
      return;
    }
    if (!coursesFetched || courses.length === 0) {
      return;
    }

    if (!selectedCourseId) {
      const defaultCourseId = courses[0]?.courseId;
      if (defaultCourseId) {
        setSelectedCourseId(defaultCourseId);
        sessionStorage.setItem('last_selected_course', defaultCourseId);
      }
    }

    if (!selectedFormat) {
      setSelectedFormat('cohort');
      sessionStorage.setItem('last_selected_format', 'cohort');
    }

    didAutoSelectRef.current = true;
  }, [coursesFetched, courses.length, selectedCourseId, selectedFormat]);

  useEffect(() => {
    setAssistantMessages([]);
    setSelectedLearnerId(null);
    setSelectedCohortId(null);
  }, [selectedCourseId]);

  const {
    data: cohortsResponse,
    isLoading: cohortsLoading,
    isFetched: cohortsFetched
  } = useQuery<{ cohorts: Cohort[] }>({
    queryKey: ['tutor-cohorts', selectedCourseId],
    enabled: Boolean(selectedCourseId) && Boolean(headers),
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
      setSelectedCohortId(cohorts[0].cohortId);
      sessionStorage.setItem('last_selected_cohort_id', cohorts[0].cohortId);
    }
  }, [cohorts, cohortsFetched, selectedCohortId]);

  // Track if we are in the middle of picking the default cohort
  const isCohortInitializing = cohortsFetched && cohorts.length > 0 && !selectedCohortId;
  const isStatsReady = cohortsFetched && !isCohortInitializing;



  const {
    data: enrollmentsResponse,
    isLoading: enrollmentsLoading
  } = useQuery<{ enrollments: EnrollmentRow[] }>({
    queryKey: ['tutor-enrollments', selectedCourseId, selectedCohortId, selectedFormat],
    enabled: Boolean(selectedCourseId) && Boolean(headers) && isStatsReady,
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

  const { data: progressResponse, isLoading: progressLoading } = useQuery<{ learners: ProgressRow[]; totalModules: number }>({
    queryKey: ['tutor-progress', selectedCourseId, selectedCohortId, selectedFormat],
    enabled: Boolean(selectedCourseId) && Boolean(headers) && isStatsReady,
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

  const allLearners = useMemo<Learner[]>(() => {
    if (!progressResponse?.learners) return [];
    return progressResponse.learners.map(l => ({
      ...l,
      status: getLearnerStatusEnum(l.percent)
    }));
  }, [progressResponse?.learners]);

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
    refetchInterval: autoRefreshEnabled ? 30_000 : false,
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
    if (activityResponse) {
      setLastUpdated(new Date());
    }
  }, [activityResponse]);

  const filteredAlerts = useMemo(() => {
    const list = activityResponse?.learners ?? [];
    if (activeAlertFilter === 'all') return list;
    return list.filter(l => l.derivedStatus === activeAlertFilter);
  }, [activityResponse, activeAlertFilter]);

  // Friction Radar — groups learners by their dominant struggle category
  type FrictionCategory = 'No Understanding' | 'No Interest' | 'Not Engaging' | 'No Time';
  const FRICTION_CATEGORIES: { key: FrictionCategory; icon: string; color: string; bg: string; border: string }[] = [
    { key: 'No Understanding', icon: '❓', color: '#7C3AED', bg: '#F5F3FF', border: '#C4B5FD' },
    { key: 'No Interest', icon: '😴', color: '#DC2626', bg: '#FEF2F2', border: '#FCA5A5' },
    { key: 'Not Engaging', icon: '😒', color: '#D97706', bg: '#FFFBEB', border: '#FCD34D' },
    { key: 'No Time', icon: '⏰', color: '#2563EB', bg: '#EFF6FF', border: '#93C5FD' },
  ];

  const frictionGroups = useMemo(() => {
    const learners = activityResponse?.learners ?? [];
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
  }, [activityResponse]);

  const totalFrictionLearners = useMemo(() => {
    return FRICTION_CATEGORIES.reduce((sum, c) => sum + frictionGroups[c.key].length, 0);
  }, [frictionGroups]);

  const {
    data: historyResponse,
    isLoading: historyLoading,
    isFetching: historyFetching
  } = useQuery<{ events: ActivityLearner[] }>({
    queryKey: ['activity-history', selectedLearnerId, selectedCourseId],
    enabled: Boolean(selectedLearnerId) && Boolean(selectedCourseId) && Boolean(headers),
    queryFn: async () => {
      const response = await apiRequest(
        'GET',
        `/api/activity/learners/${selectedLearnerId}/history?courseId=${selectedCourseId}&limit=40`,
        undefined,
        headers ? { headers } : undefined
      );
      return response.json();
    }
  });



  const learnerDirectory = useMemo(() => {
    const map = new Map<string, { fullName?: string; email?: string }>();
    (enrollmentsResponse?.enrollments ?? []).forEach((row) => {
      map.set(row.userId, { fullName: row.fullName, email: row.email });
    });
    (progressResponse?.learners ?? []).forEach((row) => {
      if (!map.has(row.userId)) {
        map.set(row.userId, { fullName: row.fullName, email: row.email });
      }
    });
    return map;
  }, [enrollmentsResponse?.enrollments, progressResponse?.learners]);

  const topicTitleLookup = useMemo(() => {
    const map = new Map<string, { title: string; moduleNo: number; moduleName?: string }>();
    (topicsResponse?.topics ?? []).forEach((topic) => {
      map.set(topic.topicId, { title: topic.topicName, moduleNo: topic.moduleNo, moduleName: topic.moduleName });
    });
    return map;
  }, [topicsResponse?.topics]);

  const activitySummary = activityResponse?.summary ?? { engaged: 0, attention_drift: 0, content_friction: 0, unknown: 0 };
  const statusMeta: Record<
    NonNullable<ActivityLearner['derivedStatus']> | 'unknown',
    { label: string; badgeClass: string; description: string; dotClass: string; icon: string; accentColor: string; bgGradient: string }
  > = {
    engaged: {
      label: 'ENGAGED',
      badgeClass: 'bg-blue-50 text-[#006BFF] border-[#006BFF]/20',
      dotClass: 'bg-[#006BFF]',
      description: 'All focused',
      icon: '🔵',
      accentColor: '#006BFF',
      bgGradient: 'linear-gradient(135deg, #F0F7FF, #E0EFFF)'
    },
    attention_drift: {
      label: 'DRIFTING',
      badgeClass: 'bg-amber-50 text-amber-600 border-amber-200',
      dotClass: 'bg-amber-500',
      description: 'Needs nudge',
      icon: '🟡',
      accentColor: '#F59E0B',
      bgGradient: 'linear-gradient(135deg, #FFFBEB, #FEF3C7)'
    },
    content_friction: {
      label: 'FRICTION',
      badgeClass: 'bg-rose-50 text-rose-600 border-rose-200',
      dotClass: 'bg-rose-500',
      description: 'Stuck!',
      icon: '🔴',
      accentColor: '#EF4444',
      bgGradient: 'linear-gradient(135deg, #FFF1F2, #FFE4E6)'
    },
    unknown: {
      label: 'UNKNOWN',
      badgeClass: 'bg-slate-50 text-slate-500 border-slate-200',
      dotClass: 'bg-slate-300',
      description: 'No data',
      icon: '⚪',
      accentColor: '#94A3B8',
      bgGradient: '#F8FAFF'
    }
  };


  const statusOrder = ['engaged', 'attention_drift', 'content_friction', 'unknown'] as const;

  const selectedLearner = activityResponse?.learners.find((learner) => learner.userId === selectedLearnerId) ?? null;
  const selectedIdentity = selectedLearnerId ? learnerDirectory.get(selectedLearnerId) : null;
  const historyEvents = historyResponse?.events ?? [];
  const sortedHistoryEvents = useMemo(() => {
    return [...historyEvents].sort((a, b) => {
      const diff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      if (diff !== 0) {
        return diff;
      }
      if (a.eventId && b.eventId && a.eventId !== b.eventId) {
        return a.eventId < b.eventId ? 1 : -1;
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

  const handleLogout = () => {
    // Clear all dashboard-related session storage to ensure fresh entry on next login
    sessionStorage.removeItem('last_selected_course');
    sessionStorage.removeItem('last_selected_format');
    sessionStorage.removeItem('last_selected_cohort_id');
    
    clearStoredSession();
    toast({ title: 'Signed out' });
    setLocation('/become-a-tutor');
  };

  const performAssistantQuery = async (question: string) => {
    if (!selectedCourseId || !question.trim()) {
      return;
    }

    if (!headers) {
      toast({ variant: 'destructive', title: 'Session missing', description: 'Please sign in again.' });
      return;
    }

    const trimmedQuestion = question.trim();
    const userMessage: TutorAssistantMessage = {
      id: `${Date.now()}-${Math.random()}`,
      role: 'user',
      content: trimmedQuestion,
      timestamp: new Date().toISOString()
    };

    setAssistantMessages((prev) => [...prev, userMessage]);
    setAssistantInput('');
    setAssistantLoading(true);

    // Scroll to bottom when user sends a question
    setTimeout(scrollAssistantToBottom, 100);

    try {
      const history = assistantMessages.slice(-10).map(m => ({
        role: m.role,
        content: m.content
      }));

      const response = await apiRequest(
        'POST',
        '/api/tutors/assistant/query',
        {
          courseId: selectedCourseId,
          cohortId: selectedCohortId,
          question: trimmedQuestion,
          history
        },
        { headers }
      );
      const payload = await response.json();
      const assistantMessage: TutorAssistantMessage = {
        id: `${Date.now()}-${Math.random()}`,
        role: 'assistant',
        content: payload?.answer ?? 'No response available.',
        timestamp: new Date().toISOString()
      };
      setAssistantMessages((prev) => [...prev, assistantMessage]);

      // Scroll to the top of the NEW assistant's response
      setTimeout(scrollAssistantToLastMessage, 100);
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Assistant unavailable',
        description: error?.message ?? 'Unable to fetch response'
      });
    } finally {
      setAssistantLoading(false);
    }
  };

  const handleAssistantSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await performAssistantQuery(assistantInput);
  };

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
      ...(enrollmentsResponse?.enrollments ?? []),
      ...(progressResponse?.learners ?? [])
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


  const totalEnrollments = enrollmentsResponse?.enrollments?.length ?? 0;
  const averageProgressPercent = useMemo(() => {
    const learners = progressResponse?.learners ?? [];
    if (learners.length === 0) {
      return 0;
    }
    const total = learners.reduce((acc, learner) => acc + learner.percent, 0);
    return Math.floor(total / learners.length);
  }, [progressResponse?.learners]);

  const navItems = [
    { id: 'overview', label: 'Command Center', icon: Home },
    { id: 'classroom', label: 'Classroom', icon: BookOpen },
    { id: 'monitoring', label: 'Live Monitor', icon: Activity },
    { id: 'copilot', label: 'AI Copilot', icon: Zap },
    { id: 'cold-calling', label: 'Cold Calling', icon: MessageSquare }
  ];

  const [activeTab, setActiveTab] = useState('overview');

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
      helper: progressResponse?.totalModules ? `${progressResponse.totalModules} modules tracked` : 'Across current cohort',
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

  const handleSectionNav = (sectionId: string) => {
    if (sectionId === 'copilot') {
      setIsAssistantSheetOpen(true);
      return;
    }

    if (sectionId === 'cold-calling') {
      setLocation('/tutors/cold-calling');
      return;
    }

    if (typeof document === 'undefined') {
      return;
    }
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  if (!session) {
    return (
      <SiteLayout headerProps={{ onLogout: handleLogout }}>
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
      </SiteLayout>
    );
  }

  if (session.role !== 'tutor' && session.role !== 'admin') {
    return (
      <SiteLayout headerProps={{ onLogout: handleLogout }}>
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
      </SiteLayout>
    );
  }

  // --- View 0: EMPTY STATE (No courses exist) ---
  if (coursesFetched && courses.length === 0) {
    return (
      <SiteLayout headerProps={{ onLogout: handleLogout }}>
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
      </SiteLayout>
    );
  }

  // --- View 1: TOPIC SELECTION HUB ---
  if (!selectedCourseId) {
    return (
      <SiteLayout headerProps={{ onLogout: handleLogout }} fixedHeight={true}>
        <div className="h-full bg-[#F8FAFF] py-6 px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-center overflow-hidden relative">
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

            {/* Empty Context Card - Just for Visual Balance & Creativity */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: courses.length * 0.1 }}
              className="bg-slate-50/50 border-2 border-dashed border-slate-200 rounded-[32px] p-8 flex flex-col items-center justify-center text-center opacity-70 hover:opacity-100 transition-opacity cursor-pointer group"
              onClick={() => setLocation('/tutors/submit-course')}
            >
              <div className="w-12 h-12 rounded-full border-2 border-slate-300 flex items-center justify-center mb-4 group-hover:bg-slate-900 group-hover:border-slate-900 group-hover:text-white transition-all">
                <Plus className="w-5 h-5" />
              </div>
              <p className="text-slate-600 font-bold mb-1">My Proposals & New Course</p>
              <p className="text-slate-400 text-xs">Track your drafts or architect something new</p>
            </motion.div>
          </div>
        </div>
      </SiteLayout>
    );
  }

  // --- View 2: FORMAT SELECTION HUB ---
  const selectedCourseTitle = courses.find((c) => c.courseId === selectedCourseId)?.title ?? 'your course';

  if (!selectedFormat) {
    return (
      <SiteLayout headerProps={{ onLogout: handleLogout }}>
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
      </SiteLayout>
    );
  }


  // --- Smart Breadcrumb Header ---
  const renderBreadcrumbHeader = () => {
    return (
      <div className="sticky top-4 z-40 px-6 pointer-events-none">
        <motion.div 
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="max-w-7xl mx-auto flex items-center justify-between gap-4 p-2 pl-6 bg-white/60 backdrop-blur-3xl border border-white/40 shadow-[0_8px_32px_rgba(0,107,255,0.08)] rounded-[20px] pointer-events-auto"
        >
          <div className="flex items-center gap-1.5 text-[10px] font-black text-slate-400 overflow-x-auto no-scrollbar py-1 shrink-0 uppercase tracking-widest">
            <button 
              onClick={() => handleCourseSelect(null)} 
              className="hover:bg-blue-50 hover:text-[#006BFF] px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 shrink-0"
            >
              <Home className="w-3.5 h-3.5" /> Hub
            </button>
            <span className="text-slate-200 shrink-0 mx-1">/</span>
            
            <div className="flex items-center bg-white/40 border border-white/50 rounded-xl px-1 py-0.5 shadow-sm">
              <Select value={selectedCourseId ?? undefined} onValueChange={handleCourseSelect}>
                <SelectTrigger className="w-auto min-w-[140px] border-none bg-transparent hover:bg-white/60 focus:ring-0 shadow-none text-[#1A1A2E] font-black h-8 shrink-0 rounded-lg transition-all text-[11px] tracking-tight">
                  <SelectValue placeholder={coursesLoading ? "Loading..." : "Select Topic"} />
                </SelectTrigger>
                <SelectContent className="rounded-2xl border-slate-100 shadow-2xl">
                  {courses.map((course) => (
                    <SelectItem key={course.courseId} value={course.courseId} className="font-bold py-3">
                      {course.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <span className="text-slate-200 shrink-0 mx-1">/</span>
            
            <div className="flex items-center bg-white/40 border border-white/50 rounded-xl px-1 py-0.5 shadow-sm">
              <Select value={selectedFormat ?? undefined} onValueChange={(v) => handleFormatSelect(v as DeliveryFormat)}>
                <SelectTrigger className="w-auto min-w-[110px] border-none bg-transparent hover:bg-white/60 focus:ring-0 shadow-none text-[#006BFF] font-black h-8 shrink-0 tracking-[0.2em] uppercase text-[9px] rounded-lg transition-all">
                  <SelectValue placeholder="Format" />
                </SelectTrigger>
                <SelectContent className="rounded-2xl border-slate-100 shadow-2xl">
                    <SelectItem value="cohort" className="font-black py-3 text-[#1A1A2E]">Cohorts</SelectItem>
                    <SelectItem value="workshop" className="font-black py-3 text-[#006BFF]">Workshops</SelectItem>
                    <SelectItem value="ondemand" className="font-black py-3 text-emerald-600">On-Demand</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
        </motion.div>
      </div>
    );
  };

  return (
    <SiteLayout headerProps={{ onLogout: handleLogout }}>
      {renderBreadcrumbHeader()}
      <div className="min-h-screen">
        <div className="w-full pb-16 pt-6 text-[#1A202C]">
          {selectedFormat !== 'workshop' && (
            <div className="animate-in fade-in duration-500 flex flex-col gap-8">
          <section id="overview" className="mb-0">
            {/* Two-Column Hero Section */}
            <div className="bg-white rounded-[32px] p-10 shadow-xl shadow-blue-500/5 mb-8 border border-slate-100/50">
              <div className="flex flex-col lg:flex-row gap-12 items-center lg:items-start">
                {/* LEFT COLUMN - Welcome Content (40%) */}
                <div className="flex-none lg:w-[420px] space-y-6">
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
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    <Select value={selectedCourseId ?? undefined} onValueChange={(value) => setSelectedCourseId(value)}>
                      <SelectTrigger className="w-full sm:w-auto min-w-[280px] border-2 border-slate-100 bg-slate-50 text-left text-[#1A1A2E] rounded-xl px-4 py-6 text-sm font-black hover:border-[#006BFF]/30 transition-all focus:ring-0 focus:border-[#006BFF]">
                        <SelectValue placeholder={coursesLoading ? 'Loading...' : 'Select course'} />
                      </SelectTrigger>
                      <SelectContent className="rounded-2xl border-slate-100 shadow-2xl">
                        {courses.map((course) => (
                          <SelectItem key={course.courseId} value={course.courseId} className="font-bold py-3">
                            {course.title} {course.role ? `(${course.role})` : ''}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Button
                      onClick={() => setLocation('/tutors/submit-course')}
                      className="bg-[#006BFF] hover:bg-[#0052CC] text-white font-black uppercase tracking-widest text-[10px] rounded-xl px-8 flex items-center gap-2 h-14 shadow-lg shadow-[#006BFF]/20 transition-all"
                    >
                      <Plus className="w-4 h-4" />
                      Submit New Course
                    </Button>

                    <Button
                      variant="ghost"
                      className="text-rose-600 text-xs font-black uppercase tracking-widest hover:text-rose-500 hover:bg-rose-50 px-4 h-14 rounded-xl"
                      onClick={handleLogout}
                    >
                      Logout
                    </Button>
                  </div>

                  {/* Info Text */}
                  {courses.length > 0 && selectedCourseId && (
                    <p className="text-[13px] text-[#9CA3AF]">
                      Showing data for{' '}
                      <span className="font-medium text-[#6B7280]">
                        {courses.find((c) => c.courseId === selectedCourseId)?.title ?? 'your course'}
                      </span>
                    </p>
                  )}
                </div>

                {/* RIGHT COLUMN - Stats Cards (60%) */}
                <div className="flex-1 w-full">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                                stat.helper
                            )}
                          </p>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <nav className="mt-8 inline-flex bg-slate-50 p-2 rounded-2xl gap-2 shadow-inner border border-slate-100" aria-label="Tutor sections">
            {navItems.map((item) => {
              const ItemIcon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    handleSectionNav(item.id);
                  }}
                  className={`tab-transition relative rounded-[14px] px-6 py-3 text-xs font-black uppercase tracking-widest flex items-center gap-2 transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] ${isActive
                    ? 'bg-[#006BFF] text-white shadow-lg shadow-blue-500/20'
                    : 'text-slate-500 hover:bg-white hover:text-[#006BFF] hover:shadow-sm'
                    }`}
                >
                  <ItemIcon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  {item.label}
                </button>
              );
            })}
          </nav>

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
                      {selectedFormat !== 'ondemand' && (
                          <Select 
                            value={selectedCohortId ?? undefined} 
                            onValueChange={(value) => {
                              setSelectedCohortId(value);
                              sessionStorage.setItem('last_selected_cohort_id', value);
                            }}
                          >
                            <SelectTrigger className="w-full border-slate-100 bg-slate-50 text-left text-[#1A1A2E] sm:w-[220px] font-black h-9 text-xs rounded-lg focus:ring-1 focus:ring-[#006BFF]/20">
                              <SelectValue placeholder={cohortsLoading ? 'Loading cohorts...' : 'Select cohort batch'} />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl border-slate-100 shadow-2xl">
                              {cohorts.map((cohort) => (
                                <SelectItem key={cohort.cohortId} value={cohort.cohortId} className="font-bold py-2.5">
                                  {cohort.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 overflow-hidden p-0">
                  {enrollmentsLoading ? (
                    <p className="text-sm text-[#718096] p-6">Loading enrollments...</p>
                  ) : (enrollmentsResponse?.enrollments ?? []).length === 0 ? (
                    <p className="text-sm text-[#718096] p-6">No enrollments yet.</p>
                  ) : (
                    <div className="h-full overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent hover:scrollbar-thumb-slate-300 scroll-smooth">
                      <Table>
                        <TableHeader className="sticky top-0 z-10 bg-white">
                          <TableRow className="bg-slate-50/50 hover:bg-slate-50/50 border-b border-slate-100 h-12 shadow-sm">
                            <TableHead className="w-12 py-0 align-middle text-center">
                              <Checkbox
                                checked={enrollmentSelection.isAllSelected((enrollmentsResponse?.enrollments ?? []).map(e => e.email))}
                                onCheckedChange={() => enrollmentSelection.toggleSelectAll((enrollmentsResponse?.enrollments ?? []).map(e => e.email))}
                                className="border-slate-200 data-[state=checked]:bg-[#006BFF] data-[state=checked]:border-[#006BFF]"
                              />
                            </TableHead>
                            <TableHead className="text-slate-400 text-[9px] font-black uppercase tracking-[2px] px-6 align-middle">Learner</TableHead>
                            <TableHead className="text-slate-400 text-[9px] font-black uppercase tracking-[2px] px-6 align-middle">Email</TableHead>
                            <TableHead className="text-slate-400 text-[9px] font-black uppercase tracking-[2px] px-6 align-middle text-center">Status</TableHead>
                            <TableHead className="text-slate-400 text-[9px] font-black uppercase tracking-[2px] px-6 align-middle text-center">Enrolled</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {(enrollmentsResponse?.enrollments ?? []).map((enrollment) => {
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
                                      <span className="text-[#4A5568] font-bold text-[14px] leading-tight group-hover/row:text-[#1A202C] transition-colors">{enrollment.fullName}</span>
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
                                      {total > 0 ? `${completed}/${total} modules completed` : 'No modules started'}
                                    </span>
                                  </div>
                                </TableCell>
                                <TableCell className="px-6 py-0 align-middle">
                                  <span className="text-[13px] text-[#718096] font-medium block truncate max-w-[180px]">
                                    {enrollment.email}
                                  </span>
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
                      <span className="text-slate-400 lowercase tracking-normal font-bold">across {progressResponse?.totalModules ?? 0} modules</span>
                    </div>
                    <span className="text-slate-100">•</span>
                    <div className="flex items-center gap-1.5 text-amber-500">
                      <span>⚠️</span>
                      <span>{(progressResponse?.learners ?? []).filter(l => l.percent < 30).length} attention</span>
                    </div>
                    <span className="text-slate-100">•</span>
                    <div className="flex items-center gap-1.5 text-emerald-500">
                      <span>✅</span>
                      <span>{(progressResponse?.learners ?? []).filter(l => l.percent === 100).length} done</span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 overflow-hidden p-0">
                  {progressLoading ? (
                    <p className="text-sm text-[#718096] p-6">Loading progress...</p>
                  ) : (progressResponse?.learners ?? []).length === 0 ? (
                    <p className="text-sm text-[#718096] p-6">No progress yet.</p>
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
                                                {learner.fullName}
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
            </div >
          </section >

          <section id="monitoring" className="mt-12 space-y-6">
            {/* 1. SECTION HEADER - Compact */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <span className="text-xl">🚨</span>
                <h2 className="text-[20px] font-bold text-[#1F2937] tracking-tight">Monitoring Strip</h2>
                <div className="h-4 w-[1px] bg-slate-200 mx-1 hidden sm:block"></div>
                <p className="text-[12px] font-medium text-[#6B7280] hidden sm:block">Real-time engagement telemetry</p>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 px-2 py-1 bg-slate-50 rounded-lg border border-slate-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight flex items-center gap-1.5">
                    <span className={`h-1.5 w-1.5 rounded-full ${autoRefreshEnabled ? 'bg-green-500 animate-pulse' : 'bg-slate-300'}`}></span>
                    {activityFetching ? 'Syncing...' : `${Math.floor((new Date().getTime() - lastUpdated.getTime()) / 1000)}s ago`}
                  </span>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 rounded-xl bg-slate-50 hover:bg-blue-50 transition-all border border-slate-100 group"
                    onClick={() => activityResponse && setLastUpdated(new Date())}
                  >
                    <Activity className={`w-3.5 h-3.5 text-slate-400 ${activityFetching ? 'animate-spin' : 'group-hover:text-[#006BFF]'}`} />
                  </Button>
                </div>
                <div className="flex items-center gap-3 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-100">
                  <div
                    onClick={() => setAutoRefreshEnabled(!autoRefreshEnabled)}
                    className={`w-8 h-4 rounded-full p-0.5 cursor-pointer transition-colors duration-300 ease-in-out ${autoRefreshEnabled ? 'bg-[#006BFF]' : 'bg-slate-200'}`}
                  >
                    <div className={`bg-white w-3 h-3 rounded-full shadow-sm transform transition-transform duration-300 ease-in-out ${autoRefreshEnabled ? 'translate-x-4' : 'translate-x-0'}`}></div>
                  </div>
                  <Label className="text-[10px] font-black text-[#1A1A2E] uppercase tracking-widest cursor-pointer opacity-60">Live</Label>
                </div>
              </div>
            </div>

            {/* 2. MONITORING STRIP - High Density Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
              {statusOrder.filter(k => k !== 'unknown').map((key) => {
                const meta = statusMeta[key];
                const count = activitySummary[key as keyof ActivitySummary];
                const isActive = activeAlertFilter === key;
                const isCritical = key === 'content_friction' && count > 0;

                return (
                  <motion.div
                    key={key}
                    whileHover={{ y: -4, boxShadow: "0 10px 30px -10px rgba(0, 107, 255, 0.15)" }}
                    onClick={() => setActiveAlertFilter(isActive ? 'all' : key as any)}
                    className={`relative cursor-pointer h-[100px] rounded-[20px] p-4 px-6 transition-all duration-300 border flex items-center gap-5 group
                      ${isActive ? 'ring-2 ring-[#006BFF] bg-[#006BFF]/5 border-transparent' : 'bg-white border-slate-100 hover:border-[#006BFF]/30'}
                    `}
                    style={{
                      boxShadow: isCritical ? `0 0 20px -5px ${meta.accentColor}40` : 'none'
                    }}
                  >
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl shadow-sm shrink-0"
                      style={{ background: meta.bgGradient, color: meta.accentColor }}
                    >
                      {meta.icon}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between mb-1">
                        <span className={`text-[9px] font-black tracking-widest uppercase ${isActive ? 'text-[#006BFF]' : 'text-slate-400'}`}>
                          {meta.label}
                        </span>
                        {isCritical && (
                          <span className="flex h-2 w-2 rounded-full bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]"></span>
                        )}
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-black tabular-nums tracking-tighter" style={{ color: isActive ? '#006BFF' : meta.accentColor }}>
                          {count}
                        </span>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest truncate opacity-60">
                          {meta.description.split(' ')[0]} {key === 'engaged' ? 'Flow' : 'Alerts'}
                        </span>
                      </div>
                    </div>

                    {isActive && (
                      <div className="absolute top-3 right-3 bg-[#006BFF] p-1 rounded-full text-white">
                        <X className="w-2 h-2" />
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-10 gap-8 mt-12">
              {/* LEFT PANEL: ALERT FEED (60%) */}
              <div className="lg:col-span-6 space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="bg-slate-50 p-2.5 rounded-[14px] border border-slate-100 shadow-sm relative overflow-hidden group">
                      <Bell className="w-5 h-5 text-[#1A1A2E] group-hover:rotate-12 transition-transform" />
                      {filteredAlerts.some(l => l.derivedStatus === 'content_friction') && (
                        <div className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(244,63,94,0.6)]"></div>
                      )}
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-[#1A1A2E] tracking-tighter">
                        {alertViewMode === 'radar' ? '📡 Friction Radar' : 'Alert Feed'}
                      </h3>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 opacity-60">
                        {activityFetching ? (
                          <span className="flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-[#006BFF] animate-pulse"></span>
                            Refreshing telemetry...
                          </span>
                        ) : alertViewMode === 'radar' ? (
                          `${totalFrictionLearners} signals detected`
                        ) : (
                          'Auto-refresh active'
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Friction Radar / All Alerts Toggle */}
                    <div className="flex items-center bg-slate-50 border border-slate-100 rounded-[14px] p-1 gap-1">
                      <button
                        type="button"
                        onClick={() => setAlertViewMode('all')}
                        className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${alertViewMode === 'all'
                          ? 'bg-white text-[#006BFF] shadow-sm border border-slate-100'
                          : 'text-slate-400 hover:text-[#006BFF]'
                          }`}
                      >
                        All Alerts
                      </button>
                      <button
                        type="button"
                        onClick={() => setAlertViewMode('radar')}
                        className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 ${alertViewMode === 'radar'
                          ? 'bg-white text-[#006BFF] shadow-sm border border-slate-100'
                          : 'text-slate-400 hover:text-[#006BFF]'
                          }`}
                      >
                        📡 Radar
                        {totalFrictionLearners > 0 && (
                          <span className="bg-[#006BFF] text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">
                            {totalFrictionLearners}
                          </span>
                        )}
                      </button>
                    </div>

                    {alertViewMode === 'all' && (
                      <>
                        {alertSelection.selectedEmails.size > 0 && (
                          <div className="flex items-center gap-2 px-3 py-1.5 bg-[#1A1A2E] rounded-xl shadow-xl animate-in slide-in-from-right-4 duration-300">
                            <span className="text-[10px] font-black uppercase tracking-widest text-white px-2 border-r border-white/10">
                              {alertSelection.selectedEmails.size} Selected
                            </span>
                            <div className="flex items-center gap-1 pl-1">
                              <Button
                                onClick={() => handleBulkEmail('alert')}
                                size="sm"
                                variant="ghost"
                                className="h-7 px-2 text-[9px] font-black uppercase tracking-widest text-white hover:bg-white/10"
                              >
                                <Mail className="w-3 h-3 mr-1.5" />
                                Email
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 px-2 text-white hover:bg-white/10"
                                onClick={() => alertSelection.clearSelection()}
                              >
                                <X className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          </div>
                        )}
                        <div className="flex items-center gap-3 px-4 py-2 rounded-[14px] bg-slate-50 border border-slate-100">
                          <Checkbox
                            id="select-all-alerts"
                            checked={alertSelection.isAllSelected((activityResponse?.learners ?? []).map(l => l.email).filter((e): e is string => !!e))}
                            onCheckedChange={() => alertSelection.toggleSelectAll((activityResponse?.learners ?? []).map(l => l.email).filter((e): e is string => !!e))}
                            className="border-slate-200 shadow-sm data-[state=checked]:bg-[#006BFF] data-[state=checked]:border-[#006BFF]"
                          />
                          <label htmlFor="select-all-alerts" className="text-[10px] font-black uppercase tracking-[2px] text-slate-400 cursor-pointer select-none">
                            Select All
                          </label>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="space-y-4 max-h-[850px] overflow-y-auto pr-3 scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
                  {activityError ? (
                    <div className="bg-red-50 border-2 border-dashed border-red-200 rounded-2xl p-8 text-center">
                      <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Activity className="w-6 h-6 text-red-500" />
                      </div>
                      <h4 className="font-bold text-red-900">Connection Interrupted</h4>
                      <p className="text-red-700 text-sm mt-1">Unable to load learner telemetry right now. Please retry shortly.</p>
                      <Button onClick={() => activityResponse && setLastUpdated(new Date())} variant="outline" className="mt-4 border-red-200 text-red-700 hover:bg-red-100">Retry Manual Refresh</Button>
                    </div>
                  ) : activityLoading ? (
                    <div className="space-y-4">
                      {[0, 1, 2, 3].map((index) => (
                        <Skeleton key={index} className="h-32 w-full rounded-2xl bg-slate-50 border border-slate-100" />
                      ))}
                    </div>

                  ) : alertViewMode === 'radar' ? (
                    /* ────────── FRICTION RADAR VIEW ────────── */
                    <div className="space-y-3 pb-20">
                      {FRICTION_CATEGORIES.map((cat) => {
                        const groupLearners = frictionGroups[cat.key];
                        return (
                          <div
                            key={cat.key}
                            className="rounded-2xl border overflow-hidden"
                            style={{ borderColor: cat.border }}
                          >
                            {/* Group Header */}
                            <div
                              className="flex items-center justify-between px-4 py-3"
                              style={{ background: cat.bg }}
                            >
                              <div className="flex items-center gap-2">
                                <span className="text-xl">{cat.icon}</span>
                                <div>
                                  <span className="text-[13px] font-black uppercase tracking-wider" style={{ color: cat.color }}>
                                    {cat.key}
                                  </span>
                                  <span className="ml-2 text-[11px] font-bold text-slate-500">
                                    · {groupLearners.length} learner{groupLearners.length !== 1 ? 's' : ''}
                                  </span>
                                </div>
                              </div>
                              {groupLearners.length > 0 && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-7 text-[11px] font-bold hover:bg-white/60"
                                  style={{ color: cat.color }}
                                  onClick={() => {
                                    const recipients = groupLearners
                                      .map(l => ({
                                        email: l.email || learnerDirectory.get(l.userId)?.email || '',
                                        fullName: l.fullName || learnerDirectory.get(l.userId)?.fullName || 'Learner'
                                      }))
                                      .filter(r => r.email);
                                    if (recipients.length > 0) handleOpenEmailModal(recipients);
                                  }}
                                >
                                  <Mail className="w-3 h-3 mr-1" />
                                  Email All
                                </Button>
                              )}
                            </div>

                            {/* Learner Rows */}
                            {groupLearners.length === 0 ? (
                              <div className="px-4 py-3 text-[13px] text-slate-400 bg-white flex items-center gap-2">
                                <span className="text-green-500">✓</span> No learners in this category
                              </div>
                            ) : (
                              <div className="divide-y divide-slate-100 bg-white">
                                {groupLearners.map((learner) => {
                                  const identity = {
                                    fullName: learner.fullName || learnerDirectory.get(learner.userId)?.fullName || 'Anonymous Learner',
                                    email: learner.email || learnerDirectory.get(learner.userId)?.email
                                  };
                                  const severity = learner.analysis?.severity ?? 'Low';
                                  const hoursSince = Math.round(
                                    (Date.now() - new Date(learner.createdAt).getTime()) / (1000 * 60 * 60)
                                  );
                                  const isActive = selectedLearnerId === learner.userId;
                                  const initials = identity.fullName
                                    .split(' ').filter(Boolean).slice(0, 2)
                                    .map(w => w[0].toUpperCase()).join('');

                                  const severityStyle = {
                                    High: { bg: '#FFF1F2', text: '#E11D48', dot: '#E11D48' },
                                    Medium: { bg: '#FFFBEB', text: '#D97706', dot: '#D97706' },
                                    Low: { bg: '#F0FDF4', text: '#059669', dot: '#059669' },
                                  }[severity];

                                  return (
                                    <div
                                      key={learner.userId}
                                      onClick={() => setSelectedLearnerId(isActive ? null : learner.userId)}
                                      className={`flex items-center gap-4 px-4 py-3.5 cursor-pointer transition-all hover:bg-slate-50/50 ${isActive ? 'bg-[#006BFF]/5 border-l-4 border-[#006BFF]' : ''
                                        }`}
                                    >
                                      {/* Avatar */}
                                      <div
                                        className="w-10 h-10 rounded-xl flex items-center justify-center text-[11px] font-black text-white shrink-0 shadow-sm"
                                        style={{ background: cat.color }}
                                      >
                                        {initials}
                                      </div>

                                      {/* Info */}
                                      <div className="flex-1 min-w-0">
                                        <div className="font-black text-[14px] text-[#1A1A2E] truncate tracking-tight">
                                          {identity.fullName}
                                        </div>
                                        <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest opacity-60">{hoursSince}h ago</div>
                                      </div>

                                      {/* Severity Chip */}
                                      <div
                                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest border border-transparent"
                                        style={{ background: severityStyle.bg, color: severityStyle.text }}
                                      >
                                        <span
                                          className="w-1 h-1 rounded-full animate-pulse"
                                          style={{ background: severityStyle.dot }}
                                        />
                                        {severity}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}

                      {/* Unclassified / Drifting Group */}
                      {frictionGroups.unclassified.length > 0 && (
                        <div className="rounded-[20px] border border-slate-100 overflow-hidden shadow-sm">
                          <div className="flex items-center gap-3 px-5 py-4 bg-slate-50/50">
                            <span className="text-xl">🟡</span>
                            <span className="text-[11px] font-black uppercase tracking-widest text-slate-400">
                              Drifting / Neutral Signals
                            </span>
                            <span className="text-[10px] font-black text-slate-300 ml-auto">
                              {frictionGroups.unclassified.length} learners
                            </span>
                          </div>
                          <div className="divide-y divide-slate-50 bg-white">
                            {frictionGroups.unclassified.map((learner) => {
                              const identity = {
                                fullName: learner.fullName || learnerDirectory.get(learner.userId)?.fullName || 'Anonymous Learner',
                                email: learner.email || learnerDirectory.get(learner.userId)?.email
                              };
                              const hoursSince = Math.round(
                                (Date.now() - new Date(learner.createdAt).getTime()) / (1000 * 60 * 60)
                              );
                              const isActive = selectedLearnerId === learner.userId;
                              const initials = identity.fullName
                                .split(' ').filter(Boolean).slice(0, 2)
                                .map(w => w[0].toUpperCase()).join('');
                              const key = (learner.derivedStatus ?? 'unknown') as keyof typeof statusMeta;
                              const meta = statusMeta[key];

                              return (
                                <div
                                  key={learner.userId}
                                  onClick={() => setSelectedLearnerId(isActive ? null : learner.userId)}
                                  className={`flex items-center gap-4 px-5 py-4 cursor-pointer transition-all hover:bg-slate-50/50 ${isActive ? 'bg-[#006BFF]/5 border-l-4 border-[#006BFF]' : ''
                                    }`}
                                >
                                  <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-[11px] font-black text-slate-400 shrink-0">
                                    {initials}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="font-black text-[14px] text-[#1A1A2E] truncate tracking-tight">{identity.fullName}</div>
                                    <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest opacity-60">{hoursSince}h ago</div>
                                  </div>
                                  <span className={`text-[9px] font-black px-2.5 py-1.5 rounded-lg border uppercase tracking-widest ${meta?.badgeClass ?? ''}`}>
                                    {meta?.label ?? 'UNKNOWN'}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                  ) : filteredAlerts.length === 0 ? (
                    <div className="py-20 text-center bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center animate-in fade-in duration-500">
                      <div className="text-6xl mb-4">✅</div>
                      <h3 className="text-xl font-bold text-slate-800">All learners engaged!</h3>
                      <p className="text-slate-500 text-sm mt-1 max-w-[280px]">No alerts found for the current filter. Everything looks steady.</p>
                      {activeAlertFilter !== 'all' && (
                        <Button
                          variant="outline"
                          className="mt-6 border-blue-200 text-blue-600 hover:bg-blue-50"
                          onClick={() => setActiveAlertFilter('all')}
                        >
                          Clear Active Filter
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-4 pb-20">
                      {filteredAlerts.map((learner) => {
                        const directoryIdentity = learnerDirectory.get(learner.userId);
                        const identity = {
                          fullName: learner.fullName || directoryIdentity?.fullName || 'Anonymous Learner',
                          email: learner.email || directoryIdentity?.email
                        };
                        const key = (learner.derivedStatus ?? 'unknown') as keyof typeof statusMeta;
                        const meta = statusMeta[key];
                        const isActive = selectedLearnerId === learner.userId;

                        // Signal Text Mapping
                        let signalText = "Needs support";
                        if (key === 'engaged') signalText = "On track";
                        else if (key === 'attention_drift') signalText = "Drifting";
                        else if (key === 'content_friction') signalText = "Stuck on content";

                        let priorityStyles = {
                          border: '1px solid #E2E8F0',
                          bg: 'white',
                          shadow: 'none',
                          pulse: false,
                          pillClass: 'bg-slate-100 text-slate-600 border-slate-200'
                        };

                        if (key === 'content_friction') {
                          priorityStyles = {
                            border: '1px solid #FCA5A5',
                            bg: '#FEF2F2',
                            shadow: '0 4px 6px -1px rgba(220, 38, 38, 0.1)',
                            pulse: true,
                            pillClass: 'bg-red-100 text-red-700 border-red-200'
                          };
                        } else if (key === 'attention_drift') {
                          priorityStyles = {
                            border: '1px solid #FDBA74',
                            bg: '#FFF7ED',
                            shadow: 'none',
                            pulse: false,
                            pillClass: 'bg-orange-100 text-orange-700 border-orange-200'
                          };
                        } else if (key === 'engaged') {
                          priorityStyles = {
                            border: '1px solid #E2E8F0',
                            bg: 'white',
                            shadow: 'none',
                            pulse: false,
                            pillClass: 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          };
                        } else if (isActive) {
                          priorityStyles = {
                            border: '1px solid #3B82F6',
                            bg: '#EFF6FF',
                            shadow: '0 4px 6px -1px rgba(59, 130, 246, 0.1)',
                            pulse: false,
                            pillClass: 'bg-blue-100 text-blue-700 border-blue-200'
                          };
                        }

                        // Relative time helper
                        const timeDiff = Math.floor((new Date().getTime() - new Date(learner.createdAt).getTime()) / 60000);
                        const timeString = timeDiff < 1 ? 'Just now' : timeDiff < 60 ? `${timeDiff}m ago` : `${Math.floor(timeDiff / 60)}h ago`;

                        // Avatar Gradient
                        const avatarGradients = [
                          'linear-gradient(135deg, #FF6B6B, #FF8E53)',
                          'linear-gradient(135deg, #4ECDC4, #44A08D)',
                          'linear-gradient(135deg, #6C5CE7, #A29BFE)',
                          'linear-gradient(135deg, #FFA07A, #FFD93D)'
                        ];
                        const avatarBg = avatarGradients[Math.abs(learner.userId.split('').reduce((a, b) => a + b.charCodeAt(0), 0)) % avatarGradients.length];

                        return (
                          <motion.div
                            key={learner.userId}
                            initial={{ x: -20, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            whileHover={{ scale: 1.01 }}
                            className={`relative flex items-center p-3 rounded-xl border transition-all cursor-pointer group/alert
                              ${isActive ? 'ring-1 ring-blue-500' : ''}
                            `}
                            style={{
                              backgroundColor: priorityStyles.bg,
                              borderColor: isActive ? '#3B82F6' : priorityStyles.border.split(' ')[2] || '#E2E8F0',
                              boxShadow: priorityStyles.shadow
                            }}
                            onClick={() => setSelectedLearnerId(learner.userId)}
                          >
                            {/* Checkbox */}
                            <div className="mr-3 flex items-center">
                              <Checkbox
                                checked={identity?.email ? alertSelection.selectedEmails.has(identity.email) : false}
                                onCheckedChange={() => identity?.email && alertSelection.toggleEmailSelection(identity.email)}
                                onClick={(e) => e.stopPropagation()}
                                className={`h-4 w-4 rounded-md border-slate-300 data-[state=checked]:bg-[#3B82F6] data-[state=checked]:border-[#3B82F6]
                                  ${alertSelection.selectedEmails.size > 0 ? 'opacity-100' : 'opacity-0 group-hover/alert:opacity-100'} transition-opacity`}
                              />
                            </div>

                            {/* Avatar */}
                            <div
                              className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-xs shadow-sm ring-1 ring-white shrink-0 mr-3"
                              style={{ background: avatarBg }}
                            >
                              {identity.fullName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                            </div>

                            {/* Main Info */}
                            <div className="flex-1 min-w-0 flex flex-col justify-center">
                              <div className="flex items-center gap-2">
                                <h4 className="font-bold text-slate-800 text-sm truncate leading-none">
                                  {identity.fullName}
                                </h4>
                                <span className="text-[11px] font-medium text-slate-500 leading-none">
                                  {signalText}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 mt-1.5">
                                <span className={`text-[9px] font-extrabold uppercase tracking-wide px-1.5 py-0.5 rounded-[4px] border leading-none ${priorityStyles.pillClass}`}>
                                  {meta.label}
                                </span>
                                <span className="text-[10px] text-slate-400 font-medium leading-none">
                                  {timeString}
                                </span>
                              </div>
                            </div>

                            {/* Action */}
                            {identity?.email && (
                              <div className="ml-2 opacity-0 group-hover/alert:opacity-100 transition-opacity">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-8 w-8 p-0 rounded-full hover:bg-white hover:shadow-sm text-slate-400 hover:text-blue-600"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleOpenEmailModal({ email: identity.email!, fullName: identity.fullName });
                                  }}
                                >
                                  <Mail className="w-4 h-4" />
                                </Button>
                              </div>
                            )}

                            {/* Active Indicator Strip */}
                            {isActive && (
                              <div className="absolute left-0 top-3 bottom-3 w-1 bg-blue-500 rounded-r-full" />
                            )}
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT PANEL: LEARNER DETAIL (40%) */}
              <div className="lg:col-span-4 lg:sticky lg:top-24 h-fit">
                <Card className="border-2 border-slate-100 bg-white text-[#1A202C] shadow-xl rounded-3xl overflow-hidden flex flex-col">
                  <CardHeader className="bg-slate-50/50 border-b border-slate-100 p-6">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-1">Learner Detail</p>
                        <h3 className="text-2xl font-black text-slate-800 tracking-tight leading-tight">
                          {selectedIdentity?.fullName ?? 'Select Learner'}
                        </h3>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        {selectedLearnerId && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-full hover:bg-slate-200"
                            onClick={() => setSelectedLearnerId(null)}
                          >
                            <X className="w-4 h-4 text-slate-500" />
                          </Button>
                        )}
                        {selectedLearner && (
                          <Badge
                            variant="secondary"
                            className={`${statusMeta[(selectedLearner.derivedStatus ?? 'unknown') as keyof typeof statusMeta].badgeClass} border font-black text-[10px] px-2.5 py-1`}
                          >
                            {statusMeta[(selectedLearner.derivedStatus ?? 'unknown') as keyof typeof statusMeta].label}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="p-6 space-y-8">
                    {!selectedLearnerId ? (
                      <div className="flex flex-col items-center justify-center py-24 text-center animate-in fade-in zoom-in duration-500">
                        <div className="w-20 h-20 rounded-full bg-slate-50 border-2 border-dashed border-slate-200 flex items-center justify-center mb-6">
                          <Users className="w-10 h-10 text-slate-300" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-800">No profile selected</h3>
                        <p className="text-sm text-slate-500 max-w-[220px] mx-auto mt-2 leading-relaxed">
                          Click any alert on the left to analyze learner engagement and activity patterns.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-8">

                        {/* FRICTION RADAR CHIP — show why this learner is struggling */}
                        {selectedLearner?.analysis && selectedLearner.analysis.dominantStruggle !== 'None' && (() => {
                          const a = selectedLearner.analysis!;
                          const catMeta: Record<string, { icon: string; color: string; bg: string; border: string }> = {
                            'No Understanding': { icon: '❓', color: '#7C3AED', bg: '#F5F3FF', border: '#C4B5FD' },
                            'No Interest': { icon: '😴', color: '#DC2626', bg: '#FEF2F2', border: '#FCA5A5' },
                            'Not Engaging': { icon: '😒', color: '#D97706', bg: '#FFFBEB', border: '#FCD34D' },
                            'No Time': { icon: '⏰', color: '#2563EB', bg: '#EFF6FF', border: '#93C5FD' },
                          };
                          const cm = catMeta[a.dominantStruggle] ?? { icon: '📡', color: '#6B7280', bg: '#F9FAFB', border: '#E5E7EB' };
                          const sevColor = { High: '#DC2626', Medium: '#D97706', Low: '#16A34A' }[a.severity];
                          return (
                            <div
                              className="rounded-2xl border p-4 space-y-2"
                              style={{ background: cm.bg, borderColor: cm.border }}
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <span className="text-lg">{cm.icon}</span>
                                  <span className="text-[13px] font-black uppercase tracking-wider" style={{ color: cm.color }}>
                                    {a.dominantStruggle}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5 text-[11px] font-black uppercase" style={{ color: sevColor }}>
                                  <span className="w-2 h-2 rounded-full" style={{ background: sevColor }} />
                                  {a.severity}
                                </div>
                              </div>
                              <p className="text-[12px] text-slate-600 leading-relaxed">{a.explanation}</p>
                              {a.signals.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 pt-1">
                                  {a.signals.slice(0, 3).map((s, i) => (
                                    <span key={i} className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/70 border" style={{ borderColor: cm.border, color: cm.color }}>
                                      {s}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        {/* TIMELINE */}
                        <div>
                          <p className="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-6 flex items-center gap-2">
                            <Activity className="w-3.5 h-3.5" /> Activity Timeline
                          </p>
                          <div className="max-h-[400px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
                            {historyLoading || historyFetching ? (
                              <div className="space-y-4">
                                {[0, 1, 2].map(i => <Skeleton key={i} className="h-20 w-full rounded-2xl bg-slate-50" />)}
                              </div>
                            ) : sortedHistoryEvents.length === 0 ? (
                              <div className="bg-slate-50 rounded-2xl p-8 text-center border-2 border-dashed border-slate-200">
                                <p className="text-sm text-slate-500 font-medium">No history recorded yet.</p>
                              </div>
                            ) : (
                              <div className="relative pl-6 space-y-8 before:absolute before:left-[11px] before:top-2 before:bottom-0 before:w-0.5 before:bg-slate-100">
                                {sortedHistoryEvents.map((event, index) => {
                                  const meta = statusMeta[(event.derivedStatus ?? 'unknown') as keyof typeof statusMeta];
                                  const eventLabel = formatEventLabel(event.eventType);
                                  const reasonLabel = formatStatusReason(event.statusReason);
                                  return (
                                    <div key={event.eventId ?? index} className="relative">
                                      <div
                                        className={`absolute -left-[27px] top-1.5 h-4 w-4 rounded-full border-4 border-white shadow-sm z-10`}
                                        style={{ backgroundColor: meta.accentColor }}
                                      ></div>
                                      <div className="space-y-1">
                                        <div className="flex items-center justify-between">
                                          <span className="text-[11px] font-bold text-slate-400">{formatTimestamp(event.createdAt)}</span>
                                          <span className={`text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded border ${meta.badgeClass} border-transparent`}>
                                            {meta.label}
                                          </span>
                                        </div>
                                        <h4 className="text-[14px] font-black text-slate-800 leading-tight">{eventLabel}</h4>
                                        {reasonLabel && <p className="text-[12px] text-slate-500 italic font-medium">"{reasonLabel}"</p>}
                                        <div className="flex items-center gap-2 pt-1">
                                          <span className="text-[10px] font-black text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                                            {(() => {
                                              const topicMeta = event.topicId ? topicTitleLookup.get(event.topicId) : null;
                                              return topicMeta ? topicMeta.moduleName ?? `Module ${topicMeta.moduleNo}` : `Module ${event.moduleNo ?? 'n/a'}`;
                                            })()}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>


                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </section>
            </div>
          )}

          {selectedFormat === 'workshop' && (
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

          {selectedFormat !== 'workshop' && (
            <div className="animate-in fade-in duration-500 flex flex-col gap-8">
          {/* Chatbot Interaction Stats Section */}
          <section id="chatbot-stats" className="mt-0 space-y-4">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.3em] text-[#718096]">Chatbot Analytics</p>
              <h2 className="text-xl font-semibold text-[#1A202C]">Learner Chatbot Interactions</h2>
              <p className="text-xs text-[#718096]">
                Track how learners use the AI chatbot and analyze their question patterns.
              </p>
            </div>
            {/* Cohort Overview */}
            <ChatbotOverviewCard
              courseId={selectedCourseId || ''}
              cohortId={selectedCohortId}
              headers={headers}
            />

            {/* Individual Learner Stats */}
            <PerLearnerStatsCard
              courseId={selectedCourseId || ''}
              cohortId={selectedCohortId}
              headers={headers}
            />
          </section>

          {/* Persistent AI Copilot Button - Anchored horizontally to white surface, fixed to viewport bottom */}
          {
            !isAssistantSheetOpen && (
              <div className="fixed inset-x-0 bottom-6 z-50 pointer-events-none">
                <div className="mx-auto max-w-[96%] px-6 sm:px-10 flex justify-end">
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="pointer-events-auto"
                  >
                    <motion.div
                      animate={{
                        boxShadow: [
                          "0 0 0 0px rgba(16, 185, 129, 0)",
                          "0 0 0 10px rgba(16, 185, 129, 0.2)",
                          "0 0 0 0px rgba(16, 185, 129, 0)"
                        ]
                      }}
                      transition={{
                        duration: 2,
                        repeat: Infinity,
                        ease: "easeInOut"
                      }}
                      className="rounded-full"
                    >
                      <Button
                        onClick={() => setIsAssistantSheetOpen(true)}
                        className="h-12 px-6 rounded-full bg-[#2D3748] hover:bg-[#1A202C] text-white shadow-xl flex items-center gap-2 group transition-all hover:scale-105 active:scale-95"
                      >
                        <Sparkles className="w-4 h-4 group-hover:rotate-12 transition-transform" />
                        <span className="font-semibold tracking-tight text-sm">AI Copilot</span>
                      </Button>
                    </motion.div>
                  </motion.div>
                </div>
              </div>
            )
          }

          {/* AI Copilot Side Panel (Sheet) */}
          <Sheet open={isAssistantSheetOpen} onOpenChange={setIsAssistantSheetOpen}>
            <SheetContent side="right" className="w-full sm:max-w-[400px] md:max-w-[450px] p-0 border-l border-slate-200 bg-white flex flex-col">
              <SheetHeader className="p-6 border-b border-slate-200">
                <div className="flex items-center gap-2 text-emerald-600 mb-1">
                  <Sparkles className="w-4 h-4" />
                  <p className="text-[10px] uppercase tracking-[0.3em] font-bold">AI Copilot</p>
                </div>
                <SheetTitle className="text-xl font-bold text-slate-900">Classroom Analyst</SheetTitle>
              </SheetHeader>

              {/* Quick Suggestions */}
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200">
                <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold mb-3">Quick Suggestions</p>
                <div className="flex flex-col gap-2">
                  {QUICK_PROMPTS.map((prompt, i) => (
                    <button
                      key={i}
                      onClick={() => performAssistantQuery(prompt)}
                      className="text-left text-sm p-3 rounded-xl border-2 border-emerald-100 bg-white hover:border-emerald-500 hover:bg-emerald-50/50 transition-all text-slate-700 hover:text-emerald-700 font-medium shadow-sm"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>

              <div
                ref={assistantChatRef}
                className="flex-1 overflow-y-auto p-6 space-y-4"
              >
                {assistantMessages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center space-y-4 opacity-60">
                    <div className="p-4 rounded-full bg-slate-100">
                      <MessageSquare className="w-8 h-8 text-slate-400" />
                    </div>
                    <p className="text-sm text-slate-500 max-w-[200px]">
                      Ask about enrollments, stuck learners, or classroom engagement.
                    </p>
                  </div>
                ) : (
                  assistantMessages.map((message, idx) => (
                    <div
                      key={message.id}
                      ref={idx === assistantMessages.length - 1 ? lastMessageRef : null}
                      className={`flex flex-col ${message.role === 'assistant' ? 'items-start' : 'items-end'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${message.role === 'assistant'
                          ? 'bg-slate-100 text-slate-900 rounded-tl-none'
                          : 'bg-emerald-600 text-white rounded-tr-none shadow-md shadow-emerald-600/20'
                          }`}
                      >
                        <p className="text-[9px] uppercase tracking-wider opacity-60 font-bold mb-1">
                          {message.role === 'assistant' ? 'Copilot' : 'You'}
                        </p>
                        <div className="leading-relaxed assistant-markdown">
                          {message.role === 'assistant' ? (
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                              {message.content}
                            </ReactMarkdown>
                          ) : (
                            message.content
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
                {assistantLoading && (
                  <div className="flex items-start">
                    <div className="bg-slate-100 text-slate-900 rounded-2xl rounded-tl-none px-4 py-3 text-sm flex items-center gap-2">
                      <Loader2 className="w-3 h-3 animate-spin opacity-60" />
                      <span className="text-xs font-medium opacity-60">Analysing classroom data...</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-[#EDF2F7] bg-white">
                <form onSubmit={handleAssistantSubmit} className="flex flex-row flex-nowrap items-center gap-2">
                  <Input
                    value={assistantInput}
                    onChange={(event) => setAssistantInput(event.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAssistantSubmit(e as any);
                      }
                    }}
                    placeholder="Ask about learners..."
                    disabled={!selectedCourseId}
                    className="flex-1 border-[#E2E8F0] focus:border-[#2D3748] bg-white text-[#1A202C] placeholder:text-[#A0AEC0] rounded-xl h-11"
                  />
                  <Button
                    type="submit"
                    disabled={!selectedCourseId || assistantLoading || !assistantInput.trim()}
                    className="bg-[#2D3748] text-white hover:bg-[#1A202C] shadow-sm rounded-xl px-4 h-11 shrink-0 font-bold whitespace-nowrap"
                  >
                    {assistantLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Ask'}
                  </Button>
                </form>
              </div>
            </SheetContent>
          </Sheet>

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
          )}
        </div>
      </div>
    </SiteLayout>
  );
}

