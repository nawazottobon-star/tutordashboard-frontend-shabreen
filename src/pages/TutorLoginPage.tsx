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
      <div className="flex items-center justify-center min-h-full px-4 bg-[#FBE9D0]/50 py-12 md:py-20 animate-in fade-in duration-700">
        <Card className="max-w-md w-full shadow-2xl rounded-[40px] border-none overflow-hidden bg-white/95 backdrop-blur-md">
          <CardHeader className="pt-12 pb-8 text-center px-8">
            <div className="w-16 h-16 bg-[#244855] rounded-[24px] mx-auto mb-8 flex items-center justify-center text-white font-serif italic text-3xl font-black shadow-xl shadow-[#244855]/10 transform -rotate-3 hover:rotate-0 transition-transform duration-500">O</div>
            <CardTitle className="text-4xl font-serif italic font-black text-[#244855] tracking-tight leading-none mb-4">Tutor Login</CardTitle>
            <p className="text-[#244855]/60 font-medium text-sm">Access your curator workspace & monitor progress.</p>
          </CardHeader>
          <CardContent className="px-10 pb-12">
            <form className="space-y-6" onSubmit={handleSubmit}>
              <div className="space-y-2.5">
                <Label htmlFor="email" className="text-[10px] font-black uppercase tracking-[0.2em] text-[#244855]/40 ml-1">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  className="h-14 rounded-2xl border-[#244855]/10 bg-[#FBE9D0]/5 focus:border-[#244855]/30 focus:ring-[#244855]/5 transition-all text-[#244855] font-medium"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
              <div className="space-y-2.5">
                <div className="flex items-center justify-between ml-1">
                  <Label htmlFor="password" className="text-[10px] font-black uppercase tracking-[0.2em] text-[#244855]/40">Password</Label>
                </div>
                <Input
                  id="password"
                  type="password"
                  className="h-14 rounded-2xl border-[#244855]/10 bg-[#FBE9D0]/5 focus:border-[#244855]/30 focus:ring-[#244855]/5 transition-all text-[#244855]"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
              </div>
              <Button 
                type="submit" 
                className="w-full h-14 bg-[#244855] hover:bg-[#244855]/95 text-white font-black text-sm uppercase tracking-widest rounded-[20px] shadow-lg shadow-[#244855]/20 transition-all hover:-translate-y-0.5 active:scale-[0.98]" 
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                    Signing in...
                  </div>
                ) : 'Sign in to workspace'}
              </Button>
              
              <div className="pt-4 text-center">
                <p className="text-[11px] font-bold text-[#E64833] tracking-tight bg-[#E64833]/5 py-2 px-3 rounded-xl inline-block border border-[#E64833]/10">
                  Admins can use this login — access is role-gated.
                </p>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </SiteLayout>
  );
}
