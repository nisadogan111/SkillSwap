"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MESSAGE_MAX_LENGTH } from "@/lib/message-limits";
import { cn } from "@/lib/utils";

const COUNTER_THRESHOLD = MESSAGE_MAX_LENGTH - 200;
const MAX_TEXTAREA_HEIGHT_PX = 160;

type MessageComposerProps = {
  // false dönerse (gönderim başarısız) metin korunur.
  onSend: (content: string) => Promise<boolean>;
  disabled?: boolean;
};

function SendIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
    >
      <path d="m22 2-7 20-4-9-9-4Z" />
      <path d="M22 2 11 13" />
    </svg>
  );
}

export function MessageComposer({ onSend, disabled }: MessageComposerProps) {
  const [value, setValue] = React.useState("");
  const [isSending, setIsSending] = React.useState(false);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  const trimmed = value.trim();
  const tooLong = value.length > MESSAGE_MAX_LENGTH;
  const canSubmit = !disabled && !isSending && trimmed.length > 0 && !tooLong;

  React.useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_TEXTAREA_HEIGHT_PX)}px`;
  }, [value]);

  async function submit() {
    if (!canSubmit) return;
    setIsSending(true);
    setValue("");
    const ok = await onSend(trimmed);
    if (!ok) setValue((current) => current || trimmed);
    setIsSending(false);
    textareaRef.current?.focus();
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    // Enter gönderir, Shift+Enter yeni satır; IME ile yazarken (ör. Japonca) araya girilmez.
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void submit();
    }
  }

  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div className="relative flex-1">
        <label htmlFor="message-input" className="sr-only">
          Mesaj yaz
        </label>
        <Textarea
          id="message-input"
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Mesaj yaz..."
          disabled={disabled}
          aria-invalid={tooLong}
          aria-describedby={value.length > COUNTER_THRESHOLD ? "message-counter" : undefined}
          className="min-h-[44px] resize-none rounded-2xl py-2.5 pr-14"
        />
        {value.length > COUNTER_THRESHOLD ? (
          <span
            id="message-counter"
            className={cn(
              "pointer-events-none absolute bottom-2 right-3 text-[11px] tabular-nums",
              tooLong ? "font-semibold text-destructive" : "text-muted-foreground"
            )}
          >
            {MESSAGE_MAX_LENGTH - value.length}
          </span>
        ) : null}
      </div>
      <Button
        type="submit"
        size="sm"
        className="h-11 w-11 shrink-0 rounded-full p-0"
        disabled={!canSubmit}
        aria-label="Gönder"
      >
        <SendIcon />
      </Button>
    </form>
  );
}
