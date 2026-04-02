import React from "react";
import { BarChart2, CheckCircle2 } from "lucide-react";
import UserAvatar from "./UserAvatar";
import type { Message, PollVote } from "./types";

/* ═══════════════════════════════════════════
   Text Renderer – renders text with URLs
   ═══════════════════════════════════════════ */
function TextRenderer({ message }: { message: Message }) {
  const content = message.content;
  if (!content) return null;
  const urlPattern = /(https?:\/\/[^\s]+)/g;
  const lines = content.split("\n");
  return (
    <span>
      {lines.map((line, li) => (
        <React.Fragment key={li}>
          {line.split(urlPattern).map((part, i) =>
            part.match(urlPattern) ? (
              <a
                key={i}
                href={part}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "#006BFF", textDecoration: "underline", fontWeight: 500, wordBreak: "break-all" }}
              >
                {part}
              </a>
            ) : (
              part
            )
          )}
          {li < lines.length - 1 && <br />}
        </React.Fragment>
      ))}
    </span>
  );
}

/* ═══════════════════════════════════════════
   Poll Content – interactive poll UI
   ═══════════════════════════════════════════ */
function PollContent({
  msg,
  votes,
  onVote,
  currentUserId,
  onViewVotes,
}: {
  msg: Message;
  votes: PollVote[];
  onVote: (idx: number) => void;
  currentUserId: string;
  onViewVotes: () => void;
}) {
  const totalVotes = votes.length;
  const options = (msg.poll_options || []).map((option, idx) => {
    const votesForOption = votes.filter((v) => v.option_index === idx);
    return {
      text: option,
      count: votesForOption.length,
      percentage: totalVotes > 0 ? (votesForOption.length / totalVotes) * 100 : 0,
      isVoted: votesForOption.some((v) => v.user_id === currentUserId),
      voters: votesForOption.slice(0, 3).map((v) => ({
        full_name: v.profiles?.full_name || "User",
        avatar_url: v.profiles?.avatar_url,
      })),
    };
  });

  return (
    <div className="msg-poll-container">
      <div className="msg-poll-question">{msg.poll_question}</div>
      <div className="msg-poll-info">
        <BarChart2 size={14} />
        {totalVotes} {totalVotes === 1 ? "vote" : "votes"} •{" "}
        {msg.allow_multiple_answers ? "Multiple answers" : "Select one"}
      </div>
      {options.map((opt, idx) => (
        <div key={idx} className="msg-poll-option" onClick={() => onVote(idx)}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
              {opt.isVoted ? (
                <CheckCircle2 size={16} color="#006BFF" />
              ) : (
                <div style={{ width: 16, height: 16, border: "1px solid #94a3b8", borderRadius: "50%" }} />
              )}
              {opt.text}
            </div>
            <span style={{ fontSize: 12, fontWeight: 600, color: "#64748b" }}>{opt.count}</span>
          </div>
          <div className="msg-poll-progress">
            <div className="msg-poll-progress-fill" style={{ width: `${opt.percentage}%` }} />
          </div>
        </div>
      ))}
      <button
        onClick={onViewVotes}
        style={{
          marginTop: 8,
          fontSize: 12,
          color: "#006BFF",
          background: "none",
          border: "none",
          cursor: "pointer",
          fontWeight: 600,
        }}
      >
        View votes
      </button>
    </div>
  );
}

/* ═══════════════════════════════════════════
   Message Renderer – strategy dispatcher
   ═══════════════════════════════════════════ */
interface RendererProps {
  message: Message;
  currentUserId: string;
  allPollVotes: Record<string, PollVote[]>;
  onVote: (messageId: string, optionIndex: number, allowMultiple?: boolean) => void;
  onViewVotes: (messageId: string) => void;
}

export default function MessageRenderer({ message, currentUserId, allPollVotes, onVote, onViewVotes }: RendererProps) {
  if (message.is_poll) {
    return (
      <PollContent
        msg={message}
        votes={allPollVotes?.[message.id] || []}
        onVote={(idx) => onVote(message.id, idx, message.allow_multiple_answers)}
        currentUserId={currentUserId}
        onViewVotes={() => onViewVotes(message.id)}
      />
    );
  }
  return <TextRenderer message={message} />;
}

