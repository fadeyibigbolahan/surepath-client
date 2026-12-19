import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  CheckCheck,
  Clock,
  Loader2,
  MessageCircle,
  RefreshCw,
  Send,
  ShieldCheck,
  UserRound,
  XCircle,
} from "lucide-react";

import {
  getMemberConversations,
  getMemberConversationMessages,
  sendMemberConversationMessage,
  markMemberConversationAsRead,
} from "../../services/api";

/**
 * Design tokens (shared with the staff conversation panel and member portal)
 * ink     #0F2F2C  your messages, primary button, unread badge
 * mint    #E3F1EC  avatars, open status
 * teal    #1F9E86  open dot, loading spinner
 * amber   #F2B84B  active conversation edge + focus accent
 * paper   #F3F6F4  message area background
 * line    #D9DFDB  borders
 * muted   #5E6B68  secondary text
 * Type: Newsreader (titles), Figtree (interface)
 */

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,500;6..72,600&display=swap');";

const serif = { fontFamily: "'Newsreader', Georgia, serif", fontWeight: 600 };

const getInitials = (firstName, lastName) => {
  return `${firstName?.[0] || ""}${lastName?.[0] || ""}`.toUpperCase() || "A";
};

const formatDate = (date) => {
  if (!date) return "";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) return "";

  return value.toLocaleDateString([], {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (date) => {
  if (!date) return "";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) return "";

  return value.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatConversationTime = (date) => {
  if (!date) return "";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) return "";

  const today = new Date();

  const isToday =
    value.getDate() === today.getDate() &&
    value.getMonth() === today.getMonth() &&
    value.getFullYear() === today.getFullYear();

  return isToday ? formatTime(date) : formatDate(date);
};

const getAdvocateName = (advocate) => {
  if (!advocate) return "Awaiting assignment";

  return `${advocate.firstName || ""} ${advocate.lastName || ""}`.trim();
};

const EmptyState = ({ title, description, icon: Icon = MessageCircle }) => (
  <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#E3F1EC] text-[#0F2F2C]">
      <Icon size={22} aria-hidden="true" />
    </div>

    <h3 className="text-[15px] font-semibold text-[#14201E]">{title}</h3>

    <p className="mt-1 max-w-sm text-[14px] leading-6 text-[#5E6B68]">
      {description}
    </p>
  </div>
);

function Avatar({ advocate, size = "h-11 w-11" }) {
  return (
    <div
      className={`flex ${size} shrink-0 items-center justify-center rounded-full bg-[#E3F1EC] text-[14px] font-semibold text-[#0F2F2C]`}
      aria-hidden="true"
    >
      {advocate ? (
        getInitials(advocate.firstName, advocate.lastName)
      ) : (
        <UserRound size={19} />
      )}
    </div>
  );
}

function StatusPill({ open }) {
  return (
    <span
      className={
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-semibold " +
        (open ? "bg-[#E3F1EC] text-[#14594F]" : "bg-[#EEF1EF] text-[#5E6B68]")
      }
    >
      <span
        className={
          "h-1.5 w-1.5 rounded-full " + (open ? "bg-[#1F9E86]" : "bg-[#8A9693]")
        }
        aria-hidden="true"
      />
      {open ? "Open" : "Closed"}
    </span>
  );
}

export default function MemberMessagesPage() {
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);

  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState("");

  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  const loadConversations = useCallback(async () => {
    try {
      setError("");

      const response = await getMemberConversations();

      if (!response?.success) {
        throw new Error("Unable to load your conversations.");
      }

      setConversations(response.conversations || []);

      return response.conversations || [];
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load conversations.",
      );

      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMessages = useCallback(async (caseId) => {
    try {
      setMessagesLoading(true);
      setError("");

      const response = await getMemberConversationMessages(caseId);

      const loadedMessages = response.messages || [];

      setMessages(loadedMessages);

      await markMemberConversationAsRead(caseId);

      return loadedMessages;
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to retrieve conversation messages.",
      );

      return null;
    } finally {
      setMessagesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages]);

  const openConversation = async (conversation) => {
    setSelectedConversation(conversation);
    setMessages([]);

    await loadMessages(conversation.consultationCaseId);
    await loadConversations();
  };

  const closeConversation = () => {
    setSelectedConversation(null);
    setMessages([]);
    setMessageText("");
    setError("");
  };

  const handleSendMessage = async (event) => {
    event.preventDefault();

    const content = messageText.trim();

    if (!content || !selectedConversation || sending) return;

    if (content.length > 5000) {
      setError("Messages cannot exceed 5,000 characters.");
      return;
    }

    try {
      setSending(true);
      setError("");

      const response = await sendMemberConversationMessage(
        selectedConversation.consultationCaseId,
        content,
      );

      if (!response?.success) {
        throw new Error(response?.message || "Unable to send message.");
      }

      const sentMessage = response.data;

      if (sentMessage) {
        setMessages((previous) => [...previous, sentMessage]);
      } else {
        await loadMessages(selectedConversation.consultationCaseId);
      }

      setMessageText("");

      await loadConversations();
      inputRef.current?.focus();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to send your message.",
      );
    } finally {
      setSending(false);
    }
  };

  const refreshPage = async () => {
    const updated = await loadConversations();

    if (!updated || !selectedConversation) return;

    const latest = updated.find(
      (item) =>
        item.consultationCaseId?.toString() ===
        selectedConversation.consultationCaseId?.toString(),
    );

    if (latest) {
      setSelectedConversation(latest);
      await loadMessages(latest.consultationCaseId);
    }
  };

  const totalUnread = conversations.reduce(
    (total, conversation) => total + (conversation.unreadCount || 0),
    0,
  );

  const conversationOpen = selectedConversation?.conversationStatus === "open";

  return (
    <div
      className="space-y-4"
      style={{ fontFamily: "'Figtree', ui-sans-serif, system-ui, sans-serif" }}
    >
      <style>{FONT_IMPORT}</style>

      {/* ERROR */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[14px] leading-5 text-red-800"
        >
          <XCircle
            size={18}
            className="mt-0.5 shrink-0 text-red-600"
            aria-hidden="true"
          />
          <p>{error}</p>
        </div>
      )}

      {/* MAIN MESSAGING AREA */}
      <div className="grid h-[calc(100dvh-8rem)] min-h-[520px] grid-cols-1 grid-rows-[minmax(0,1fr)] overflow-hidden rounded-xl border border-[#D9DFDB] bg-white lg:grid-cols-[340px_minmax(0,1fr)]">
        {/* CONVERSATION LIST */}
        <aside
          aria-label="Conversations"
          className={`min-h-0 flex-col border-[#D9DFDB] lg:border-r ${
            selectedConversation ? "hidden lg:flex" : "flex"
          }`}
        >
          <div className="flex items-start justify-between gap-3 border-b border-[#D9DFDB] px-5 py-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2
                  className="text-[1.125rem] leading-tight tracking-tight text-[#14201E]"
                  style={serif}
                >
                  Your conversations
                </h2>

                {totalUnread > 0 && (
                  <span className="rounded-full bg-[#0F2F2C] px-2 py-0.5 text-[11px] font-semibold text-white">
                    {totalUnread} unread
                  </span>
                )}
              </div>

              <p className="mt-0.5 text-[13px] text-[#5E6B68]">
                Each consultation has its own conversation.
              </p>
            </div>

            <button
              type="button"
              onClick={refreshPage}
              disabled={loading || messagesLoading}
              aria-label="Refresh conversations"
              className="-mr-1.5 shrink-0 rounded-lg p-2 text-[#5E6B68] transition-colors hover:bg-[#EEF2F0] hover:text-[#0F2F2C] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/40 disabled:opacity-50"
            >
              <RefreshCw
                size={17}
                className={
                  loading || messagesLoading
                    ? "animate-spin motion-reduce:animate-none"
                    : ""
                }
                aria-hidden="true"
              />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex min-h-[240px] items-center justify-center gap-2.5 text-[14px] text-[#5E6B68]">
                <Loader2
                  className="animate-spin text-[#1F9E86] motion-reduce:animate-none"
                  size={20}
                  aria-hidden="true"
                />
                Loading conversations
              </div>
            ) : conversations.length === 0 ? (
              <EmptyState
                title="No conversations yet"
                description="Your consultation conversations will appear here when they are available."
              />
            ) : (
              <ul className="divide-y divide-[#E8EDEA]">
                {conversations.map((conversation) => {
                  const active =
                    selectedConversation?.consultationCaseId?.toString() ===
                    conversation.consultationCaseId?.toString();

                  const advocate = conversation.advocate;
                  const unread = conversation.unreadCount > 0;

                  return (
                    <li key={conversation.id}>
                      <button
                        type="button"
                        onClick={() => openConversation(conversation)}
                        aria-current={active ? "true" : undefined}
                        className={
                          "relative w-full px-5 py-4 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F2B84B] " +
                          (active ? "bg-[#EEF5F2]" : "hover:bg-[#F7F9F8]")
                        }
                      >
                        {active && (
                          <span
                            className="absolute inset-y-3 left-0 w-[3px] rounded-r-full bg-[#F2B84B]"
                            aria-hidden="true"
                          />
                        )}

                        <div className="flex items-start gap-3">
                          <Avatar advocate={advocate} />

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <h3
                                className={
                                  "truncate text-[14px] text-[#14201E] " +
                                  (unread ? "font-bold" : "font-semibold")
                                }
                              >
                                {conversation.title || "Consultation"}
                              </h3>

                              <span className="shrink-0 text-[12px] text-[#8A9693]">
                                {formatConversationTime(
                                  conversation.lastMessageAt,
                                )}
                              </span>
                            </div>

                            <p className="mt-0.5 truncate text-[13px] text-[#5E6B68]">
                              {getAdvocateName(advocate)}
                            </p>

                            <div className="mt-1.5 flex items-center justify-between gap-2">
                              <p
                                className={
                                  "truncate text-[13px] " +
                                  (unread
                                    ? "font-medium text-[#14201E]"
                                    : "text-[#5E6B68]")
                                }
                              >
                                {conversation.lastMessage?.content ||
                                  "No messages yet"}
                              </p>

                              {unread && (
                                <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#0F2F2C] px-1.5 text-[11px] font-bold text-white">
                                  <span className="sr-only">Unread: </span>
                                  {conversation.unreadCount}
                                </span>
                              )}
                            </div>

                            <div className="mt-2">
                              <StatusPill
                                open={
                                  conversation.conversationStatus === "open"
                                }
                              />
                            </div>
                          </div>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>

        {/* MESSAGE VIEW */}
        <section
          className={`min-h-0 min-w-0 flex-col ${
            selectedConversation ? "flex" : "hidden lg:flex"
          }`}
        >
          {!selectedConversation ? (
            <div className="flex flex-1 items-center justify-center bg-[#F3F6F4] p-8">
              <EmptyState
                title="Select a conversation"
                description="Choose one of your consultation conversations to view messages and communicate with your advocate."
              />
            </div>
          ) : (
            <>
              {/* CONVERSATION HEADER */}
              <div className="flex items-center justify-between gap-3 border-b border-[#D9DFDB] px-4 py-3.5 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={closeConversation}
                    aria-label="Back to conversations"
                    className="-ml-1.5 rounded-lg p-2 text-[#5E6B68] transition-colors hover:bg-[#EEF2F0] hover:text-[#0F2F2C] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/40 lg:hidden"
                  >
                    <ArrowLeft size={19} aria-hidden="true" />
                  </button>

                  <Avatar
                    advocate={selectedConversation.advocate}
                    size="h-10 w-10"
                  />

                  <div className="min-w-0">
                    <h2 className="truncate text-[15px] font-semibold text-[#14201E]">
                      {selectedConversation.title || "Consultation"}
                    </h2>

                    <p className="truncate text-[13px] text-[#5E6B68]">
                      {getAdvocateName(selectedConversation.advocate)}
                    </p>
                  </div>
                </div>

                <StatusPill open={conversationOpen} />
              </div>

              {/* ADVOCATE DETAILS */}
              <div className="flex items-center gap-2 border-b border-[#E8EDEA] bg-[#F7F9F8] px-4 py-2.5 sm:px-5">
                <ShieldCheck
                  size={15}
                  className="shrink-0 text-[#1F9E86]"
                  aria-hidden="true"
                />

                <p className="text-[13px] text-[#5E6B68]">
                  Your messages are associated with this consultation.
                </p>
              </div>

              {/* MESSAGE HISTORY */}
              <div
                className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-[#F3F6F4] p-4 sm:p-6"
                role="log"
                aria-live="polite"
                aria-label="Conversation messages"
              >
                {messagesLoading && messages.length === 0 ? (
                  <div className="flex h-full min-h-[250px] items-center justify-center gap-2.5 text-[14px] text-[#5E6B68]">
                    <Loader2
                      className="animate-spin text-[#1F9E86] motion-reduce:animate-none"
                      size={20}
                      aria-hidden="true"
                    />
                    Loading messages
                  </div>
                ) : messages.length === 0 ? (
                  <EmptyState
                    title="No messages yet"
                    description="Start the conversation by sending a message to your advocate."
                  />
                ) : (
                  messages.map((message) => {
                    const isMine = message.senderType === "member";

                    return (
                      <div
                        key={message._id || message.id}
                        className={`flex ${
                          isMine ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={
                            "max-w-[85%] px-4 py-3 sm:max-w-[70%] " +
                            (isMine
                              ? "rounded-2xl rounded-br-md bg-[#0F2F2C] text-white"
                              : "rounded-2xl rounded-bl-md border border-[#D9DFDB] bg-white text-[#14201E]")
                          }
                        >
                          <p
                            className={
                              "mb-1 text-[12px] font-semibold " +
                              (isMine ? "text-[#8ED6C0]" : "text-[#5E6B68]")
                            }
                          >
                            {isMine
                              ? "You"
                              : getAdvocateName(selectedConversation.advocate)}
                          </p>

                          <p className="whitespace-pre-wrap break-words text-[14px] leading-6">
                            {message.content}
                          </p>

                          <div
                            className={
                              "mt-2 flex items-center justify-end gap-1.5 text-[11px] " +
                              (isMine ? "text-[#9DBBB4]" : "text-[#8A9693]")
                            }
                          >
                            <span>
                              {formatDate(message.createdAt)}{" "}
                              {formatTime(message.createdAt)}
                            </span>

                            {isMine && (
                              <>
                                {message.readAt ? (
                                  <CheckCheck
                                    size={13}
                                    className="text-[#8ED6C0]"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Check size={13} aria-hidden="true" />
                                )}
                                <span className="sr-only">
                                  {message.readAt ? "Read" : "Sent"}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}

                <div ref={bottomRef} />
              </div>

              {/* MESSAGE COMPOSER */}
              <div className="border-t border-[#D9DFDB] bg-white p-4 sm:p-5">
                {!conversationOpen ? (
                  <div className="rounded-lg bg-[#F3F6F4] px-4 py-4 text-center">
                    <Clock
                      size={20}
                      className="mx-auto mb-2 text-[#8A9693]"
                      aria-hidden="true"
                    />

                    <p className="text-[14px] font-medium text-[#14201E]">
                      This conversation is closed.
                    </p>

                    <p className="mt-1 text-[13px] text-[#5E6B68]">
                      Contact your organization if you need further assistance.
                    </p>
                  </div>
                ) : !selectedConversation.advocate ? (
                  <div
                    role="status"
                    className="rounded-lg border border-[#F0D9A6] bg-[#FDF6E3] px-4 py-3 text-center text-[14px] text-[#7A5A12]"
                  >
                    A consultation advocate has not yet been assigned.
                  </div>
                ) : (
                  <form onSubmit={handleSendMessage}>
                    <label htmlFor="member-message" className="sr-only">
                      Message to your advocate
                    </label>

                    <textarea
                      id="member-message"
                      ref={inputRef}
                      value={messageText}
                      onChange={(event) => setMessageText(event.target.value)}
                      placeholder="Write a message to your advocate"
                      rows={3}
                      maxLength={5000}
                      className="w-full resize-none rounded-lg border border-[#D9DFDB] bg-white px-4 py-3 text-[14px] leading-6 text-[#14201E] placeholder:text-[#8A9693] transition-colors hover:border-[#B5C0BC] focus:border-[#0F2F2C] focus:outline-none focus:ring-4 focus:ring-[#F2B84B]/30"
                    />

                    <div className="mt-3 flex items-center justify-between gap-3">
                      <span className="text-[12px] text-[#8A9693]">
                        {messageText.length}/5000
                      </span>

                      <button
                        type="submit"
                        disabled={!messageText.trim() || sending}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#0F2F2C] px-5 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#1B4A45] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#F2B84B]/50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {sending ? (
                          <Loader2
                            size={16}
                            className="animate-spin motion-reduce:animate-none"
                            aria-hidden="true"
                          />
                        ) : (
                          <Send size={15} aria-hidden="true" />
                        )}

                        {sending ? "Sending" : "Send message"}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
