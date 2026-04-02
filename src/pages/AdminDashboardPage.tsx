import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Users, 
  BookOpen, 
  Activity, 
  Settings, 
  ChevronRight, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Search,
  Filter,
  MoreVertical,
  LogOut,
  LayoutDashboard,
  UserCheck,
  TrendingUp,
  Mail,
  Linkedin,
  MapPin,
  Calendar,
  Briefcase,
  ClipboardList
} from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { readAdminSession, clearStoredSession } from '@/utils/session';
import { useLocation } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { CourseApprovalGrid } from '@/components/content-management/CourseApprovalGrid';

type TutorApplication = {
  applicationId: string;
  fullName: string;
  email: string;
  phone: string | null;
  city: string | null;
  timezone: string | null;
  expertiseArea: string;
  expertiseStreams: string[];
  experienceYears: number | null;
  linkedinUrl: string | null;
  bio: string | null;
  courseTitle: string | null;
  courseDescription: string | null;
  targetAudience: string | null;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
};

const AdminDashboardPage = () => {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const session = readAdminSession();
  const [activeTab, setActiveTab] = useState('Applications');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  // Security Check
  useEffect(() => {
    if (!session) {
      setLocation('/tutors/login');
    }
  }, [session, setLocation]);

  const headers = session?.token ? { 'Authorization': `Bearer ${session.token}` } : {};

  const { data: appsData, isLoading } = useQuery<{ applications: TutorApplication[] }>({
    queryKey: ['admin-tutor-applications'],
    enabled: !!session,
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/admin/tutor-applications', undefined, { headers: headers as Record<string, string> });
      return res.json();
    }
  });

  const approveMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest('POST', `/api/admin/tutor-applications/${id}/approve`, undefined, { headers: headers as Record<string, string> });
      if (!res.ok) throw new Error("Approval failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tutor-applications'] });
      toast({ title: "Success", description: "Tutor approved and notified." });
    },
    onError: (err) => {
      toast({ variant: "destructive", title: "Error", description: err.message });
    }
  });

  const rejectMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest('POST', `/api/admin/tutor-applications/${id}/reject`, undefined, { headers: headers as Record<string, string> });
      if (!res.ok) throw new Error("Rejection failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tutor-applications'] });
      toast({ title: "Updated", description: "Application marked as rejected." });
    },
    onError: (err) => {
      toast({ variant: "destructive", title: "Error", description: err.message });
    }
  });

  const handleLogout = () => {
    clearStoredSession();
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    setLocation('/become-a-tutor');
  };

  const applications = appsData?.applications ?? [];
  const stats = {
    total: applications.length,
    pending: applications.filter(a => a.status === 'pending').length,
    approved: applications.filter(a => a.status === 'approved').length,
    rejected: applications.filter(a => a.status === 'rejected').length
  };

  const filteredApps = applications.filter(a => {
    const matchesStatus = filterStatus === 'all' || a.status === filterStatus;
    const matchesSearch = a.fullName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          a.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          a.expertiseArea.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  if (!session) return null;

  return (
    <div className="flex h-screen bg-[#F8FAFF] text-[#1A1A2E] font-sans overflow-hidden">
      {/* Sidebar */}
      <aside className="w-68 bg-white border-r border-slate-100 flex flex-col pt-10 shadow-[4px_0_24px_rgba(0,0,0,0.02)] z-20">
        <div className="px-8 mb-12">
          <div className="flex items-center gap-3 mb-2 group cursor-pointer">
            <div className="w-9 h-9 bg-[#006BFF] rounded-xl flex items-center justify-center text-white font-black italic shadow-lg shadow-[#006BFF]/20 group-hover:scale-110 transition-transform">O</div>
            <span className="font-black text-2xl tracking-tighter uppercase text-[#1A1A2E]">Ottolearn</span>
          </div>
          <span className="text-[9px] font-black uppercase tracking-[0.4em] text-[#006BFF] opacity-60 px-1">Admin Signal Center</span>
        </div>

        <nav className="flex-1 px-4 space-y-1.5">
          {[
            { name: 'Dashboard', icon: LayoutDashboard },
            { name: 'Applications', icon: ClipboardList },
            { name: 'Course Approval', icon: BookOpen },
            { name: 'Content Management', icon: Activity },
            { name: 'Active Tutors', icon: UserCheck },
            { name: 'Students', icon: Users },
            { name: 'Analytics', icon: TrendingUp },
            { name: 'Settings', icon: Settings },
          ].map((item) => (
            <button
              key={item.name}
              onClick={() => setActiveTab(item.name)}
              className={`w-full flex items-center gap-3 px-5 py-3.5 rounded-2xl font-black text-[13px] uppercase tracking-widest transition-all duration-300 ${
                activeTab === item.name 
                  ? 'bg-[#006BFF] text-white shadow-xl shadow-[#006BFF]/20' 
                  : 'text-slate-400 hover:bg-slate-50 hover:text-[#006BFF]'
              }`}
            >
              <item.icon size={18} className={activeTab === item.name ? 'text-white' : 'opacity-60'} />
              {item.name}
              {item.name === 'Applications' && stats.pending > 0 && (
                <span className={`ml-auto text-[10px] px-2 py-0.5 rounded-full font-black ${
                  activeTab === item.name ? 'bg-white text-[#006BFF]' : 'bg-[#006BFF] text-white'
                }`}>
                  {stats.pending}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="p-6 border-t border-slate-50">
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-5 py-4 rounded-2xl font-black text-[11px] uppercase tracking-[0.2em] text-rose-500 hover:bg-rose-50 transition-all duration-300"
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        {/* Header */}
        <header className="h-24 bg-white/80 backdrop-blur-md border-b border-slate-100 flex items-center justify-between px-10 shrink-0 z-10">
          <h1 className="text-2xl font-black text-[#1A1A2E] tracking-tighter uppercase">{activeTab}</h1>
          <div className="flex items-center gap-6">
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-[#006BFF] transition-colors" size={16} />
              <input 
                type="text" 
                placeholder="Search telemetry..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-12 pr-6 py-2.5 bg-slate-50 border border-slate-100 rounded-2xl text-[13px] font-bold focus:outline-none focus:ring-2 focus:ring-[#006BFF]/20 focus:bg-white w-72 transition-all"
              />
            </div>
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#006BFF] to-blue-700 p-0.5 shadow-lg shadow-blue-500/20">
              <div className="w-full h-full bg-white rounded-[14px] flex items-center justify-center font-black text-[#006BFF] text-lg">
                {session.user.fullName.charAt(0)}
              </div>
            </div>
          </div>
        </header>

        {/* Dashboard Content */}
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          {activeTab === 'Applications' ? (
            <div className="space-y-8">
              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {[
                  { label: 'Total', value: stats.total, icon: ClipboardList, color: '#006BFF', bg: 'bg-blue-50' },
                  { label: 'Pending', value: stats.pending, icon: Clock, color: '#D97706', bg: 'bg-amber-50' },
                  { label: 'Approved', value: stats.approved, icon: CheckCircle2, color: '#059669', bg: 'bg-emerald-50' },
                  { label: 'Rejected', value: stats.rejected, icon: XCircle, color: '#E11D48', bg: 'bg-rose-50' },
                ].map((stat) => (
                  <motion.div 
                    key={stat.label}
                    whileHover={{ y: -8, boxShadow: '0 20px 40px -12px rgba(0,0,0,0.08)' }}
                    className="bg-white p-7 rounded-[32px] shadow-sm border border-slate-50 transition-all duration-300"
                  >
                    <div className="flex items-center justify-between mb-6">
                      <div className={`p-4 rounded-2xl ${stat.bg}`} style={{ color: stat.color }}>
                        <stat.icon size={22} strokeWidth={2.5} />
                      </div>
                      <div className="h-10 w-10 rounded-full bg-slate-50 flex items-center justify-center">
                        <TrendingUp size={14} className="text-slate-300" />
                      </div>
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">{stat.label} Proposals</p>
                      <h3 className="text-4xl font-black text-[#1A1A2E] tracking-tighter tabular-nums">{stat.value}</h3>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Status Filters */}
              <div className="flex items-center gap-2 mt-12 mb-6">
                {['all', 'pending', 'approved', 'rejected'].map((status) => (
                  <button
                    key={status}
                    onClick={() => setFilterStatus(status as any)}
                    className={`px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 border ${
                      filterStatus === status 
                        ? 'bg-[#1A1A2E] text-white border-transparent shadow-lg shadow-navy-900/10' 
                        : 'bg-white text-slate-400 border-slate-100 hover:border-[#006BFF] hover:text-[#006BFF]'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>

              {/* Applications Table/List */}
              <div className="bg-white rounded-[32px] shadow-[0_8px_30px_rgb(0,0,0,0.02)] border border-slate-50 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/50 border-b border-slate-50">
                        <th className="px-10 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Candidate</th>
                        <th className="px-6 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Expertise</th>
                        <th className="px-6 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Proposal</th>
                        <th className="px-6 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Status</th>
                        <th className="px-10 py-6 text-right text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {isLoading ? (
                        <tr><td colSpan={5} className="p-12 text-center text-[#1E3A47]/40 font-bold">Loading applications...</td></tr>
                      ) : filteredApps.length === 0 ? (
                        <tr><td colSpan={5} className="p-12 text-center text-[#1E3A47]/40 font-bold">No applications found.</td></tr>
                      ) : (
                        filteredApps.map((app) => (
                          <React.Fragment key={app.applicationId}>
                            <tr 
                              className={`group cursor-pointer hover:bg-blue-50/30 transition-all duration-300 border-b border-slate-50 ${expandedRow === app.applicationId ? 'bg-blue-50/50' : ''}`}
                              onClick={() => setExpandedRow(expandedRow === app.applicationId ? null : app.applicationId)}
                            >
                              <td className="px-10 py-5">
                                <div className="flex items-center gap-4">
                                  <div className="w-11 h-11 rounded-xl bg-slate-50 flex items-center justify-center font-black text-[#006BFF] group-hover:bg-[#006BFF] group-hover:text-white transition-all duration-300 shadow-sm">
                                    {app.fullName.charAt(0)}
                                  </div>
                                  <div>
                                    <p className="font-black text-sm text-[#1A1A2E] tracking-tight">{app.fullName}</p>
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest opacity-60">{app.email}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-6 py-5">
                                <span className="inline-block px-3 py-1.5 bg-slate-50 rounded-lg text-[9px] font-black uppercase tracking-widest text-slate-500 border border-slate-100 group-hover:border-[#006BFF]/20 group-hover:text-[#006BFF] transition-colors">
                                  {app.expertiseArea}
                                </span>
                              </td>
                              <td className="px-6 py-5">
                                <p className="text-sm font-black text-[#1A1A2E] tracking-tight truncate max-w-[200px] mb-0.5">{app.courseTitle || 'Untitled'}</p>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest opacity-60">{new Date(app.createdAt).toLocaleDateString()}</p>
                              </td>
                              <td className="px-6 py-5">
                                <div className={`flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.2em] ${
                                  app.status === 'pending' ? 'text-[#D97706]' :
                                  app.status === 'approved' ? 'text-[#059669]' : 'text-slate-400'
                                }`}>
                                  <div className={`w-1.5 h-1.5 rounded-full ${
                                    app.status === 'pending' ? 'bg-[#D97706] animate-pulse' :
                                    app.status === 'approved' ? 'bg-[#059669]' : 'bg-slate-400'
                                  }`} />
                                  {app.status}
                                </div>
                              </td>
                              <td className="px-10 py-5 text-right">
                                <div className="flex items-center justify-end gap-2" onClick={e => e.stopPropagation()}>
                                  {app.status === 'pending' && (
                                    <>
                                      <button 
                                        disabled={approveMutation.isPending}
                                        onClick={() => approveMutation.mutate(app.applicationId)}
                                        className="p-2.5 bg-emerald-50 hover:bg-emerald-500 text-emerald-600 hover:text-white rounded-xl transition-all duration-300 shadow-sm"
                                        title="Approve"
                                      >
                                        <CheckCircle2 size={18} strokeWidth={2.5} />
                                      </button>
                                      <button 
                                        disabled={rejectMutation.isPending}
                                        onClick={() => rejectMutation.mutate(app.applicationId)}
                                        className="p-2.5 bg-rose-50 hover:bg-rose-500 text-rose-600 hover:text-white rounded-xl transition-all duration-300 shadow-sm"
                                        title="Reject"
                                      >
                                        <XCircle size={18} strokeWidth={2.5} />
                                      </button>
                                    </>
                                  )}
                                  <div className={`p-2 rounded-lg transition-transform duration-300 ${expandedRow === app.applicationId ? 'rotate-90 bg-blue-50 text-[#006BFF]' : 'text-slate-300'}`}>
                                    <ChevronRight size={18} strokeWidth={3} />
                                  </div>
                                </div>
                              </td>
                            </tr>
                            <AnimatePresence>
                              {expandedRow === app.applicationId && (
                                <tr>
                                  <td colSpan={5} className="px-8 py-0">
                                    <motion.div
                                      initial={{ height: 0, opacity: 0 }}
                                      animate={{ height: 'auto', opacity: 1 }}
                                      exit={{ height: 0, opacity: 0 }}
                                      className="overflow-hidden"
                                    >
                                      <div className="py-10 grid grid-cols-2 gap-16 border-b border-slate-50">
                                        {/* Profile Info */}
                                        <div className="space-y-8">
                                          <div>
                                            <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-[#006BFF] mb-3">Professional Bio</h4>
                                            <p className="text-sm font-black italic leading-loose text-[#1A1A2E]/80 border-l-4 border-blue-100 pl-4">
                                              "{app.bio || 'No bio provided for this candidate.'}"
                                            </p>
                                          </div>
                                          <div className="grid grid-cols-2 gap-5">
                                            <div className="flex items-center gap-3 text-[11px] font-black uppercase tracking-widest text-slate-400">
                                              <MapPin size={14} className="text-[#006BFF]" />
                                              {app.city || 'Global Remote'}
                                            </div>
                                            <div className="flex items-center gap-3 text-[11px] font-black uppercase tracking-widest text-slate-400">
                                              <Clock size={14} className="text-[#006BFF]" />
                                              {app.timezone || 'UTC Standard'}
                                            </div>
                                            <div className="flex items-center gap-3 text-[11px] font-black uppercase tracking-widest text-emerald-500">
                                              <Briefcase size={14} />
                                              {app.experienceYears || 0} Years Exp.
                                            </div>
                                            {app.linkedinUrl && (
                                              <a href={app.linkedinUrl} target="_blank" className="flex items-center gap-3 text-[11px] font-black uppercase tracking-widest text-[#006BFF] hover:underline decoration-2 underline-offset-4">
                                                <Linkedin size={14} />
                                                LinkedIn
                                              </a>
                                            )}
                                          </div>
                                          <div>
                                            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-300 mb-3">Skills Hub</p>
                                            <div className="flex flex-wrap gap-2">
                                              {app.expertiseStreams.map(s => (
                                                <span key={s} className="px-3 py-1.5 bg-blue-50/50 border border-blue-100 rounded-lg text-[9px] font-black uppercase tracking-widest text-[#006BFF]">
                                                  {s}
                                                </span>
                                              ))}
                                            </div>
                                          </div>
                                        </div>

                                        {/* Course Proposal */}
                                        <div className="space-y-8 bg-slate-50/50 p-8 rounded-[32px] border border-slate-100">
                                          <div>
                                            <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-[#006BFF] mb-4">Curriculum Concept</h4>
                                            <h5 className="text-xl font-black text-[#1A1A2E] tracking-tighter mb-4 leading-tight">{app.courseTitle}</h5>
                                            <div className="max-h-52 overflow-y-auto pr-3 custom-scrollbar">
                                              <p className="text-[13px] font-bold text-slate-500 leading-relaxed">
                                                {app.courseDescription}
                                              </p>
                                            </div>
                                          </div>
                                          <div className="pt-6 border-t border-slate-100 flex items-center justify-between">
                                            <div>
                                              <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1">Target Audience</p>
                                              <p className="text-[11px] font-black text-[#1A1A2E] uppercase tracking-wider">{app.targetAudience}</p>
                                            </div>
                                            {app.status === 'pending' && (
                                              <div className="flex gap-4">
                                                <button 
                                                  onClick={() => approveMutation.mutate(app.applicationId)}
                                                  className="bg-[#006BFF] text-white px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-[#1A1A2E] transition-all shadow-xl shadow-blue-500/20"
                                                >
                                                  Approve Signal
                                                </button>
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    </motion.div>
                                  </td>
                                </tr>
                              )}
                            </AnimatePresence>
                          </React.Fragment>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : activeTab === 'Course Approval' || activeTab === 'Content Management' ? (
            <CourseApprovalGrid />
          ) : (
            <div className="h-full flex flex-col items-center justify-center py-20">
              <div className="w-24 h-24 rounded-[32px] bg-slate-50 flex items-center justify-center text-[#006BFF] mb-6 shadow-sm border border-slate-100 italic font-black text-4xl">
                !
              </div>
              <p className="font-black text-2xl text-[#1A1A2E] uppercase tracking-tighter">Module Offline</p>
              <p className="text-[11px] font-black uppercase tracking-widest text-slate-400 mt-2">Telemetry streaming soon</p>
            </div>
          )}
        </div>
      </main>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(0, 107, 255, 0.1);
          border-radius: 20px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(0, 107, 255, 0.3);
        }
      `}</style>
    </div>
  );
};

// Help helper
// Empty - Helper since Lucide icons can be imported by name

export default AdminDashboardPage;
