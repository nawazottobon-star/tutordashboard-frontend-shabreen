import { useState, useCallback, useEffect } from "react";
import MessagingSidebar from "./MessagingSidebar";
import ChatWindow from "./ChatWindow";
import Composer from "./Composer";
import type { Conversation, Message, MsgUser, ReplyInfo, MessageReactions, AllPollVotes } from "./types";
import "./messaging.css";

// ── Mock Data ──
const CURRENT_USER_ID = "u1";

const MOCK_USERS: MsgUser[] = [
  { id: "u1", full_name: "Siddarth", email: "alice@ottobon.com", role: "tutor" },
  { id: "u2", full_name: "Mahesh", email: "bob@ottobon.com", role: "learner" },
  { id: "u3", full_name: "Arjun", email: "charlie@ottobon.com", role: "learner" },
  { id: "u4", full_name: "Riya", email: "diana@ottobon.com", role: "tutor" },
  { id: "u5", full_name: "Kavya", email: "eve@ottobon.com", role: "learner" },
];

const MOCK_CONVERSATIONS: Conversation[] = [
  {
    id: "c1",
    type: "team",
    name: "Python Fundamentals Team",
    conversation_indexes: [{ last_message: "Has anyone completed the Django module?", last_message_at: new Date().toISOString(), last_sender_id: "u2" }],
    members: MOCK_USERS.slice(0, 4),
  },
  {
    id: "c2",
    type: "dm",
    name: "Bob Smith",
    otherUser: MOCK_USERS[1],
    conversation_indexes: [{ last_message: "Thanks for the feedback on my project!", last_message_at: new Date(Date.now() - 3600000).toISOString(), last_sender_id: "u2" }],
    members: [MOCK_USERS[0], MOCK_USERS[1]],
  },
  {
    id: "c3",
    type: "dm",
    name: "Charlie Brown",
    otherUser: MOCK_USERS[2],
    conversation_indexes: [{ last_message: "Can we schedule a 1-on-1?", last_message_at: new Date(Date.now() - 7200000).toISOString(), last_sender_id: "u3" }],
    members: [MOCK_USERS[0], MOCK_USERS[2]],
  },
  {
    id: "c4",
    type: "team",
    name: "Workshop Planning",
    conversation_indexes: [{ last_message: "Next session is on Friday", last_message_at: new Date(Date.now() - 86400000).toISOString(), last_sender_id: "u4" }],
    members: [MOCK_USERS[0], MOCK_USERS[3]],
  },
  {
    id: "c5",
    type: "organization",
    name: "Python Fullstack Cohort",
    conversation_indexes: [{ last_message: "Welcome to the cohort everyone! 🚀", last_message_at: new Date(Date.now() - 172800000).toISOString(), last_sender_id: "u1" }],
    members: MOCK_USERS,
  },
];

const MOCK_MESSAGES: Message[] = [
  { id: "m1", conversation_id: "c1", sender_user_id: "u2", content: "Hey everyone! 👋 Has anyone started the Django REST framework module?", created_at: new Date(Date.now() - 7200000).toISOString() },
  { id: "m2", conversation_id: "c1", sender_user_id: "u3", content: "I just finished it yesterday! The serialization part was tricky.", created_at: new Date(Date.now() - 6000000).toISOString() },
  { id: "m3", conversation_id: "c1", sender_user_id: "u1", content: "Great progress Charlie! \n\nHere are some resources that might help:\nhttps://www.django-rest-framework.org/tutorial/quickstart/", created_at: new Date(Date.now() - 5000000).toISOString(), status: "seen", seen_by_ids: ["u2", "u3", "u4", "u5", "u6", "u7"] },
  { id: "m4", conversation_id: "c1", sender_user_id: "u4", content: "I can host a quick workshop session if people are stuck on the serializers.", created_at: new Date(Date.now() - 3600000).toISOString() },
  { id: "m5", conversation_id: "c1", sender_user_id: "u2", content: "That would be amazing Diana! 🙏", created_at: new Date(Date.now() - 1800000).toISOString() },
  { id: "m6", conversation_id: "c1", sender_user_id: "u2", content: "Has anyone completed the Django module?", created_at: new Date().toISOString() },
  { id: "m7", conversation_id: "c2", sender_user_id: "u2", content: "Hi Alice! I just submitted my capstone project.", created_at: new Date(Date.now() - 5400000).toISOString(), status: "seen", seen_by_ids: ["u1"] },
  { id: "m8", conversation_id: "c2", sender_user_id: "u1", content: "I'll review it tonight and share feedback. Keep up the great work!", created_at: new Date(Date.now() - 4800000).toISOString(), status: "seen", seen_by_ids: ["u2"] },
  { id: "m9", conversation_id: "c2", sender_user_id: "u2", content: "Thanks for the feedback on my project!", created_at: new Date(Date.now() - 3600000).toISOString(), status: "seen", seen_by_ids: ["u1"] },
  { id: "m10", conversation_id: "c3", sender_user_id: "u3", content: "Hey Alice, I'm struggling with some concepts in Module 3.", created_at: new Date(Date.now() - 10800000).toISOString(), status: "seen", seen_by_ids: ["u1"] },
  { id: "m11", conversation_id: "c3", sender_user_id: "u1", content: "No worries! Which specific topics are giving you trouble?", created_at: new Date(Date.now() - 9000000).toISOString(), status: "seen", seen_by_ids: ["u3"] },
  { id: "m12", conversation_id: "c3", sender_user_id: "u3", content: "Can we schedule a 1-on-1?", created_at: new Date(Date.now() - 7200000).toISOString(), status: "delivered" },
];

