import TutorShellLayout from "@/components/layout/TutorShellLayout";

export default function TutorTaskManagementPage() {
  return (
    <TutorShellLayout>
      <div className="px-6 pb-12 pt-10 md:px-10">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Task Management</p>
          <h1 className="mt-3 text-2xl font-semibold text-slate-900">Task Management</h1>
          <p className="mt-2 text-sm text-slate-500">This page is ready for your task workflow.</p>
        </div>
      </div>
    </TutorShellLayout>
  );
}
