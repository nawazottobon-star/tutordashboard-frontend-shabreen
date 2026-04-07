import { useState, useCallback, useEffect } from "react";
import MessagingSidebar from "./MessagingSidebar";
import ChatWindow from "./ChatWindow";
import Composer from "./Composer";
import type { Conversation, Message, MsgUser, ReplyInfo, MessageReactions, AllPollVotes } from "./types";
import "./messaging.css";
import { useTutorDashboard } from "@/contexts/TutorDashboardContext";
import { useMessaging } from "@/hooks/useMessaging";
import { apiRequest } from "@/lib/queryClient";

export default function MessagingModule() {
  const { session, selectedCohortId, headers } = useTutorDashboard();
  const CURRENT_USER_ID = session?.userId || "Guest";
  
  const [activeCategory, setActiveCategory] = useState("team");
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [mobileView, setMobileView] = useState<"list" | "chat">("list");
  const [replyingTo, setReplyingTo] = useState<ReplyInfo | null>(null);
  const [orgUsers, setOrgUsers] = useState<MsgUser[]>([]);
  const [messageReactions, setMessageReactions] = useState<MessageReactions>({});
  const [allPollVotes, setAllPollVotes] = useState<AllPollVotes>({});

  // ── Hook ──
  const {
    messages,
    conversations,
    unseenCounts,
    fetchConversations,
    sendMessage,
    setMessages
  } = useMessaging(selectedConversation?.id || null);

  // ── Fetch Org Users ──
  useEffect(() => {
    const fetchUsers = async () => {
      if (!selectedCohortId) return;
      try {
        const res = await apiRequest("GET", `/api/messaging/cohort-members?cohortId=${selectedCohortId}`, undefined, headers ? { headers } : undefined);
        const data = await res.json();
        if (data.users) setOrgUsers(data.users);
      } catch (err) {
        console.error("Failed to fetch cohort members:", err);
      }
    };
    fetchUsers();
    fetchConversations(selectedCohortId);
  }, [headers, selectedCohortId, fetchConversations]);

  const filteredConversations = conversations.filter((c: Conversation) => {
    const matchesCategory = c.type === activeCategory || (activeCategory === "myself" && c.type === "dm");
    if (selectedCohortId && (c.type === "team" || c.type === "broadcast")) {
      return matchesCategory && (c as any).cohortId === selectedCohortId;
    }
    return matchesCategory;
  });

  const handleSelectConversation = useCallback((conv: Conversation) => {
    setSelectedConversation(conv);
    setMobileView("chat");
  }, []);

  const handleBackToList = useCallback(() => {
    setMobileView("list");
  }, []);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "auto";
    };
  }, []);

  const handleSendMessage = useCallback((content: string, _files: File[]) => {
    if (!selectedConversation) return;
    sendMessage(content);
    setReplyingTo(null);
  }, [selectedConversation, sendMessage]);

  const handleSendPoll = useCallback((question: string, _options: string[], _allowMultiple: boolean) => {
    if (!selectedConversation) return;
    sendMessage(`[Poll] ${question}`);
  }, [selectedConversation, sendMessage]);

  const handleReaction = useCallback((messageId: string, emoji: string) => {
    setMessageReactions((prev) => {
      const msgReactions = { ...(prev[messageId] || {}) };
      const currentUser = orgUsers.find(u => u.id === CURRENT_USER_ID);
      const currentUserName = currentUser?.full_name || "You";

      let existingEmoji: string | null = null;
      for (const [key, data] of Object.entries(msgReactions)) {
        if (data.users.some(u => u.user_id === CURRENT_USER_ID)) {
          existingEmoji = key;
          break;
        }
      }

      if (existingEmoji === emoji) {
        msgReactions[emoji].users = msgReactions[emoji].users.filter(u => u.user_id !== CURRENT_USER_ID);
        msgReactions[emoji].count = msgReactions[emoji].users.length;
        if (msgReactions[emoji].count === 0) delete msgReactions[emoji];
      } else {
        if (existingEmoji) {
          msgReactions[existingEmoji].users = msgReactions[existingEmoji].users.filter(u => u.user_id !== CURRENT_USER_ID);
          msgReactions[existingEmoji].count = msgReactions[existingEmoji].users.length;
          if (msgReactions[existingEmoji].count === 0) delete msgReactions[existingEmoji];
        }
        if (!msgReactions[emoji]) msgReactions[emoji] = { count: 0, users: [] };
        msgReactions[emoji].users = [...msgReactions[emoji].users, { user_id: CURRENT_USER_ID, name: currentUserName }];
        msgReactions[emoji].count = msgReactions[emoji].users.length;
      }
      return { ...prev, [messageId]: msgReactions };
    });
  }, [orgUsers, CURRENT_USER_ID]);

  const handleDeleteForMe = useCallback((messageId: string) => {
    setMessages((prev: Message[]) => prev.filter((m: Message) => m.id !== messageId));
  }, [setMessages]);

  const handleDeleteForEveryone = useCallback((messageId: string) => {
    setMessages((prev: Message[]) => prev.map((m: Message) => m.id === messageId ? { ...m, is_deleted: true, content: "This message was deleted" } : m));
  }, [setMessages]);

  const handleVote = useCallback((messageId: string, optionIndex: number) => {
    setAllPollVotes((prev) => {
      const votes = [...(prev[messageId] || [])];
      const existing = votes.findIndex((v) => v.user_id === CURRENT_USER_ID && v.option_index === optionIndex);
      if (existing >= 0) {
        votes.splice(existing, 1);
      } else {
        votes.push({ id: "v" + Date.now(), user_id: CURRENT_USER_ID, option_index: optionIndex });
      }
      return { ...prev, [messageId]: votes };
    });
  }, [CURRENT_USER_ID]);

  const handlePinMessage = useCallback((messageId: string) => {
    setMessages((prev: Message[]) => prev.map((m: Message) => m.id === messageId ? { ...m, is_pinned: !m.is_pinned } : m));
  }, [setMessages]);

  const handleCreateTeamChat = useCallback((name: string, _memberIds: string[]) => {
    apiRequest("POST", `/api/messaging/conversations/cohort/${selectedCohortId}/team`, { batchNo: 1, title: name }, headers ? { headers } : undefined)
      .then(res => res.json())
      .then(data => {
        fetchConversations(selectedCohortId);
        setSelectedConversation(data.conversation);
      });
  }, [selectedCohortId, headers, fetchConversations]);

  const handleStartChatWithUser = useCallback((user: MsgUser) => {
    if (!user.id) {
      alert("This student does not have a valid user account yet.");
      return;
    }
    const existing = conversations.find((c: Conversation) => c.type === "dm" && c.members.some((m: any) => m.userId === user.id || m.id === user.id || (m.user && m.user.userId === user.id)));
    if (existing) {
      setSelectedConversation(existing);
      setActiveCategory("myself");
      setMobileView("chat");
    } else {
      apiRequest("POST", "/api/messaging/conversations/dm", { studentId: user.id }, headers ? { headers } : undefined)
        .then(res => res.json())
        .then(data => {
          if (data.conversation) {
            fetchConversations(selectedCohortId);
            setSelectedConversation(data.conversation);
            setActiveCategory("myself");
            setMobileView("chat");
          } else {
            alert("Failed to start conversation: " + (data.message || "Unknown error"));
          }
        })
        .catch(err => {
          console.error("Failed to start conversation:", err);
          alert("Failed to start conversation. Please check your connection or try again later.");
        });
    }
  }, [conversations, headers, fetchConversations, selectedCohortId]);

  return (
    <div className={`msg-container ${mobileView === "chat" ? "chat-active" : ""}`}>
      <MessagingSidebar
        currentUserId={CURRENT_USER_ID}
        activeCategory={activeCategory}
        setActiveCategory={setActiveCategory}
        conversations={filteredConversations}
        selectedConversation={selectedConversation}
        onSelectConversation={handleSelectConversation}
        orgUsers={orgUsers}
        lastReadTimes={unseenCounts as any}
        onCreateTeamChat={handleCreateTeamChat}
        onStartChatWithUser={handleStartChatWithUser}
      />
      <div className="msg-main-area">
        <ChatWindow
          selectedConversation={selectedConversation}
          messages={messages}
          currentUserId={CURRENT_USER_ID}
          orgUsers={orgUsers}
          isCurrentUserAdmin={session?.role === "tutor" || session?.role === "admin"}
          currentMembers={selectedConversation?.members || []}
          messageReactions={messageReactions}
          allPollVotes={allPollVotes}
          replyingTo={replyingTo}
          setReplyingTo={setReplyingTo}
          onReaction={handleReaction}
          onVote={handleVote}
          onDeleteForMe={handleDeleteForMe}
          onDeleteForEveryone={handleDeleteForEveryone}
          onPinMessage={handlePinMessage}
          onBackToList={handleBackToList}
        />
        <Composer
          selectedConversation={selectedConversation}
          replyingTo={replyingTo}
          setReplyingTo={setReplyingTo}
          onSendMessage={handleSendMessage}
          onSendPoll={handleSendPoll}
          currentMembers={selectedConversation?.members || []}
        />
      </div>
    </div>
  );
}
