import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import {
  BookOpen,
  Video,
  ClipboardList,
  Mail,
  Phone,
  Calendar,
  Pencil,
  Check,
  X,
  AlertCircle,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  Monitor,
  LayoutDashboard,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { useTutorDashboard, type TutorCourse } from '@/contexts/TutorDashboardContext';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface TutorSubProfile {
  tutorId: string | null;
  displayName: string | null;
  bio: string | null;
  profileCreatedAt: string | null;
}

interface ProfileData {
  userId: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: string;
  accountCreatedAt: string;
  tutor: TutorSubProfile;
}

interface WorkshopSession {
  scheduledAt: string;
  durationMinutes?: number;
}

interface Workshop {
  workshopId: string;
  maxSeats?: number | null;
  offering?: {
    title?: string;
    isActive?: boolean;
    description?: string | null;
  } | null;
  workshopSessions?: WorkshopSession[];
}

interface Submission {
  submissionId: string;
  courseName: string;
  category?: string;
  status: string;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const AVATAR_COLORS = ['#006BFF', '#7C3AED', '#059669', '#DC2626', '#D97706'];

function getAvatarColor(name: string): string {
  return AVATAR_COLORS[(name.charCodeAt(0) ?? 0) % AVATAR_COLORS.length];
}

function getInitials(name: string): string {
  return (name || 'T')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatMemberSince(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
  });
}

function getNextSession(sessions: WorkshopSession[] = []): string | null {
  const now = new Date();
  const future = sessions
    .filter((s) => new Date(s.scheduledAt) > now)
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  return future[0]?.scheduledAt ?? null;
}

function getStatusBadge(status: string): { label: string; className: string } {
  const map: Record<string, { label: string; className: string }> = {
    accepted: { label: 'Accepted', className: 'bg-green-100 text-green-700 ring-1 ring-green-200' },
    pending_review: { label: 'Pending Review', className: 'bg-amber-100 text-amber-700 ring-1 ring-amber-200' },
    draft: { label: 'Draft', className: 'bg-slate-100 text-slate-500 ring-1 ring-slate-200' },
    rejected: { label: 'Rejected', className: 'bg-red-100 text-red-600 ring-1 ring-red-200' },
  };
  return map[status] ?? { label: status, className: 'bg-slate-100 text-slate-500 ring-1 ring-slate-200' };
}

// ---------------------------------------------------------------------------
// Small reusable sub-components
// ---------------------------------------------------------------------------

function SectionError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5">
      <AlertCircle className="h-4 w-4 shrink-0 text-amber-500" />
      <span className="flex-1 text-xs text-amber-700">{message}</span>
      <button
        onClick={onRetry}
        className="flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-50 transition-colors"
      >
        <RefreshCw className="h-3 w-3" /> Retry
      </button>
    </div>
  );
}

