"use client";

import {
  AlertCircle,
  CheckCheck,
  Loader2,
  MessageSquare,
  RefreshCw,
  Send,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  useGetApplicationMessagesQuery,
  useMarkApplicationMessagesReadMutation,
  useSendApplicationMessageMutation,
} from "@/features/messages/messageApi";
import { getApiErrorMessage } from "@/lib/apiClient";
import { cn } from "@/lib/utils";
import { useAppSelector } from "@/store/hooks";
import type { IMessage, IMessageSender } from "@/types/message.types";

interface ApplicationChatPanelProps {
  applicationId: string;
  isWithdrawn?: boolean;
  heading?: string;
}

function getSenderInfo(senderId: string | IMessageSender): {
  id: string;
  name: string;
} {
  if (typeof senderId === "string") {
    return { id: senderId, name: "User" };
  }
  return {
    id: senderId._id,
    name: senderId.name || "User",
  };
}

function formatMessageTime(iso?: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function ApplicationChatPanel({
  applicationId,
  isWithdrawn = false,
  heading = "Messages",
}: ApplicationChatPanelProps) {
  const currentUserId = useAppSelector((state) => state.auth.user?._id);
  const [draft, setDraft] = useState("");
  const lastMarkedMessageIdRef = useRef<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const {
    data: response,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetApplicationMessagesQuery(
    { applicationId, page: 1, limit: 50 },
    {
      skip: !applicationId,
      refetchOnFocus: true,
      refetchOnMountOrArgChange: true,
    }
  );

  const [sendMessage, { isLoading: isSending }] =
    useSendApplicationMessageMutation();
  const [markRead] = useMarkApplicationMessagesReadMutation();

  const messages: IMessage[] = response?.data ?? [];

  useEffect(() => {
    lastMarkedMessageIdRef.current = null;
  }, [applicationId]);

  useEffect(() => {
    if (!currentUserId || messages.length === 0) return;

    const unreadFromOther = messages.filter((msg) => {
      const sender = getSenderInfo(msg.senderId);
      return sender.id !== currentUserId && !msg.readAt;
    });

    if (unreadFromOther.length === 0) return;

    const latestUnreadId = unreadFromOther[unreadFromOther.length - 1]._id;
    if (lastMarkedMessageIdRef.current === latestUnreadId) return;

    lastMarkedMessageIdRef.current = latestUnreadId;
    void markRead(applicationId)
      .unwrap()
      .catch(() => {
        lastMarkedMessageIdRef.current = null;
      });
  }, [applicationId, currentUserId, markRead, messages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages.length]);

  const handleSend = async (event?: React.FormEvent) => {
    if (event) event.preventDefault();

    const trimmed = draft.trim();
    if (!trimmed || isSending || isWithdrawn) return;

    try {
      await sendMessage({ applicationId, text: trimmed }).unwrap();
      setDraft("");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to send message."));
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void handleSend();
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
          <MessageSquare className="size-4 text-primary" />
          {heading}
        </h3>
        {messages.length > 0 && (
          <span className="text-xs text-muted-foreground">
            {messages.length} {messages.length === 1 ? "message" : "messages"}
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-2 rounded-lg border border-border p-3">
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="ml-auto h-12 w-2/3" />
          <Skeleton className="h-10 w-1/2" />
        </div>
      ) : isError ? (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertDescription className="flex items-center justify-between gap-2">
            <span>{getApiErrorMessage(error, "Failed to load messages.")}</span>
            <Button
              type="button"
              variant="outline"
              size="xs"
              disabled={isFetching}
              onClick={() => refetch()}
            >
              <RefreshCw className="size-3" />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : (
        <div className="max-h-64 space-y-2.5 overflow-y-auto rounded-lg border border-border bg-muted/15 p-3">
          {messages.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              No messages yet. Start a conversation about this application.
            </p>
          ) : (
            messages.map((msg) => {
              const sender = getSenderInfo(msg.senderId);
              const isOwn = Boolean(currentUserId && sender.id === currentUserId);

              return (
                <div
                  key={msg._id}
                  className={cn(
                    "flex flex-col gap-1",
                    isOwn ? "items-end" : "items-start"
                  )}
                >
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <span className="font-medium text-foreground">
                      {isOwn ? "You" : sender.name}
                    </span>
                    {!isOwn && (
                      <Badge variant="outline" className="h-4 px-1.5 text-[10px]">
                        {msg.senderRole === "EMPLOYER" ? "Recruiter" : "Candidate"}
                      </Badge>
                    )}
                    <span>{formatMessageTime(msg.createdAt)}</span>
                  </div>

                  <div
                    className={cn(
                      "max-w-[85%] rounded-lg px-3 py-2 text-xs whitespace-pre-wrap break-words",
                      isOwn
                        ? "bg-primary text-primary-foreground"
                        : "border border-border bg-background text-foreground"
                    )}
                  >
                    {msg.text}
                  </div>

                  {isOwn && msg.readAt && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                      <CheckCheck className="size-3 text-primary" />
                      Seen
                    </span>
                  )}
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>
      )}

      {isWithdrawn ? (
        <p className="rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
          Messaging is disabled because this application was withdrawn.
        </p>
      ) : (
        <form onSubmit={handleSend} className="flex items-end gap-2">
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={2}
            maxLength={2000}
            placeholder="Write a message... (Enter to send, Shift+Enter for new line)"
            disabled={isSending}
            className="min-h-14 resize-none text-xs"
          />
          <Button
            type="submit"
            size="sm"
            disabled={isSending || !draft.trim()}
            className="shrink-0"
          >
            {isSending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Send className="size-4" />
            )}
            <span>Send</span>
          </Button>
        </form>
      )}
    </div>
  );
}
