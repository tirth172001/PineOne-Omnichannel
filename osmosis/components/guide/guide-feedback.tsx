"use client"

import * as React from "react"
import { Dialog } from "@base-ui/react/dialog"

import { Checkbox } from "@/components/ui/checkbox"
import { ChatsCircle, MessageCircle, ThumbsUp, X } from "@/lib/reicon"
import { cn } from "@/lib/utils"

// The three feedback dialogs from the Figma "Chat-Feedback" section: after an
// issue is resolved, when starting another support topic, and the follow-up
// asking what didn't work.

export type FeedbackDialog = "resolved" | "new-topic" | "improve" | null

const NOT_LIKED = [
  "The support response didn’t address my concerns.",
  "The support response lacked essential information.",
  "The support response failed to address my problem.",
  "Response was misleading.",
  "The response was unclear and didn’t resolve my issue.",
]

function Shell({
  open,
  onClose,
  title,
  description,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => (next ? null : onClose())}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[70] bg-black/40 duration-150 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Dialog.Popup className="guide-scope fixed top-1/2 left-1/2 z-[71] flex w-[min(424px,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-lg bg-card p-4 text-foreground shadow-xl outline-none duration-150 data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1.5">
              <Dialog.Title className="text-lg leading-7 font-medium">{title}</Dialog.Title>
              <Dialog.Description className="text-sm leading-5 text-muted-foreground">{description}</Dialog.Description>
            </div>
            <Dialog.Close aria-label="Close" className="-mt-0.5 -mr-1 flex size-8 items-center justify-center rounded-md hover:bg-muted">
              <X className="size-4" />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function RatingButtons({
  value,
  onChange,
}: {
  value: "good" | "bad" | null
  onChange: (value: "good" | "bad") => void
}) {
  const base =
    "flex h-8 items-center justify-center gap-1.5 rounded-md border px-3 text-sm whitespace-nowrap transition-colors"
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => onChange("good")}
        aria-pressed={value === "good"}
        className={cn(base, value === "good" ? "border-primary bg-primary/10" : "border-border hover:bg-muted")}
      >
        <ThumbsUp className="size-4" />
        It solved my problem
      </button>
      <button
        type="button"
        onClick={() => onChange("bad")}
        aria-pressed={value === "bad"}
        className={cn(base, value === "bad" ? "border-primary bg-primary/10" : "border-border hover:bg-muted")}
      >
        <MessageCircle className="size-4" />
        It needs improvement
      </button>
    </div>
  )
}

export function GuideFeedbackDialogs({
  open,
  onOpenChange,
  onStartNewChat,
  onSubmitted,
}: {
  open: FeedbackDialog
  onOpenChange: (dialog: FeedbackDialog) => void
  onStartNewChat: () => void
  onSubmitted: (message: string) => void
}) {
  const [rating, setRating] = React.useState<"good" | "bad" | null>(null)
  const [reasons, setReasons] = React.useState<string[]>([])
  const [note, setNote] = React.useState("")

  const close = () => onOpenChange(null)

  return (
    <>
      <Shell
        open={open === "resolved"}
        onClose={close}
        title="Chat feedback"
        description="Your feedback is important to us. Tell us about your chat experience"
      >
        <RatingButtons
          value={null}
          onChange={(value) => {
            if (value === "good") {
              close()
              onSubmitted("Thanks for the feedback!")
            } else {
              onOpenChange("improve")
            }
          }}
        />
      </Shell>

      <Shell
        open={open === "new-topic"}
        onClose={close}
        title="Need support on another topic?"
        description="To enhance your support tracking experience, we’ll initiate a new chat for this issue. The current chat will be saved"
      >
        <div className="flex flex-col gap-2">
          <p className="text-sm leading-5 font-medium">How was your chat experience?</p>
          <RatingButtons value={rating} onChange={setRating} />
        </div>
        <button
          type="button"
          onClick={() => {
            close()
            setRating(null)
            onStartNewChat()
          }}
          className="flex h-9 items-center justify-center gap-2 rounded-md bg-primary text-sm text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <ChatsCircle className="size-4" />
          Start new chat
        </button>
      </Shell>

      <Shell
        open={open === "improve"}
        onClose={close}
        title="What did you not like?"
        description="Select all that apply to your experience"
      >
        <div className="flex flex-col gap-2.5">
          {NOT_LIKED.map((reason) => (
            <label key={reason} className="flex cursor-pointer items-center gap-2.5 text-sm leading-5">
              <Checkbox
                checked={reasons.includes(reason)}
                onCheckedChange={(checked) =>
                  setReasons((current) => (checked ? [...current, reason] : current.filter((item) => item !== reason)))
                }
              />
              {reason}
            </label>
          ))}
        </div>
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Tell us more about your experience (optional)"
          className="h-[72px] resize-none rounded-md border border-border bg-transparent px-3 py-2 text-sm leading-5 outline-none placeholder:text-muted-foreground focus-visible:border-ring"
        />
        <div className="flex gap-3">
          <button
            type="button"
            onClick={close}
            className="h-9 flex-1 rounded-md border border-border text-sm transition-colors hover:bg-muted"
          >
            Skip for now
          </button>
          <button
            type="button"
            onClick={() => {
              close()
              setReasons([])
              setNote("")
              onSubmitted("Thanks, we’ll use this to improve Guide")
            }}
            className="h-9 flex-1 rounded-md bg-primary text-sm text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Submit feedback
          </button>
        </div>
      </Shell>
    </>
  )
}
