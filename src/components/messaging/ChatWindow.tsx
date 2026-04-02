import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  MessageCircle, Users, Search, X, Trash2, Settings,
  UserPlus, Edit2, Reply, Smile, ChevronUp, ChevronDown, ArrowLeft,
} from "lucide-react";
import MessageRenderer from "./MessageRenderer";
import { DocumentViewerModal, ReactionDetailsModal, VoteDetailsModal, MembersModal, AddMemberModal, RenameGroupModal } from "./ChatModals";
import type { Conversation, Message, MsgUser, ReplyInfo, MessageReactions, AllPollVotes } from "./types";

// ── Date divider helper ──
const formatDividerDate = (dateString: string) => {
  const date = new Date(dateString);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString("en-US", {
    weekday: "long", month: "short", day: "numeric",
    ...(date.getFullYear() !== today.getFullYear() ? { year: "numeric" } : {}),
  });
};

interface ChatWindowProps {
  selectedConversation: Conversation | null;
  messages: Message[];
  currentUserId: string;
  orgUsers: MsgUser[];
  isCurrentUserAdmin: boolean;
  currentMembers: MsgUser[];
  messageReactions: MessageReactions;
  allPollVotes: AllPollVotes;
  replyingTo: ReplyInfo | null;
  setReplyingTo: (r: ReplyInfo | null) => void;
  onReaction: (messageId: string, emoji: string) => void;
  onVote: (messageId: string, optionIndex: number, allowMultiple?: boolean) => void;
  onDeleteForMe: (messageId: string) => void;
  onDeleteForEveryone: (messageId: string) => void;
  onBackToList?: () => void;
}

const REACTION_EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🎉", "🔥", "👏"];

