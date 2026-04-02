import TutorShellLayout from "@/components/layout/TutorShellLayout";
import MessagingModule from "@/components/messaging/MessagingModule";

export default function TutorMessagingPage() {
  return (
    <TutorShellLayout>
      <div
        className="-mx-4 sm:-mx-6 lg:-mx-8"
        style={{
          width: "calc(100% + 2rem)",
          maxWidth: "calc(100% + 4rem)",
        }}
      >
        <MessagingModule />
      </div>
    </TutorShellLayout>
  );
}
