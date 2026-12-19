import { useCallback, useEffect, useRef, useState } from "react";
import {
  getStaffConversationMessages,
  sendStaffConversationMessage,
  markStaffConversationAsRead,
} from "../services/api";

/**
 * Design tokens (shared with the sidebar, topbar and login pages)
 * ink     #0F2F2C  staff message bubbles, primary button
 * mint    #E3F1EC  open-status tint
 * amber   #F2B84B  focus accent
 * paper   #F3F6F4  message area background
 * line    #D9DFDB  borders
 * muted   #5E6B68  secondary text
 * Type: Newsreader (panel title), Figtree (interface)
 */

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,500;6..72,600&display=swap');";

const getMessageList = (response) => {
  if (Array.isArray(response?.messages)) return response.messages;
  if (Array.isArray(response?.data?.messages)) return response.data.messages;
  if (Array.isArray(response?.data)) return response.data;
  return [];
};

const formatMessageTime = (date) => {
  if (!date) return "";

  return new Date(date).toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const getSenderName = (message) => {
  const sender = message?.sender;

  if (!sender) {
    return message?.senderType === "member" ? "Member" : "Advocate";
  }

  const name = [sender.firstName, sender.lastName].filter(Boolean).join(" ");

  return name || sender.name || sender.email || "User";
};

const svgProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": "true",
};

