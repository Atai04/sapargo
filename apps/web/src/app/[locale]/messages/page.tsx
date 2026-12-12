"use client";

import { isValidLocale, type SupportedLocale } from "@sapargo/i18n";
import { LogIn, MessageSquare, Plus, Send } from "lucide-react";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { getWebSupabaseClient } from "@/lib/supabase";

interface ConversationRow {
  id: string;
  subject: string;
  booking_ref: string | null;
  updated_at: string;
}

interface MessageRow {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

export default function MessagesPage() {
  const params = useParams<{ locale: string }>();
  const locale: SupportedLocale = isValidLocale(params?.locale) ? params.locale : "en";
  const { user, loading: authLoading, openAuthModal } = useAuth();

  const [conversations, setConversations] = useState<ConversationRow[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const loadConversations = useCallback(async () => {
    if (!user) return;
    const supabase = getWebSupabaseClient();
    if (!supabase) return;
    const { data } = await supabase
      .from("conversations" as never)
      .select("id, subject, booking_ref, updated_at")
      .order("updated_at", { ascending: false });
    const rows = (data as unknown as ConversationRow[]) ?? [];
    setConversations(rows);
    if (!activeId && rows[0]) {
      setActiveId(rows[0].id);
    }
  }, [user, activeId]);

  const loadMessages = useCallback(async (convId: string) => {
    const supabase = getWebSupabaseClient();
    if (!supabase) return;
    const { data } = await supabase
      .from("messages" as never)
      .select("id, conversation_id, sender_id, body, created_at")
      .eq("conversation_id", convId)
      .order("created_at", { ascending: true });
    setMessages((data as unknown as MessageRow[]) ?? []);
  }, []);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  // Realtime subscription with deduplication by message ID
  useEffect(() => {
    if (!activeId || !user) return;
    void loadMessages(activeId);

    const supabase = getWebSupabaseClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`conv:${activeId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${activeId}` },
        (payload) => {
          const incoming = payload.new as MessageRow;
          setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [activeId, user, loadMessages]);

  async function handleStartSupportThread() {
    if (!user) return;
    const supabase = getWebSupabaseClient();
    if (!supabase) return;

    const { data: conv } = await supabase
      .from("conversations" as never)
      .insert({ subject: "SaparGo Trip Support" } as never)
      .select("id, subject, booking_ref, updated_at")
      .single();

    const row = conv as unknown as ConversationRow | null;
    if (!row) return;

    await supabase.from("conversation_members" as never).insert({
      conversation_id: row.id,
      user_id: user.id,
      display_name: (user.user_metadata?.full_name as string | undefined) ?? user.email ?? "Traveler",
      role: "traveler",
    } as never);

    setConversations((prev) => [row, ...prev]);
    setActiveId(row.id);
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !activeId || !draft.trim()) return;
    const supabase = getWebSupabaseClient();
    if (!supabase) return;

    setSending(true);
    try {
      const { data } = await supabase
        .from("messages" as never)
        .insert({
          conversation_id: activeId,
          sender_id: user.id,
          body: draft.trim(),
        } as never)
        .select("id, conversation_id, sender_id, body, created_at")
        .single();

      if (data) {
        const msg = data as unknown as MessageRow;
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      }
      setDraft("");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#060d18] pb-28 pt-28 text-white sm:pt-32">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-5">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-black sm:text-3xl">
              <MessageSquare className="h-6 w-6 text-teal-300" />
              {locale === "tr" ? "Mesajlar" : locale === "ru" ? "Сообщения" : "Messages"}
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Real-time, participant-isolated conversations with verified providers and support.
            </p>
          </div>
          {user && (
            <button
              type="button"
              onClick={() => void handleStartSupportThread()}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-accent px-4 py-2 text-xs font-black text-white hover:bg-brand-accent-dark"
            >
              <Plus className="h-3.5 w-3.5" /> New Thread
            </button>
          )}
        </div>

        {authLoading ? (
          <div className="mt-8 h-64 animate-pulse rounded-3xl bg-white/[0.04]" />
        ) : !user ? (
          <div className="mt-10 rounded-3xl border border-white/12 bg-white/[0.04] p-8 text-center">
            <LogIn className="mx-auto h-10 w-10 text-teal-300" />
            <h2 className="mt-3 text-lg font-black">Sign in to access your messages</h2>
            <p className="mt-1 text-xs text-slate-400">
              Conversations are strictly protected by Row Level Security so only participants can read them.
            </p>
            <button
              type="button"
              onClick={() => openAuthModal("signin")}
              className="mt-5 rounded-full bg-brand-accent px-6 py-2.5 text-xs font-black text-white"
            >
              Sign In
            </button>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 lg:grid-cols-12">
            {/* Conversations Sidebar */}
            <div className="space-y-2 lg:col-span-4">
              {conversations.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-xs text-slate-400">
                  No conversations yet. Click <b>New Thread</b> to message SaparGo support.
                </div>
              ) : (
                conversations.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveId(c.id)}
                    className={`w-full rounded-2xl border p-3.5 text-start transition ${
                      activeId === c.id
                        ? "border-brand-accent bg-orange-500/15"
                        : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"
                    }`}
                  >
                    <div className="text-sm font-bold text-white">{c.subject}</div>
                    {c.booking_ref && (
                      <div className="mt-0.5 font-mono text-[11px] text-orange-300">{c.booking_ref}</div>
                    )}
                  </button>
                ))
              )}
            </div>

            {/* Active Chat Window */}
            <div className="flex min-h-[420px] flex-col justify-between rounded-3xl border border-white/12 bg-[#0a1526] p-4 lg:col-span-8">
              <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
                {messages.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs text-slate-400">
                    Start typing below to send a real-time message.
                  </div>
                ) : (
                  messages.map((m) => {
                    const isMine = m.sender_id === user.id;
                    return (
                      <div key={m.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                        <div
                          className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                            isMine ? "bg-brand-accent text-white" : "bg-white/10 text-slate-100"
                          }`}
                        >
                          <p>{m.body}</p>
                          <span className="mt-1 block text-[10px] opacity-70">
                            {new Date(m.created_at).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {activeId && (
                <form onSubmit={handleSendMessage} className="mt-4 flex gap-2 border-t border-white/10 pt-3">
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs text-white outline-none focus:border-brand-accent"
                  />
                  <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-accent px-4 py-2.5 text-xs font-black text-white disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" /> Send
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