export default function MessagingModule() {
  const [activeCategory, setActiveCategory] = useState("team");
  const [conversations, setConversations] = useState(MOCK_CONVERSATIONS);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(MOCK_CONVERSATIONS[0]);
  const [messages, setMessages] = useState(MOCK_MESSAGES);
  const [replyingTo, setReplyingTo] = useState<ReplyInfo | null>(null);
  const [messageReactions, setMessageReactions] = useState<MessageReactions>({});
  const [allPollVotes, setAllPollVotes] = useState<AllPollVotes>({});
  const [mobileView, setMobileView] = useState<"list" | "chat">("list");

  const filteredConversations = conversations.filter((c) =>
    c.type === activeCategory || (activeCategory === "myself" && c.type === "dm")
  );

  const conversationMessages = messages.filter(
    (m) => m.conversation_id === selectedConversation?.id
  );

  const handleSelectConversation = useCallback((conv: Conversation) => {
    setSelectedConversation(conv);
    setMobileView("chat");
  }, []);

  const handleBackToList = useCallback(() => {
    setMobileView("list");
  }, []);

  useEffect(() => {
    // Hide outer scrollbar while messaging is active
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "auto";
    };
  }, []);

  const handleSendMessage = useCallback((content: string, files: File[]) => {
    if (!selectedConversation) return;
    const newMsg: Message = {
      id: "m" + Date.now(),
      conversation_id: selectedConversation.id,
      sender_user_id: CURRENT_USER_ID,
      content,
      created_at: new Date().toISOString(),
      attachments: files.map((f) => ({ id: "a" + Date.now() + Math.random(), file_name: f.name, url: URL.createObjectURL(f) })),
      replied_message_content: replyingTo?.content || null,
      replied_message_sender_name: replyingTo?.sender_name || null,
      status: "sent",
      seen_by_ids: [],
    };
    setMessages((prev) => [...prev, newMsg]);
    setReplyingTo(null);

    // Update conversation last message
    setConversations((prev) =>
      prev.map((c) =>
        c.id === selectedConversation.id
          ? { ...c, conversation_indexes: [{ last_message: content || "📎 Attachment", last_message_at: newMsg.created_at, last_sender_id: CURRENT_USER_ID }] }
          : c
      )
    );
  }, [selectedConversation, replyingTo]);

  const handleSendPoll = useCallback((question: string, options: string[], allowMultiple: boolean) => {
    if (!selectedConversation) return;
    const newMsg: Message = {
      id: "m" + Date.now(),
      conversation_id: selectedConversation.id,
      sender_user_id: CURRENT_USER_ID,
      content: "",
      created_at: new Date().toISOString(),
      is_poll: true,
      poll_question: question,
      poll_options: options,
      allow_multiple_answers: allowMultiple,
    };
    setMessages((prev) => [...prev, newMsg]);
  }, [selectedConversation]);

  const handleReaction = useCallback((messageId: string, emoji: string) => {
    setMessageReactions((prev) => {
      const msgReactions = { ...(prev[messageId] || {}) };
      const currentUser = MOCK_USERS.find(u => u.id === CURRENT_USER_ID);
      const currentUserName = currentUser?.full_name || "You";

      // 1. Find if the user has any existing reaction on this message
      let existingEmoji: string | null = null;
      for (const [key, data] of Object.entries(msgReactions)) {
        if (data.users.some(u => u.user_id === CURRENT_USER_ID)) {
          existingEmoji = key;
          break;
        }
      }

      // 2. If clicking the SAME emoji -> Remove it
      if (existingEmoji === emoji) {
        msgReactions[emoji].users = msgReactions[emoji].users.filter(u => u.user_id !== CURRENT_USER_ID);
        msgReactions[emoji].count = msgReactions[emoji].users.length;
        if (msgReactions[emoji].count === 0) delete msgReactions[emoji];
      }
      // 3. If clicking a DIFFERENT emoji -> Remove old, Add new
      else {
        // Remove from old emoji if it exists
        if (existingEmoji) {
          msgReactions[existingEmoji].users = msgReactions[existingEmoji].users.filter(u => u.user_id !== CURRENT_USER_ID);
          msgReactions[existingEmoji].count = msgReactions[existingEmoji].users.length;
          if (msgReactions[existingEmoji].count === 0) delete msgReactions[existingEmoji];
        }

        // Add to new emoji
        if (!msgReactions[emoji]) msgReactions[emoji] = { count: 0, users: [] };
        msgReactions[emoji].users = [...msgReactions[emoji].users, { user_id: CURRENT_USER_ID, name: currentUserName }];
        msgReactions[emoji].count = msgReactions[emoji].users.length;
      }

      return { ...prev, [messageId]: msgReactions };
    });
  }, []);

  const handleDeleteForMe = useCallback((messageId: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== messageId));
  }, []);

  const handleDeleteForEveryone = useCallback((messageId: string) => {
    setMessages((prev) => prev.map((m) => m.id === messageId ? { ...m, is_deleted: true, content: "This message was deleted" } : m));
  }, []);

  const handleVote = useCallback((messageId: string, optionIndex: number) => {
    setAllPollVotes((prev) => {
      const votes = [...(prev[messageId] || [])];
      const existing = votes.findIndex((v) => v.user_id === CURRENT_USER_ID && v.option_index === optionIndex);
      if (existing >= 0) {
        votes.splice(existing, 1);
      } else {
        votes.push({ id: "v" + Date.now(), user_id: CURRENT_USER_ID, option_index: optionIndex, profiles: { full_name: "Alice Johnson" } });
      }
      return { ...prev, [messageId]: votes };
    });
  }, []);

  const handlePinMessage = useCallback((messageId: string) => {
    setMessages((prev) => prev.map((m) => m.id === messageId ? { ...m, is_pinned: !m.is_pinned } : m));
  }, []);

  const handleCreateTeamChat = useCallback((name: string, memberIds: string[]) => {
    const newConv: Conversation = {
      id: "c" + Date.now(),
      type: "team",
      name,
      conversation_indexes: [{ last_message: "", last_message_at: new Date().toISOString(), last_sender_id: CURRENT_USER_ID }],
      members: MOCK_USERS.filter((u) => memberIds.includes(u.id) || u.id === CURRENT_USER_ID),
    };
    setConversations((prev) => [newConv, ...prev]);
    setSelectedConversation(newConv);
    setMobileView("chat");
  }, []);

  const handleStartChatWithUser = useCallback((user: MsgUser) => {
    const existing = conversations.find((c) => c.type === "dm" && c.members.some((m) => m.id === user.id));
    if (existing) {
      setSelectedConversation(existing);
      setActiveCategory("myself");
    } else {
      const newConv: Conversation = {
        id: "c" + Date.now(),
        type: "dm",
        name: user.full_name,
        otherUser: user,
        conversation_indexes: [{ last_message: "", last_message_at: new Date().toISOString(), last_sender_id: CURRENT_USER_ID }],
        members: [MOCK_USERS[0], user],
      };
      setConversations((prev) => [newConv, ...prev]);
      setSelectedConversation(newConv);
      setActiveCategory("myself");
    }
    setMobileView("chat");
  }, [conversations]);

  return (
    <div className={`msg-container ${mobileView === "chat" ? "chat-active" : ""}`}>
      <MessagingSidebar
        currentUserId={CURRENT_USER_ID}
        activeCategory={activeCategory}
        setActiveCategory={setActiveCategory}
        conversations={filteredConversations}
        selectedConversation={selectedConversation}
        onSelectConversation={handleSelectConversation}
        orgUsers={MOCK_USERS}
        lastReadTimes={{}}
        onCreateTeamChat={handleCreateTeamChat}
        onStartChatWithUser={handleStartChatWithUser}
      />
      <div className="msg-main-area">
        <ChatWindow
          selectedConversation={selectedConversation}
          messages={conversationMessages}
          currentUserId={CURRENT_USER_ID}
          orgUsers={MOCK_USERS}
          isCurrentUserAdmin={true}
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

