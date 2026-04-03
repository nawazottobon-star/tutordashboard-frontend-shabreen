import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  MessageCircle, Users, Search, X, Trash2, Settings,
  UserPlus, Edit2, Reply, Smile, ChevronUp, ChevronDown, ArrowLeft,
  Pin, PinOff, Copy, Forward, CheckSquare, Check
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
  onPinMessage: (messageId: string) => void;
  onBackToList?: () => void;
}

const REACTION_EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🎉", "🔥", "👏"];

export default function ChatWindow({
  selectedConversation, messages, currentUserId, orgUsers,
  isCurrentUserAdmin, currentMembers, messageReactions, allPollVotes,
  replyingTo, setReplyingTo, onReaction, onVote, onDeleteForMe, onDeleteForEveryone,
  onPinMessage, onBackToList,
}: ChatWindowProps) {
  const [hoveredMessageId, setHoveredMessageId] = useState<string | null>(null);
  const [showReactionPicker, setShowReactionPicker] = useState<string | null>(null);
  const [viewingReactionsFor, setViewingReactionsFor] = useState<string | null>(null);
  const [showDeleteMenu, setShowDeleteMenu] = useState<string | null>(null);
  const [showSearch, setShowSearch] = useState(false);
  const [messageSearchQuery, setMessageSearchQuery] = useState("");
  const [searchResultIndex, setSearchResultIndex] = useState(0);
  const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);
  const [showGroupSettings, setShowGroupSettings] = useState(false);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [showVoteDetails, setShowVoteDetails] = useState<string | null>(null);
  const [copyFeedbackId, setCopyFeedbackId] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewFileName, setPreviewFileName] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number, y: number, msgId: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messageRefs = useRef<Record<string, HTMLDivElement>>({});
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const prevConversationIdRef = useRef<string | null>(null);
  const prevMessagesCountRef = useRef(messages.length);
  useEffect(() => {
    const isNewConversation = selectedConversation?.id !== prevConversationIdRef.current;
    const isNewMessage = messages.length > prevMessagesCountRef.current;

    if (isNewConversation) {
      prevConversationIdRef.current = selectedConversation?.id ?? null;
      prevMessagesCountRef.current = messages.length;
      setTimeout(() => {
        if (messagesContainerRef.current) {
          messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
        }
      }, 50);
    } else if (isNewMessage) {
      prevMessagesCountRef.current = messages.length;
      if (messagesContainerRef.current) {
        messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
      }
    }
    prevMessagesCountRef.current = messages.length;
  }, [messages.length, selectedConversation?.id]);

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

  useEffect(() => {
    const handleGlobalClick = () => setContextMenu(null);
    window.addEventListener("click", handleGlobalClick);
    return () => window.removeEventListener("click", handleGlobalClick);
  }, []);

  const handleContextMenu = (e: React.MouseEvent, msgId: string) => {
    e.preventDefault();
    const menuWidth = 210;
    const menuHeight = 320;
    let x = e.clientX;
    let y = e.clientY;

    if (x + menuWidth > window.innerWidth) x -= menuWidth;
    if (y + menuHeight > window.innerHeight) y -= menuHeight;

    setContextMenu({ x, y, msgId });
  };

  const goNext = useCallback(() => { if (searchResultIds.length) setSearchResultIndex((p) => (p + 1) % searchResultIds.length); }, [searchResultIds.length]);
  const goPrev = useCallback(() => { if (searchResultIds.length) setSearchResultIndex((p) => (p - 1 + searchResultIds.length) % searchResultIds.length); }, [searchResultIds.length]);

  const handleSearchKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") { e.preventDefault(); e.shiftKey ? goPrev() : goNext(); }
    if (e.key === "Escape") { setShowSearch(false); setMessageSearchQuery(""); setHighlightedMessageId(null); }
  };

  const pinnedMessages = messages.filter((m) => m.is_pinned && !m.is_deleted && m.conversation_id === selectedConversation?.id);

  const scrollToMessage = (msgId: string) => {
    const target = messageRefs.current[msgId];
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      setHighlightedMessageId(msgId);
      setTimeout(() => setHighlightedMessageId(null), 2000);
    }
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

      {/* Pinned Messages Header */}
      {pinnedMessages.length > 0 && (
        <div className="msg-pinned-header">
          <div className="msg-pinned-icon"><Pin size={14} fill="currentColor" /></div>
          <div className="msg-pinned-list">
            {pinnedMessages.map((pm) => {
              const senderName = pm.sender_user_id === currentUserId ? "You" : getSenderName(pm.sender_user_id);
              return (
                <button key={pm.id} className="msg-pinned-item" onClick={() => scrollToMessage(pm.id)}>
                  <span className="msg-pinned-sender">{senderName}:</span>
                  <span className="msg-pinned-text">{pm.content || "Pinned message"}</span>
                </button>
              );
            })}
          </div>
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
          messages.map((msg, idx) => {
            const prevMsg = messages[idx - 1];
            const isNewDay = !prevMsg || new Date(msg.created_at).toDateString() !== new Date(prevMsg.created_at).toDateString();
            const isSearchMatch = messageSearchQuery && searchResultIds.includes(msg.id);
            const isCurrentResult = highlightedMessageId === msg.id;
            const isSent = msg.sender_user_id === currentUserId;
            const showTopMenu = idx < 2; // Open DOWN for the first two messages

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
                  onMouseLeave={() => { setHoveredMessageId(null); setShowReactionPicker(null); setShowDeleteMenu(null); }}
                  onContextMenu={(e) => handleContextMenu(e, msg.id)}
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

                    {/* Hover Action: Reaction icon on the SIDE */}
                    {hoveredMessageId === msg.id && !msg.is_deleted && (
                      <div className="msg-side-action" style={{
                        position: "absolute",
                        top: "50%",
                        transform: "translateY(-50%)",
                        [isSent ? "left" : "right"]: "-45px",
                        zIndex: 100
                      }}>
                        <div style={{ position: "relative" }}>
                          {showReactionPicker === msg.id && (
                            <div className="msg-emoji-picker-centered" style={{
                              position: "absolute",
                              bottom: "calc(100% + 12px)",
                              left: "50%",
                              transform: "translateX(-50%)",
                              zIndex: 101,
                              minWidth: "180px",
                              display: "flex",
                              justifyContent: "center"
                            }} onClick={(e) => e.stopPropagation()}>
                              {REACTION_EMOJIS.slice(0, 6).map((emoji) => (
                                <button key={emoji} className="msg-emoji-btn" onClick={(e) => { e.stopPropagation(); setShowReactionPicker(null); onReaction(msg.id, emoji); }}>
                                  {emoji}
                                </button>
                              ))}
                            </div>
                          )}
                          <div className="msg-action-bar-side">
                            <button className="msg-action-btn-circle" onClick={(e) => { e.stopPropagation(); setShowReactionPicker(showReactionPicker === msg.id ? null : msg.id); }} title="React">
                              <Smile size={20} />
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Content */}
                    <div style={{
                      fontStyle: msg.is_deleted ? "italic" : "normal",
                      color: msg.is_deleted ? "#94a3b8" : "inherit",
                      fontSize: 13,
                      overflowWrap: "anywhere",
                      wordBreak: "break-word"
                    }}>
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

                    {/* Floating Reaction Pill */}
                    {!msg.is_deleted && messageReactions[msg.id] && Object.keys(messageReactions[msg.id]).length > 0 && (
                      <div className="msg-floating-reactions" style={{
                        position: "absolute",
                        bottom: -15,
                        [isSent ? "right" : "left"]: 12,
                        zIndex: 10
                      }}>
                        {Object.entries(messageReactions[msg.id]).map(([emoji, data]) => {
                          const isSelf = data.users.some((u) => u.user_id === currentUserId);
                          return (
                            <div key={emoji} className={`msg-reaction-pill ${isSelf ? "self" : ""}`} onClick={(e) => { e.stopPropagation(); onReaction(msg.id, emoji); }} title={data.users.map((u) => u.name).join(", ")}>
                              <span className="msg-reaction-emoji">{emoji}</span>
                              {data.count > 1 && <span className="msg-reaction-count">{data.count}</span>}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Timestamp & Status */}
                    <div className="msg-message-time">
                      {new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      {isSent && (
                        <span className={`msg-status-indicator ${msg.status || "sent"}`} style={{ marginLeft: 4, display: "inline-flex", verticalAlign: "middle" }}>
                          {msg.status === "seen" ? (
                            <svg width="15" height="11" viewBox="0 0 16 11" fill="none" style={{ color: "#006BFF" }}>
                              <path d="M11.071 0.929L4.5 7.5L1.929 4.929" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                              <path d="M14.071 0.929L7.5 7.5L6.5 6.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          ) : msg.status === "delivered" ? (
                            <svg width="15" height="11" viewBox="0 0 16 11" fill="none" style={{ color: "#94a3b8" }}>
                              <path d="M11.071 0.929L4.5 7.5L1.929 4.929" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                              <path d="M14.071 0.929L7.5 7.5L6.5 6.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          ) : (
                            <svg width="11" height="10" viewBox="0 0 16 11" fill="none" style={{ color: "#94a3b8" }}>
                              <path d="M11.071 0.929L4.5 7.5L1.929 4.929" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          )}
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
        <AddMemberModal orgUsers={orgUsers} currentMembers={currentMembers} onClose={() => setShowAddMemberModal(false)} onAdd={() => { }} />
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
      {/* Custom Context Menu */}
      {contextMenu && (
        <div className="msg-context-menu" style={{ position: "fixed", top: contextMenu.y, left: contextMenu.x, zIndex: 1000 }} onClick={(e) => e.stopPropagation()}>
          {(() => {
            const msg = messages.find(m => m.id === contextMenu.msgId);
            if (!msg) return null;
            const isMe = msg.sender_user_id === currentUserId;
            const canEdit = isMe && (Date.now() - new Date(msg.created_at).getTime()) < 2 * 60 * 1000;
            const canDeleteForEveryone = isMe && msg.status !== "seen";

            return (
              <>
                <button className="msg-context-item" onClick={() => { setReplyingTo({ id: msg.id, content: msg.content, sender_name: isMe ? "You" : getSenderName(msg.sender_user_id) }); setContextMenu(null); }}>
                  <Reply size={14} /> Reply
                </button>
                <button className="msg-context-item" onClick={() => {
                  navigator.clipboard.writeText(msg.content || "");
                  setCopyFeedbackId(msg.id);
                  setTimeout(() => setCopyFeedbackId(null), 2000);
                  setTimeout(() => setContextMenu(null), 300);
                }}>
                  {copyFeedbackId === msg.id ? (
                    <><Check size={14} color="#22c55e" /> Copied!</>
                  ) : (
                    <><Copy size={14} /> Copy Message</>
                  )}
                </button>
                <button className="msg-context-item" onClick={() => { console.log("Forward", msg.id); setContextMenu(null); }}>
                  <Forward size={14} /> Forward
                </button>
                {canEdit && (
                  <button className="msg-context-item" onClick={() => { console.log("Edit", msg.id); setContextMenu(null); }}>
                    <Edit2 size={14} /> Edit
                  </button>
                )}
                <button className="msg-context-item" onClick={() => { onPinMessage(msg.id); setContextMenu(null); }}>
                  <Pin size={14} /> {msg.is_pinned ? "Unpin" : "Pin"}
                </button>
                <button className="msg-context-item" onClick={() => { console.log("Select", msg.id); setContextMenu(null); }}>
                  <CheckSquare size={14} /> Select
                </button>
                <div className="msg-context-divider" />
                <button className="msg-context-item danger" onClick={() => { onDeleteForMe(msg.id); setContextMenu(null); }}>
                  <Trash2 size={14} /> Delete for me
                </button>
                {canDeleteForEveryone && (
                  <button className="msg-context-item danger" onClick={() => { onDeleteForEveryone(msg.id); setContextMenu(null); }}>
                    <Trash2 size={14} /> Delete for everyone
                  </button>
                )}
              </>
            );
          })()}
        </div>
      )}
    </>
  );
}