function SkeletonRow() {
  return <div className="h-10 w-full animate-pulse rounded-lg bg-slate-100 my-1.5" />;
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-2 text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">
      {children}
    </p>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export default function TutorProfilePageContent() {
  const { session, courses, coursesLoading, headers } = useTutorDashboard();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [isEditing, setIsEditing] = useState(false);
  const [draftDisplayName, setDraftDisplayName] = useState('');
  const [draftBio, setDraftBio] = useState('');
  const [selectedCourse, setSelectedCourse] = useState<TutorCourse | null>(null);

  // --- Query: Profile identity ---
  const { data: profileResponse } = useQuery<{ profile: ProfileData }>({
    queryKey: ['tutor-profile'],
    enabled: Boolean(headers),
    staleTime: 60_000,
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/tutors/me/profile', undefined, { headers });
      return res.json();
    },
  });

  // --- Query: Workshops ---
  const {
    data: workshopResponse,
    isLoading: workshopsLoading,
    isError: workshopsError,
    refetch: refetchWorkshops,
  } = useQuery<{ workshops: Workshop[] }>({
    queryKey: ['tutor-workshops-profile'],
    enabled: Boolean(headers),
    staleTime: 60_000,
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/workshops', undefined, { headers });
      return res.json();
    },
  });

  // --- Query: Course Proposals ---
  const {
    data: submissionsResponse,
    isLoading: submissionsLoading,
    isError: submissionsError,
    refetch: refetchSubmissions,
  } = useQuery<{ submissions: Submission[] }>({
    queryKey: ['tutor-submissions-profile'],
    enabled: Boolean(headers),
    staleTime: 60_000,
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/course-submissions/me', undefined, { headers });
      return res.json();
    },
  });

  // --- Mutation: Save profile edits ---
  const updateMutation = useMutation({
    mutationFn: async (data: { displayName?: string; bio?: string | null }) => {
      const res = await apiRequest('PATCH', '/api/tutors/me/profile', data, { headers });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as { message?: string }).message ?? 'Failed to update profile');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tutor-profile'] });
      setIsEditing(false);
      toast({ title: 'Profile updated', description: 'Your changes have been saved.' });
    },
    onError: (err: Error) => {
      toast({ variant: 'destructive', title: 'Update failed', description: err.message });
    },
  });

  // --- Derived values ---
  const profile = profileResponse?.profile;
  const displayName =
    profile?.tutor?.displayName ?? profile?.fullName ?? session?.displayName ?? session?.fullName ?? 'Tutor';
  const initials = getInitials(displayName);
  const avatarColor = getAvatarColor(displayName);

  const workshops: Workshop[] = workshopResponse?.workshops ?? [];
  const submissions: Submission[] = submissionsResponse?.submissions ?? [];
  const courseList = courses ?? [];

  // --- Edit handlers ---
  function handleEditStart() {
    setDraftDisplayName(displayName);
    setDraftBio(profile?.tutor?.bio ?? '');
    setIsEditing(true);
  }
  function handleEditCancel() { setIsEditing(false); }
  function handleEditSave() {
    const data: { displayName?: string; bio?: string | null } = {};
    const trimmedName = draftDisplayName.trim();
    const trimmedBio = draftBio.trim();
    if (trimmedName && trimmedName !== displayName) data.displayName = trimmedName;
    const currentBio = profile?.tutor?.bio ?? '';
    if (trimmedBio !== currentBio) data.bio = trimmedBio || null;
    if (Object.keys(data).length === 0) { setIsEditing(false); return; }
    updateMutation.mutate(data);
  }

  // ---------------------------------------------------------------------------
  // Render — Layout C: fixed viewport, no page scroll
  // ---------------------------------------------------------------------------
  return (
    <div className="absolute inset-0 overflow-hidden flex flex-col bg-[#F8FAFF] p-4 gap-3">

      {/* ====================================================================
          TOP: HERO CARD — fixed height, always fully visible
      ==================================================================== */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="flex-none w-full overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm px-5 py-4"
      >
        {/* Row 1: Avatar + Name + Role + Edit */}
        <div className="flex items-center gap-4">

          {/* Avatar */}
          <div
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-lg font-black text-white shadow-md transition-opacity duration-200 ${isEditing ? 'opacity-30' : ''}`}
            style={{ background: `linear-gradient(135deg, ${avatarColor}, ${avatarColor}bb)` }}
          >
            {initials}
          </div>

          {/* Name + role */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {isEditing ? (
                <input
                  value={draftDisplayName}
                  onChange={(e) => setDraftDisplayName(e.target.value)}
                  maxLength={50}
                  autoFocus
                  className="rounded-xl border-2 border-[#006BFF]/40 bg-blue-50 px-3 py-1.5 text-lg font-black text-slate-900 outline-none ring-2 ring-[#006BFF]/30 shadow-[0_0_12px_rgba(0,107,255,0.15)] max-w-xs"
                  placeholder="Display name"
                />
              ) : (
                <h1 className="text-xl font-black text-slate-900 tracking-tight truncate">
                  {displayName}
                </h1>
              )}
              <span className={`inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-[#006BFF] ring-1 ring-[#006BFF]/20 transition-opacity duration-200 ${isEditing ? 'opacity-30' : ''}`}>
                {profile?.role === 'admin' ? 'Admin' : 'Tutor'}
              </span>
            </div>
            {/* Full name — shown below with label when different from display name */}
            {!isEditing && profile?.fullName && profile.fullName !== displayName && (
              <p className="mt-0.5 text-xs text-slate-400">
                Full name: <span className="font-medium text-slate-500">{profile.fullName}</span>
              </p>
            )}
          </div>

          {/* Edit / Save / Cancel */}
          <div className="shrink-0">
            {isEditing ? (
              <div className="flex gap-2">
                <button
                  onClick={handleEditSave}
                  disabled={updateMutation.isPending}
                  className="flex items-center gap-1.5 rounded-xl bg-[#006BFF] px-3 py-2 text-xs font-black uppercase tracking-widest text-white shadow-sm hover:bg-[#0052CC] disabled:opacity-50 transition-colors"
                >
                  <Check className="h-3.5 w-3.5" />
                  {updateMutation.isPending ? 'Saving…' : 'Save'}
                </button>
                <button
                  onClick={handleEditCancel}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black uppercase tracking-widest text-slate-500 hover:bg-slate-50 transition-colors"
                >
                  <X className="h-3.5 w-3.5" /> Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={handleEditStart}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-all"
              >
                <Pencil className="h-3.5 w-3.5" /> Edit Profile
              </button>
            )}
          </div>
        </div>

        {/* Row 2: Detail fields — dimmed when editing (non-editable) */}
        <div className={`mt-3 border-t border-slate-100 pt-3 flex flex-wrap gap-x-6 gap-y-2 transition-opacity duration-200 ${isEditing ? 'opacity-30 pointer-events-none' : ''}`}>
          {/* Email */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50">
              <Mail className="h-4 w-4 text-[#006BFF]" />
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">Email</p>
              <p className="text-sm font-medium text-slate-700 truncate">{profile?.email ?? session?.email ?? '—'}</p>
            </div>
          </div>

          {/* Phone — only if set */}
          {profile?.phone && (
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-green-50">
                <Phone className="h-4 w-4 text-green-600" />
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">Phone</p>
                <p className="text-sm font-medium text-slate-700">{profile.phone}</p>
              </div>
            </div>
          )}

          {/* Member Since */}
          {profile?.tutor?.profileCreatedAt && (
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50">
                <Calendar className="h-4 w-4 text-amber-600" />
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">Member Since</p>
                <p className="text-sm font-medium text-slate-700">{formatMemberSince(profile.tutor.profileCreatedAt)}</p>
              </div>
            </div>
          )}
        </div>

        {/* Bio — labeled clearly */}
        <div className="mt-3 overflow-hidden border-t border-slate-100 pt-3">
          <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-400">Bio</p>
          {isEditing ? (
            <div>
              <textarea
                value={draftBio}
                onChange={(e) => setDraftBio(e.target.value)}
                maxLength={500}
                rows={2}
                placeholder="Write a short bio to introduce yourself to learners…"
                className="w-full resize-none rounded-xl border-2 border-[#006BFF]/30 bg-blue-50/50 px-3 py-2 text-sm text-slate-700 outline-none ring-2 ring-[#006BFF]/20 shadow-[0_0_12px_rgba(0,107,255,0.1)] transition-all"
              />
              <p className="mt-0.5 text-right text-[10px] text-slate-400">{draftBio.length} / 500</p>
            </div>
          ) : profile?.tutor?.bio ? (
            <p className="line-clamp-2 text-sm leading-relaxed text-slate-600">{profile.tutor.bio}</p>
          ) : (
            <p className="text-sm italic text-slate-400">
              No bio added yet.{' '}
              <button onClick={handleEditStart} className="text-[#006BFF] hover:underline not-italic font-medium">
                Add your bio
              </button>
            </p>
          )}
        </div>

        {/* Stat strip — dimmed when editing (non-editable) */}
        <div className={`mt-3 flex flex-wrap gap-2.5 transition-opacity duration-200 ${isEditing ? 'opacity-30 pointer-events-none' : ''}`}>
          {[
            { icon: BookOpen, count: courseList.length, label: 'Courses', loading: coursesLoading, color: 'text-[#006BFF]', bg: 'bg-blue-50' },
            { icon: Video, count: workshops.length, label: 'Workshops', loading: workshopsLoading, color: 'text-indigo-600', bg: 'bg-indigo-50' },
            { icon: ClipboardList, count: submissions.length, label: 'Proposals', loading: submissionsLoading, color: 'text-violet-600', bg: 'bg-violet-50' },
          ].map(({ icon: Icon, count, label, loading, color, bg }) => (
            <div key={label} className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
              <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${bg}`}>
                <Icon className={`h-3.5 w-3.5 ${color}`} />
              </div>
              {loading ? (
                <div className="h-4 w-12 animate-pulse rounded bg-slate-200" />
              ) : (
                <span>
                  <span className={`text-base font-black ${color}`}>{count}</span>
                  <span className="ml-1 text-xs text-slate-400">
                    {count === 1 ? label.replace(/s$/, '') : label}
                  </span>
                </span>
              )}
            </div>
          ))}
        </div>
      </motion.div>

      {/* ====================================================================
          BOTTOM: Two-column split — fills all remaining height
      ==================================================================== */}
      <div className="flex-1 min-h-0 min-w-0 flex gap-3 overflow-hidden">

        {/* ---- LEFT COLUMN: Courses + Workshops ---- */}
        <motion.div
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.25, delay: 0.07 }}
          className="flex-1 min-h-0 min-w-0 overflow-y-auto custom-scrollbar rounded-2xl border border-slate-100 bg-white shadow-sm"
        >
          {/* Sticky section header */}
          <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm px-5 pt-4 pb-2 border-b border-slate-100">
            <SectionLabel>My Courses & Workshops</SectionLabel>
          </div>

          <div className="px-5 py-3 space-y-4">

            {/* MY COURSES list */}
            <div>
              <SectionLabel>My Courses</SectionLabel>
              {coursesLoading ? (
                <><SkeletonRow /><SkeletonRow /><SkeletonRow /></>
              ) : courseList.length === 0 ? (
                <div className="flex items-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-4">
                  <BookOpen className="h-5 w-5 text-slate-300" />
                  <p className="text-sm text-slate-400">No courses assigned yet.</p>
                </div>
              ) : (
                <div className="space-y-1">
                  {courseList.map((course) => {
                    const color = getAvatarColor(course.title);
                    const initial = (course.title[0] ?? 'C').toUpperCase();
                    return (
                      <button
                        key={course.courseId}
                        onClick={() => setSelectedCourse(course)}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-slate-50 transition-colors group"
                      >
                        <div
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-black text-white"
                          style={{ backgroundColor: color }}
                        >
                          {initial}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-800">{course.title}</p>
                          <p className="truncate text-[11px] text-slate-400">
                            {course.description?.trim() || 'No description available'}
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#006BFF]">
                          {course.role ?? 'Instructor'}
                        </span>
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-300 group-hover:text-slate-500 transition-colors" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Divider */}
            <div className="border-t border-dashed border-slate-100" />

            {/* MY WORKSHOPS list */}
            <div>
              <SectionLabel>My Workshops</SectionLabel>
              {workshopsError ? (
                <SectionError message="Could not load workshops." onRetry={refetchWorkshops} />
              ) : workshopsLoading ? (
                <><SkeletonRow /><SkeletonRow /></>
              ) : workshops.length === 0 ? (
                <div className="flex items-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-4">
                  <Video className="h-5 w-5 text-slate-300" />
                  <p className="text-sm text-slate-400">No workshops created yet.</p>
                </div>
              ) : (
                <div className="space-y-1">
                  {workshops.map((ws) => {
                    const nextSession = getNextSession(ws.workshopSessions);
                    const isOpen = ws.offering?.isActive ?? false;
                    const title = ws.offering?.title ?? 'Untitled Workshop';
                    return (
                      <button
                        key={ws.workshopId}
                        onClick={() => setLocation(`/tutors/workshops/${ws.workshopId}`)}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-slate-50 transition-colors"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50">
                          <Video className="h-3.5 w-3.5 text-indigo-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-800">{title}</p>
                          <p className="text-[11px] text-slate-400">
                            {nextSession ? `Next: ${formatDate(nextSession)}` : 'No scheduled session'}
                          </p>
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                            isOpen
                              ? 'bg-green-50 text-green-700 ring-1 ring-green-200'
                              : 'bg-slate-100 text-slate-500 ring-1 ring-slate-200'
                          }`}
                        >
                          {isOpen ? 'Open' : 'Closed'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

          </div>
        </motion.div>

        {/* ---- RIGHT COLUMN: Proposals ---- */}
        <motion.div
          initial={{ opacity: 0, x: 8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.25, delay: 0.12 }}
          className="flex-1 min-h-0 min-w-0 overflow-y-auto custom-scrollbar rounded-2xl border border-slate-100 bg-white shadow-sm"
        >
          {/* Sticky header */}
          <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm px-5 pt-4 pb-2 border-b border-slate-100 flex items-center justify-between">
            <SectionLabel>Course Proposals</SectionLabel>
            <button
              onClick={() => setLocation('/tutors/submit-course')}
              className="flex items-center gap-1 text-[10px] font-semibold text-[#006BFF] hover:underline"
            >
              View all <ExternalLink className="h-3 w-3" />
            </button>
          </div>

          <div className="px-5 py-3">
            {submissionsError ? (
              <SectionError message="Could not load proposals." onRetry={refetchSubmissions} />
            ) : submissionsLoading ? (
              <><SkeletonRow /><SkeletonRow /><SkeletonRow /><SkeletonRow /></>
            ) : submissions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <ClipboardList className="mb-2 h-8 w-8 text-slate-300" />
                <p className="text-sm text-slate-400">No proposals submitted yet.</p>
                <button
                  onClick={() => setLocation('/tutors/submit-course')}
                  className="mt-3 flex items-center gap-1 text-xs font-semibold text-[#006BFF] hover:underline"
                >
                  Submit your first course <ChevronRight className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {submissions.map((sub) => {
                  const badge = getStatusBadge(sub.status);
                  return (
                    <div key={sub.submissionId} className="flex items-center gap-3 py-2.5 first:pt-0">
                      <div className="flex-1 min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">{sub.courseName}</p>
                        {sub.category && (
                          <p className="text-[11px] text-slate-400">{sub.category}</p>
                        )}
                      </div>
                      <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${badge.className}`}>
                        {badge.label}
                      </span>
                      <span className="hidden shrink-0 text-[11px] text-slate-400 sm:block whitespace-nowrap">
                        {formatDate(sub.createdAt)}
                      </span>
                    </div>
                  );
                })}
                <div className="pt-3">
                  <button
                    onClick={() => setLocation('/tutors/submit-course')}
                    className="flex items-center gap-1 text-xs font-semibold text-[#006BFF] hover:underline"
                  >
                    View all proposals <ChevronRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>

      </div>

      {/* ====================================================================
          COURSE DETAIL DIALOG — unchanged
      ==================================================================== */}
      <Dialog open={Boolean(selectedCourse)} onOpenChange={(open) => { if (!open) setSelectedCourse(null); }}>
        <DialogContent className="max-w-md rounded-2xl border-slate-100 p-0 overflow-hidden">
          {selectedCourse && (() => {
            const color = getAvatarColor(selectedCourse.title);
            const initial = (selectedCourse.title[0] ?? 'C').toUpperCase();
            const roleBadge = selectedCourse.role ?? 'Instructor';
            return (
              <>
                <div className="flex items-center gap-4 border-b border-slate-100 bg-slate-50 px-6 py-5">
                  <div
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-2xl font-black text-white shadow-sm"
                    style={{ backgroundColor: color }}
                  >
                    {initial}
                  </div>
                  <div className="flex-1 min-w-0">
                    <DialogTitle className="truncate text-base font-black text-slate-900">
                      {selectedCourse.title}
                    </DialogTitle>
                    <span className="mt-1 inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-[#006BFF] ring-1 ring-[#006BFF]/20">
                      {roleBadge}
                    </span>
                  </div>
                </div>

                <div className="px-6 py-5 space-y-5">
                  <div>
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-slate-400">About this course</p>
                    <DialogDescription className="text-sm leading-relaxed text-slate-600">
                      {selectedCourse.description?.trim() || 'No description available for this course.'}
                    </DialogDescription>
                  </div>

                  <div className="border-t border-dashed border-slate-100" />

                  <div>
                    <p className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-slate-400">What would you like to do?</p>
                    <div className="flex flex-col gap-2">
                      <button
                        onClick={() => {
                          setSelectedCourse(null);
                          setLocation(`/tutors/command-center?courseId=${selectedCourse.courseId}`);
                        }}
                        className="flex w-full items-center justify-between rounded-xl bg-[#006BFF] px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#0052CC] transition-colors"
                      >
                        <span className="flex items-center gap-2">
                          <LayoutDashboard className="h-4 w-4" />
                          Go to Course Dashboard
                        </span>
                        <ChevronRight className="h-4 w-4 opacity-70" />
                      </button>
                    </div>
                  </div>
                </div>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

    </div>
  );
}
