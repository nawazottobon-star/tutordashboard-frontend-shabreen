import { useState } from 'react';
import { useLocation } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { writeStoredSession, writeAdminSession, resetSessionHeartbeat, getAuthHeaders } from '@/utils/session';
import type { StoredSession } from '@/types/session';
import { SiteLayout } from '@/components/layout/SiteLayout';

export default function TutorLoginPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await apiRequest('POST', '/api/tutors/login', {
        email: email.trim().toLowerCase(),
        password
      });
      const payload = await response.json();
      const session: StoredSession = {
        accessToken: payload.session?.accessToken,
        accessTokenExpiresAt: payload.session?.accessTokenExpiresAt,
        refreshToken: payload.session?.refreshToken,
        refreshTokenExpiresAt: payload.session?.refreshTokenExpiresAt,
        sessionId: payload.session?.sessionId,
        role: payload.user?.role,
        userId: payload.user?.id,
        email: payload.user?.email,
        fullName: payload.user?.fullName
      };
      writeStoredSession(session);
      resetSessionHeartbeat();
      localStorage.setItem(
        'user',
        JSON.stringify({
          id: payload.user?.id,
          email: payload.user?.email,
          fullName: payload.user?.fullName,
          role: payload.user?.role,
          tutorId: payload.user?.tutorId,
          displayName: payload.user?.displayName
        })
      );
      localStorage.setItem('isAuthenticated', 'true');
      toast({ title: 'Welcome back', description: payload.user?.role === 'admin' ? 'Admin session active' : 'Tutor session active' });

      if (payload.user?.role === 'admin') {
        writeAdminSession(payload.session?.accessToken, payload.user);
        setLocation('/admin');
        return;
      }

      // Check if tutor has courses or submissions
      try {
        // Use the token from payload directly to ensure we don't depend on storage sync timing
        const token = payload.session?.accessToken;
        const currentHeaders = { 
          headers: new Headers({ 'Authorization': `Bearer ${token}` }) 
        };

        const hasCoursesResponse = await apiRequest('GET', '/api/tutors/me/has-courses', undefined, currentHeaders);
        const { hasCourses } = await hasCoursesResponse.json();

        if (hasCourses) {
          setLocation('/tutors');
        } else {
          // If no active courses, check if they have a submission pending
          const subsResponse = await apiRequest('GET', '/api/course-submissions/me', undefined, currentHeaders);
          const { submissions } = await subsResponse.json();

          if (submissions && submissions.length > 0) {
            // If they have submissions, they go to the submission page to see status
            setLocation('/tutors/submit-course');
          } else {
            // Fresh tutor, go to submission wizard
            setLocation('/tutors/submit-course');
          }
        }
      } catch (checkError) {
        console.error('Status check failed', checkError);
        // If checks fail, default to /tutors - the dashboard protection will redirect back if needed
        setLocation('/tutors');
      }
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Login failed',
        description: error?.message ?? 'Invalid credentials'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SiteLayout fixedHeight={true}>
      <div className="flex items-center justify-center min-h-full px-4 bg-[#F8FAFF] py-12 md:py-20 animate-in fade-in duration-700">
        <Card className="max-w-md w-full shadow-[0_32px_64px_-16px_rgba(0,107,255,0.1)] rounded-[40px] border-none overflow-hidden bg-white/95 backdrop-blur-md">
          <CardHeader className="pt-16 pb-8 text-center px-10">
            <div className="w-18 h-18 bg-[#006BFF] rounded-[24px] mx-auto mb-8 flex items-center justify-center text-white font-black italic text-4xl shadow-2xl shadow-[#006BFF]/30 transform -rotate-3 hover:rotate-0 transition-transform duration-500">O</div>
            <CardTitle className="text-4xl font-black text-[#1A1A2E] tracking-tighter uppercase mb-4 leading-tight">Tutor Login</CardTitle>
            <p className="text-slate-400 font-black text-[10px] uppercase tracking-[0.2em] opacity-60">Access your curator workspace</p>
          </CardHeader>
          <CardContent className="px-12 pb-16 text-left">
            <form className="space-y-8" onSubmit={handleSubmit}>
              <div className="space-y-3">
                <Label htmlFor="email" className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 ml-1">Identity Signal / Email</Label>
                <Input
                  id="email"
                  type="email"
                  className="h-14 rounded-2xl border-slate-100 bg-slate-50 focus:border-[#006BFF]/30 focus:ring-[#006BFF]/10 transition-all text-[#1A1A2E] font-black tracking-tight"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between ml-1">
                  <Label htmlFor="password" className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Access Key / Password</Label>
                </div>
                <Input
                  id="password"
                  type="password"
                  className="h-14 rounded-2xl border-slate-100 bg-slate-50 focus:border-[#006BFF]/30 focus:ring-[#006BFF]/10 transition-all text-[#1A1A2E]"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
              </div>
              <Button 
                type="submit" 
                className="w-full h-15 bg-[#1A1A2E] hover:bg-[#006BFF] text-white font-black text-[12px] uppercase tracking-[0.2em] rounded-2xl shadow-xl shadow-[#006BFF]/10 transition-all duration-300 hover:-translate-y-1 active:scale-[0.98]" 
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <div className="flex items-center gap-3">
                    <span className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                    Authenticating...
                  </div>
                ) : 'Command Access'}
              </Button>
              
              <div className="pt-6 text-center">
                <div className="flex items-center gap-2 justify-center text-[9px] font-black text-[#006BFF] uppercase tracking-[0.2em] opacity-80">
                  <div className="h-1 w-1 bg-[#006BFF] rounded-full animate-pulse" />
                  Role-Gated Entry Protocol Active
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </SiteLayout>
  );
}