export default function ChatWindow({
  selectedConversation, messages, currentUserId, orgUsers,
  isCurrentUserAdmin, currentMembers, messageReactions, allPollVotes,
  replyingTo, setReplyingTo, onReaction, onVote, onDeleteForMe, onDeleteForEveryone,
  onBackToList,
}: ChatWindowProps) {
  const [hoveredMessageId, setHoveredMessageId] = useState<string | null>(null);
  const [showReactionPicker, setShowReactionPicker] = useState<string | null>(null);
  const [viewingReactionsFor, setViewingReactionsFor] = useState<string | null>(null);
  const [showSearch, setShowSearch] = useState(false);
  const [messageSearchQuery, setMessageSearchQuery] = useState("");
  const [searchResultIndex, setSearchResultIndex] = useState(0);
  const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);
  const [showGroupSettings, setShowGroupSettings] = useState(false);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [showVoteDetails, setShowVoteDetails] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewFileName, setPreviewFileName] = useState("");
  const [showPreview, setShowPreview] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messageRefs = useRef<Record<string, HTMLDivElement>>({});
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const prevConversationIdRef = useRef<string | null>(null);

  // Auto-scroll
  useEffect(() => {
    const isNew = selectedConversation?.id !== prevConversationIdRef.current;
    if (isNew) {
      prevConversationIdRef.current = selectedConversation?.id ?? null;
      setTimeout(() => {
        if (messagesContainerRef.current) {
          messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
        }
      }, 50);
    } else {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, selectedConversation]);

  const getSenderName = (senderId: string) => {
    const user = orgUsers.find((u) => u.id === senderId);
    return user?.full_name || user?.email || "Unknown";
  };

  // Search logic
  const searchResultIds = messageSearchQuery
    ? messages.filter((msg) => {
        const q = messageSearchQuery.toLowerCase();
        return (msg.content || "").toLowerCase().includes(q) || (msg.poll_question || "").toLowerCase().includes(q) || getSenderName(msg.sender_user_id).toLowerCase().includes(q);
      }).map((m) => m.id)
    : [];

  useEffect(() => {
    if (searchResultIds.length > 0 && searchResultIndex >= 0) {
      const targetId = searchResultIds[searchResultIndex];
      setHighlightedMessageId(targetId);
      setTimeout(() => messageRefs.current[targetId]?.scrollIntoView({ behavior: "smooth", block: "center" }), 100);
    } else setHighlightedMessageId(null);
  }, [searchResultIndex, messageSearchQuery, searchResultIds.length]);

  useEffect(() => { setSearchResultIndex(0); }, [messageSearchQuery]);

  const goNext = useCallback(() => { if (searchResultIds.length) setSearchResultIndex((p) => (p + 1) % searchResultIds.length); }, [searchResultIds.length]);
  const goPrev = useCallback(() => { if (searchResultIds.length) setSearchResultIndex((p) => (p - 1 + searchResultIds.length) % searchResultIds.length); }, [searchResultIds.length]);

  const handleSearchKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") { e.preventDefault(); e.shiftKey ? goPrev() : goNext(); }
    if (e.key === "Escape") { setShowSearch(false); setMessageSearchQuery(""); setHighlightedMessageId(null); }
  };

  if (!selectedConversation) {
    return (
      <div className="msg-main-area">
        <div className="msg-no-conversation">
          <MessageCircle size={56} />
          <h3>Select a conversation</h3>
          <p>Choose a conversation from the list to start messaging</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Thread Header */}
      <div className="msg-thread-header">
        <div style={{ display: "flex", alignItems: "center" }}>
          <button className="msg-back-btn" onClick={onBackToList}>
            <ArrowLeft size={20} />
            <span className="back-label">Back</span>
          </button>
          <div className="msg-thread-info">
            <h3>{selectedConversation.name || selectedConversation.otherUser?.full_name || "Conversation"}</h3>
            <span className="msg-thread-type">
              {selectedConversation.type === "dm" ? "Direct Message" : selectedConversation.type === "team" ? "Team Chat" : "Organization"}
              {isCurrentUserAdmin && selectedConversation.type === "team" && <span style={{ marginLeft: 6, color: "#93c5fd", fontSize: 10 }}>• Admin</span>}
            </span>
          </div>
        </div>
        <div className="msg-thread-actions">
          <button className={`msg-header-btn ${showSearch ? "active-btn" : ""}`} onClick={() => { setShowSearch(!showSearch); if (showSearch) { setMessageSearchQuery(""); setHighlightedMessageId(null); } }}>
            <Search size={13} /><span className="hide-mobile">{showSearch ? "Close" : "Search"}</span>
          </button>
          {(selectedConversation.type === "team" || selectedConversation.type === "everyone") && (
            <button className="msg-header-btn" onClick={() => setShowMembersModal(true)}>
              <Users size={13} /><span className="hide-mobile">Members</span>
            </button>
          )}
          {isCurrentUserAdmin && selectedConversation.type === "team" && (
            <button className={`msg-header-btn ${showGroupSettings ? "active-btn" : ""}`} onClick={() => setShowGroupSettings(!showGroupSettings)}>
              <Settings size={13} /><span className="hide-mobile">Settings</span>
            </button>
          )}
        </div>
      </div>

      {/* Search Bar */}
      {showSearch && (
        <div className="msg-search-bar">
          <div style={{ flex: 1, position: "relative", display: "flex", alignItems: "center" }}>
            <Search size={15} style={{ position: "absolute", left: 10, color: "#94a3b8" }} />
            <input
              placeholder="Search messages..."
              value={messageSearchQuery}
              onChange={(e) => setMessageSearchQuery(e.target.value)}
              onKeyDown={handleSearchKey}
              autoFocus
            />
            {messageSearchQuery && (
              <button onClick={() => { setMessageSearchQuery(""); setHighlightedMessageId(null); }} style={{ position: "absolute", right: 8, background: "none", border: "none", cursor: "pointer", color: "#94a3b8" }}>
                <X size={14} />
              </button>
            )}
          </div>
          {messageSearchQuery && (
            <div style={{ display: "flex", alignItems: "center", gap: 4, whiteSpace: "nowrap" }}>
              <span style={{ fontSize: 12, color: searchResultIds.length > 0 ? "#374151" : "#ef4444", fontWeight: 500 }}>
                {searchResultIds.length > 0 ? `${searchResultIndex + 1}/${searchResultIds.length}` : "0"}
              </span>
              <button onClick={goPrev} disabled={!searchResultIds.length} style={{ background: "none", border: "1px solid #e2e8f0", borderRadius: 4, cursor: searchResultIds.length ? "pointer" : "not-allowed", padding: 3, display: "flex", color: searchResultIds.length ? "#374151" : "#d1d5db" }}>
                <ChevronUp size={14} />
              </button>
              <button onClick={goNext} disabled={!searchResultIds.length} style={{ background: "none", border: "1px solid #e2e8f0", borderRadius: 4, cursor: searchResultIds.length ? "pointer" : "not-allowed", padding: 3, display: "flex", color: searchResultIds.length ? "#374151" : "#d1d5db" }}>
                <ChevronDown size={14} />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Group Settings */}
      {showGroupSettings && isCurrentUserAdmin && selectedConversation.type === "team" && (
        <div className="msg-group-settings">
          <button onClick={() => setShowAddMemberModal(true)} style={{ display: "flex", alignItems: "center", gap: 5, padding: "6px 12px", borderRadius: 6, border: "1px solid #10b981", background: "white", cursor: "pointer", fontSize: 12, color: "#059669", fontWeight: 600 }}>
            <UserPlus size={14} /> Add Member
          </button>
          <button onClick={() => setShowRenameModal(true)} style={{ display: "flex", alignItems: "center", gap: 5, padding: "6px 12px", borderRadius: 6, border: "1px solid #006BFF", background: "white", cursor: "pointer", fontSize: 12, color: "#006BFF", fontWeight: 600 }}>
            <Edit2 size={14} /> Rename
          </button>
          <button style={{ display: "flex", alignItems: "center", gap: 5, padding: "6px 12px", borderRadius: 6, border: "1px solid #ef4444", background: "white", cursor: "pointer", fontSize: 12, color: "#dc2626", fontWeight: 600 }}>
            <Trash2 size={14} /> Delete Group
          </button>
        </div>
      )}

      {/* Messages */}
      <div className="msg-messages-container" ref={messagesContainerRef}>
        {messages.length === 0 ? (
          <div className="msg-empty-state">
            <MessageCircle size={44} style={{ opacity: 0.4, color: "#006BFF" }} />
            <p>No messages yet. Start the conversation!</p>
          </div>
        ) : (
          messages.map((msg, index) => {
            const prevMsg = messages[index - 1];
            const isNewDay = !prevMsg || new Date(msg.created_at).toDateString() !== new Date(prevMsg.created_at).toDateString();
            const isSearchMatch = messageSearchQuery && searchResultIds.includes(msg.id);
            const isCurrentResult = highlightedMessageId === msg.id;
            const isSent = msg.sender_user_id === currentUserId;

            return (
              <React.Fragment key={msg.id}>
                {isNewDay && (
                  <div className="msg-date-divider">
                    <div className="msg-date-divider-line" />
                    <span className="msg-date-divider-text">{formatDividerDate(msg.created_at)}</span>
                  </div>
                )}
                <div
                  ref={(el) => { if (el) messageRefs.current[msg.id] = el; }}
                  className={`msg-message ${isSent ? "sent" : "received"}`}
                  style={{
                    position: "relative",
                    ...(isCurrentResult ? { background: "rgba(251,191,36,0.2)", borderLeft: "3px solid #f59e0b", borderRadius: 8, padding: 4, transition: "all 0.3s" }
                      : isSearchMatch ? { background: "rgba(251,191,36,0.08)", borderRadius: 8, padding: 4, transition: "all 0.3s" }
                      : messageSearchQuery ? { opacity: 0.4, transition: "all 0.3s" } : {}),
                  }}
                  onMouseEnter={() => setHoveredMessageId(msg.id)}
                  onMouseLeave={() => { setHoveredMessageId(null); setShowReactionPicker(null); }}
                >
                  <div className="msg-message-bubble" style={{ position: "relative" }}>
                    {/* Sender name in groups */}
                    {(selectedConversation.type === "team" || selectedConversation.type === "everyone") && !isSent && (
                      <div style={{ fontSize: 10, color: "#6b7280", marginBottom: 2, fontWeight: 600 }}>
                        {getSenderName(msg.sender_user_id)}
                      </div>
                    )}

                    {/* Reply context */}
                    {msg.replied_message_content && (
                      <div style={{ padding: "5px 8px", background: "rgba(0,0,0,0.04)", borderLeft: "2px solid #cbd5e1", marginBottom: 4, borderRadius: 3, fontSize: 11 }}>
                        <div style={{ color: "#64748b", marginBottom: 1, display: "flex", alignItems: "center", gap: 3, fontWeight: 500 }}>
                          <Reply size={9} /> {msg.replied_message_sender_name || "User"}
                        </div>
                        <div style={{ color: "#475569", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%" }}>
                          {msg.replied_message_content}
                        </div>
                      </div>
                    )}

                    {/* Action buttons on hover */}
                    {hoveredMessageId === msg.id && !msg.is_deleted && (
                      <div style={{ position: "absolute", top: -30, right: isSent ? 4 : "auto", left: !isSent ? 4 : "auto", zIndex: 100 }}>
                        {showReactionPicker === msg.id && (
                          <div className="msg-emoji-picker" style={{ position: "absolute", bottom: "100%", right: isSent ? 0 : "auto", left: !isSent ? 0 : "auto", marginBottom: 4 }}>
                            {REACTION_EMOJIS.map((emoji) => (
                              <button key={emoji} className="msg-emoji-btn" onClick={(e) => { e.stopPropagation(); setShowReactionPicker(null); onReaction(msg.id, emoji); }}>
                                {emoji}
                              </button>
                            ))}
                          </div>
                        )}
                        <div className="msg-action-bar">
                          <button className="msg-action-btn" onClick={() => setReplyingTo({ id: msg.id, content: msg.content, sender_name: isSent ? "You" : getSenderName(msg.sender_user_id) })} title="Reply">
                            <Reply size={14} />
                          </button>
                          <button className="msg-action-btn" onClick={() => setShowReactionPicker(showReactionPicker === msg.id ? null : msg.id)} title="React" style={{ color: showReactionPicker === msg.id ? "#eab308" : undefined }}>
                            <Smile size={14} />
                          </button>
                          {isSent && (Date.now() - new Date(msg.created_at).getTime()) < 5 * 60 * 1000 && (
                            <>
                              <div style={{ width: 1, height: 16, background: "#e2e8f0", margin: "0 4px" }} />
                              <button className="msg-action-btn" onClick={() => onDeleteForMe(msg.id)} title="Delete for me" style={{ fontSize: 10, fontWeight: 600, gap: 3 }}>
                                <Trash2 size={12} />
                              </button>
                              <button className="msg-action-btn" onClick={() => onDeleteForEveryone(msg.id)} title="Delete for everyone" style={{ color: "#ef4444" }}>
                                <Trash2 size={12} />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Content */}
                    <div style={{ fontStyle: msg.is_deleted ? "italic" : "normal", color: msg.is_deleted ? "#94a3b8" : "inherit", fontSize: 13 }}>
                      {msg.is_deleted ? (
                        <><Trash2 size={11} style={{ display: "inline", marginRight: 3, verticalAlign: "middle" }} />{msg.content}</>
                      ) : (
                        <MessageRenderer message={msg} currentUserId={currentUserId} allPollVotes={allPollVotes} onVote={onVote} onViewVotes={setShowVoteDetails} />
                      )}
                    </div>

                    {/* Attachments */}
                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="msg-message-attachments">
                        {msg.attachments.map((att) => (
                          <button key={att.id} className="msg-attachment-link" onClick={() => { setPreviewUrl(att.url); setPreviewFileName(att.file_name); setShowPreview(true); }}>
                            📎 {att.file_name}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Reactions */}
                    {!msg.is_deleted && messageReactions[msg.id] && Object.keys(messageReactions[msg.id]).length > 0 && (
                      <div style={{ display: "flex", gap: 4, marginTop: 4, flexWrap: "wrap", justifyContent: isSent ? "flex-end" : "flex-start" }}>
                        {Object.entries(messageReactions[msg.id]).map(([emoji, data]) => {
                          const isSelf = data.users.some((u) => u.user_id === currentUserId);
                          return (
                            <div key={emoji} className={`msg-reaction-chip ${isSelf ? "self" : ""}`} onClick={(e) => { e.stopPropagation(); onReaction(msg.id, emoji); }} title={data.users.map((u) => u.name).join(", ")}>
                              <span style={{ transform: "scale(1.05)", display: "inline-block" }}>{emoji}</span>
                              {data.count > 1 && <span style={{ fontSize: 10, color: isSelf ? "#006BFF" : "#64748b", fontWeight: 700, marginLeft: 3 }}>{data.count}</span>}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Timestamp */}
                    <div className="msg-message-time">
                      {new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      {isSent && (
                        <span style={{ marginLeft: 3, display: "inline-flex", verticalAlign: "middle" }}>
                          <svg width="14" height="10" viewBox="0 0 16 11" fill="none" style={{ color: "#006BFF" }}>
                            <path d="M11.071 0.929L4.5 7.5L1.929 4.929" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M14.071 0.929L7.5 7.5L6.5 6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </React.Fragment>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Modals */}
      {showMembersModal && (
        <MembersModal members={currentMembers} currentUserId={currentUserId} isCurrentUserAdmin={isCurrentUserAdmin} isTeamChat={selectedConversation.type === "team"} onClose={() => setShowMembersModal(false)} />
      )}
      {showAddMemberModal && (
        <AddMemberModal orgUsers={orgUsers} currentMembers={currentMembers} onClose={() => setShowAddMemberModal(false)} onAdd={() => {}} />
      )}
      {showRenameModal && (
        <RenameGroupModal currentName={selectedConversation.name} onClose={() => setShowRenameModal(false)} onRename={() => setShowRenameModal(false)} />
      )}
      {viewingReactionsFor && messageReactions[viewingReactionsFor] && (
        <ReactionDetailsModal reactions={messageReactions[viewingReactionsFor]} onClose={() => setViewingReactionsFor(null)} currentUserId={currentUserId} />
      )}
      {showVoteDetails && (
        <VoteDetailsModal message={messages.find((m) => m.id === showVoteDetails)} votes={allPollVotes[showVoteDetails] || []} onClose={() => setShowVoteDetails(null)} />
      )}
      {showPreview && previewUrl && (
        <DocumentViewerModal url={previewUrl} fileName={previewFileName || "Attachment"} onClose={() => { setShowPreview(false); setPreviewUrl(""); setPreviewFileName(""); }} />
      )}
    </>
  );
}