function RefreshIcon({ spinning }) {
  return (
    <svg
      {...svgProps}
      className={
        "h-4 w-4 " + (spinning ? "animate-spin motion-reduce:animate-none" : "")
      }
    >
      <path d="M20 11a8 8 0 0 0-14.3-4.5L4 8.5" />
      <path d="M4 4v4.5h4.5" />
      <path d="M4 13a8 8 0 0 0 14.3 4.5l1.7-2" />
      <path d="M20 20v-4.5h-4.5" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg {...svgProps} className="h-4 w-4">
      <path d="M21 3 10.5 13.5" />
      <path d="m21 3-6.5 18-4-7.5L3 9.5 21 3Z" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg
      className="h-4 w-4 animate-spin motion-reduce:animate-none"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeOpacity="0.3"
        strokeWidth="3"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function StaffConversationPanel({
  caseId,
  advocateAssigned = false,
}) {
  const [messages, setMessages] = useState([]);
  const [conversationStatus, setConversationStatus] = useState("open");
  const [messageText, setMessageText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // The scrolling message list. We scroll this element only, never the page.
  const messageListRef = useRef(null);
  const hasScrolledRef = useRef(false);

  const loadMessages = useCallback(async () => {
    if (!caseId) return;

    try {
      setLoading(true);
      setError("");

      const response = await getStaffConversationMessages(caseId);

      setMessages(getMessageList(response));

      const status =
        response?.conversation?.status || response?.data?.conversation?.status;

      if (status) {
        setConversationStatus(status);
      }

      await markStaffConversationAsRead(caseId);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load conversation messages.",
      );
    } finally {
      setLoading(false);
    }
  }, [caseId]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  // Keep the newest message in view by scrolling the list itself.
  // scrollIntoView() on a sentinel also scrolls the whole page, which
  // pulls the viewport away from wherever the staff member was reading.
  useEffect(() => {
    const list = messageListRef.current;

    if (!list || messages.length === 0) return;

    const prefersReducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    )?.matches;

    list.scrollTo({
      top: list.scrollHeight,
      // Jump on first load, animate for messages that arrive afterwards.
      behavior:
        hasScrolledRef.current && !prefersReducedMotion ? "smooth" : "auto",
    });

    hasScrolledRef.current = true;
  }, [messages]);

  const handleSendMessage = async (event) => {
    event.preventDefault();

    const content = messageText.trim();

    if (!content || sending) return;

    try {
      setSending(true);
      setError("");
      setSuccess("");

      const response = await sendStaffConversationMessage(caseId, content);

      const sentMessage = response?.data || response?.messageData;

      if (sentMessage && typeof sentMessage === "object") {
        setMessages((current) => [...current, sentMessage]);
      } else {
        await loadMessages();
      }

      setMessageText("");
      setSuccess("Message sent.");

      await markStaffConversationAsRead(caseId);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to send message. Please try again.",
      );
    } finally {
      setSending(false);
    }
  };

  const conversationClosed = conversationStatus === "closed";
  const canSend = advocateAssigned && !conversationClosed;

  return (
    <section
      className="overflow-hidden rounded-xl border border-[#D9DFDB] bg-white"
      style={{ fontFamily: "'Figtree', ui-sans-serif, system-ui, sans-serif" }}
    >
      <style>{FONT_IMPORT}</style>

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D9DFDB] px-5 py-4">
        <div className="min-w-0">
          <h2
            className="text-[1.25rem] leading-tight tracking-tight text-[#14201E]"
            style={{
              fontFamily: "'Newsreader', Georgia, serif",
              fontWeight: 600,
            }}
          >
            Member conversation
          </h2>
          <p className="mt-0.5 text-[14px] text-[#5E6B68]">
            Message the member assigned to this consultation.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold " +
              (conversationClosed
                ? "bg-[#EEF1EF] text-[#5E6B68]"
                : "bg-[#E3F1EC] text-[#14594F]")
            }
          >
            <span
              className={
                "h-1.5 w-1.5 rounded-full " +
                (conversationClosed ? "bg-[#8A9693]" : "bg-[#1F9E86]")
              }
              aria-hidden="true"
            />
            {conversationClosed ? "Closed" : "Open"}
          </span>

          <button
            type="button"
            onClick={loadMessages}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-[#D9DFDB] px-3 py-2 text-[14px] font-medium text-[#3E4C49] transition-colors hover:border-[#B5C0BC] hover:bg-[#F3F6F4] hover:text-[#0F2F2C] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/40 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshIcon spinning={loading} />
            {loading ? "Refreshing" : "Refresh"}
          </button>
        </div>
      </div>

      {!advocateAssigned && (
        <div
          className="flex items-start gap-3 border-b border-[#F0D9A6] bg-[#FDF6E3] px-5 py-3 text-[14px] leading-5 text-[#7A5A12]"
          role="status"
        >
          <svg {...svgProps} className="mt-0.5 h-4 w-4 shrink-0">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7.5v5M12 16.2h.01" />
          </svg>
          <span>
            Assign an advocate to this consultation before messaging the member.
          </span>
        </div>
      )}

      {/* Messages: sizes to its content, scrolls once it passes 420px */}
      <div
        ref={messageListRef}
        className="max-h-[420px] min-h-[160px] space-y-4 overflow-y-auto overscroll-contain bg-[#F3F6F4] px-5 py-5"
        role="log"
        aria-live="polite"
        aria-label="Conversation messages"
      >
        {loading && messages.length === 0 ? (
          <div className="flex items-center justify-center gap-2.5 py-10 text-[14px] text-[#5E6B68]">
            <Spinner />
            Loading conversation
          </div>
        ) : error && messages.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-[14px] text-red-700" role="alert">
              {error}
            </p>
            <button
              type="button"
              onClick={loadMessages}
              className="mt-3 rounded-md px-2 py-1 text-[14px] font-semibold text-[#0F2F2C] underline underline-offset-4 hover:text-[#1B4A45] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/40"
            >
              Try again
            </button>
          </div>
        ) : messages.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-[15px] font-semibold text-[#14201E]">
              No messages yet
            </p>
            <p className="mt-1 text-[14px] text-[#5E6B68]">
              Send the first message to start the conversation.
            </p>
          </div>
        ) : (
          messages.map((message, index) => {
            const isStaff = message.senderType === "staff";

            return (
              <div
                key={message._id || message.id || index}
                className={`flex ${isStaff ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={
                    "max-w-[85%] px-4 py-3 sm:max-w-[75%] " +
                    (isStaff
                      ? "rounded-2xl rounded-br-md bg-[#0F2F2C] text-white"
                      : "rounded-2xl rounded-bl-md border border-[#D9DFDB] bg-white text-[#14201E]")
                  }
                >
                  <p
                    className={
                      "mb-1 text-[12px] font-semibold " +
                      (isStaff ? "text-[#8ED6C0]" : "text-[#5E6B68]")
                    }
                  >
                    {isStaff ? "You" : getSenderName(message)}
                  </p>

                  <p className="whitespace-pre-wrap break-words text-[14px] leading-6">
                    {message.content}
                  </p>

                  <p
                    className={
                      "mt-2 text-right text-[11px] " +
                      (isStaff ? "text-[#9DBBB4]" : "text-[#8A9693]")
                    }
                  >
                    {formatMessageTime(message.createdAt)}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {error && messages.length > 0 && (
        <p
          className="border-t border-red-100 bg-red-50 px-5 py-2.5 text-[14px] text-red-700"
          role="alert"
        >
          {error}
        </p>
      )}

      {success && (
        <p
          className="border-t border-[#CFE6DE] bg-[#E3F1EC] px-5 py-2.5 text-[14px] text-[#14594F]"
          role="status"
        >
          {success}
        </p>
      )}

      {/* Composer */}
      <form
        onSubmit={handleSendMessage}
        className="border-t border-[#D9DFDB] bg-white p-4"
      >
        <label htmlFor="staff-message" className="sr-only">
          Message to member
        </label>

        <div className="flex items-end gap-3">
          <textarea
            id="staff-message"
            value={messageText}
            onChange={(event) => {
              setMessageText(event.target.value);
              if (success) setSuccess("");
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                handleSendMessage(event);
              }
            }}
            rows={2}
            maxLength={5000}
            disabled={!canSend || sending}
            placeholder={
              !advocateAssigned
                ? "Assign an advocate first"
                : conversationClosed
                  ? "This conversation is closed"
                  : "Write a message"
            }
            className="min-h-[58px] flex-1 resize-none rounded-lg border border-[#D9DFDB] bg-white px-4 py-3 text-[14px] leading-6 text-[#14201E] placeholder:text-[#8A9693] transition-colors hover:border-[#B5C0BC] focus:border-[#0F2F2C] focus:outline-none focus:ring-4 focus:ring-[#F2B84B]/30 disabled:cursor-not-allowed disabled:bg-[#F1F4F2] disabled:text-[#8A9693]"
          />

          <button
            type="submit"
            disabled={!canSend || sending || !messageText.trim()}
            className="flex h-[58px] items-center gap-2 rounded-lg bg-[#0F2F2C] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#1B4A45] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {sending ? <Spinner /> : <SendIcon />}
            {sending ? "Sending" : "Send"}
          </button>
        </div>

        <div className="mt-2 flex items-center justify-between gap-3 text-[12px] text-[#8A9693]">
          <p>Enter to send. Shift + Enter for a new line.</p>
          <p>{messageText.length}/5000</p>
        </div>
      </form>
    </section>
  );
}
