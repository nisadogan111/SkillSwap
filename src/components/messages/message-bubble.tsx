import { formatFull, formatTime } from "@/components/messages/chat-format";
import { cn } from "@/lib/utils";

export type BubbleStatus = "sending" | "sent" | "read";

type MessageBubbleProps = {
  content: string;
  createdAt: string;
  isMine: boolean;
  status?: BubbleStatus;
  // Aynı göndericinin ardışık mesajlarında köşe ve boşluk sıkılaştırılır.
  isFirstInGroup: boolean;
  isLastInGroup: boolean;
};

const STATUS_LABEL: Record<BubbleStatus, string> = {
  sending: "Gönderiliyor",
  sent: "Gönderildi",
  read: "Okundu",
};

function StatusTicks({ status }: { status: BubbleStatus }) {
  if (status === "sending") {
    return (
      <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="8" cy="8" r="6" />
        <path d="M8 5v3l2 1.5" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 16"
      className={cn("h-3.5 w-4", status === "read" && "text-[#e4c9a0]")}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M1.5 8.5 5 12l7-8" />
      {status === "read" ? <path d="M8.5 11.2 9.5 12l7-8" /> : null}
    </svg>
  );
}

export function MessageBubble({
  content,
  createdAt,
  isMine,
  status,
  isFirstInGroup,
  isLastInGroup,
}: MessageBubbleProps) {
  return (
    <div
      className={cn(
        "message-bubble group relative max-w-[85%] rounded-2xl px-3.5 py-2 text-sm shadow-sm sm:max-w-[70%]",
        isMine
          ? "bg-primary/90 text-primary-foreground shadow-glow backdrop-blur-md"
          : "glass-panel chrome-edge text-foreground",
        isMine && !isFirstInGroup && "rounded-tr-md",
        isMine && !isLastInGroup && "rounded-br-md",
        isMine && isLastInGroup && "rounded-br-sm",
        !isMine && !isFirstInGroup && "rounded-tl-md",
        !isMine && !isLastInGroup && "rounded-bl-md",
        !isMine && isLastInGroup && "rounded-bl-sm",
        status === "sending" && "opacity-70"
      )}
    >
      <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{content}</p>
      <div
        className={cn(
          "mt-0.5 flex items-center justify-end gap-1 text-[11px] leading-none",
          isMine ? "text-primary-foreground/75" : "text-muted-foreground"
        )}
      >
        <time dateTime={createdAt} title={formatFull(createdAt)}>
          {formatTime(createdAt)}
        </time>
        {isMine && status ? (
          <span role="img" aria-label={STATUS_LABEL[status]} title={STATUS_LABEL[status]}>
            <StatusTicks status={status} />
          </span>
        ) : null}
      </div>
    </div>
  );
}
