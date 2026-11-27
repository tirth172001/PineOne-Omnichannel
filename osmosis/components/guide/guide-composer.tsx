"use client"

import * as React from "react"
import { Microphone as ReiconMicrophone, Pause as ReiconPause } from "reicon-react"

import { adaptIcon, ArrowUp, Play, Plus } from "@/lib/reicon"
import { cn } from "@/lib/utils"

// Guide's composer, following the Figma "Chat input" component set: Default,
// Typed, REC started, REC transcribe and paused. The waveform follows the
// real microphone when the browser allows it (simulated otherwise); the
// transcript is still scripted for the prototype.

export const Pause = adaptIcon(ReiconPause)
const Mic = adaptIcon(ReiconMicrophone)

const BAR_COUNT = 34
const SPOKEN = [
  "What’s my total sales today?",
  "Check my payment failures for the past 3 hours",
  "Where is my last settlement?",
]

export function formatClock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
}

/** Bars that grow with loudness and shrink to dots in silence, as in the
 *  Figma waveform. Heights ease so the wave moves smoothly. */
export function Waveform({ levels, muted, className }: { levels: number[]; muted?: boolean; className?: string }) {
  return (
    <div className={cn("flex h-6 min-w-0 flex-1 items-center justify-end gap-[3px] overflow-hidden", className)} aria-hidden="true">
      {levels.map((level, index) => (
        <span
          key={index}
          className={cn(
            "w-[3px] shrink-0 rounded-full transition-[height] duration-100 ease-out",
            muted ? "bg-muted-foreground/40" : "bg-foreground"
          )}
          style={{ height: `${(3 + Math.min(1, level) * 21).toFixed(1)}px` }}
        />
      ))}
    </div>
  )
}

/** Live loudness from the microphone, 0 to 1. The mic stays open while a
 *  voice note is in progress (recording or paused) and is released after.
 *  `live` is false when the browser can't or won't share the mic. */
function useMicLevel(open: boolean) {
  const read = React.useRef<(() => number) | null>(null)
  const [live, setLive] = React.useState(false)

  React.useEffect(() => {
    if (!open || !navigator.mediaDevices?.getUserMedia) return
    let cancelled = false
    let release = () => {}
    navigator.mediaDevices
      .getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }
        const context = new AudioContext()
        const analyser = context.createAnalyser()
        analyser.fftSize = 1024
        context.createMediaStreamSource(stream).connect(analyser)
        const samples = new Float32Array(analyser.fftSize)
        read.current = () => {
          analyser.getFloatTimeDomainData(samples)
          let sum = 0
          for (const sample of samples) sum += sample * sample
          // Speech RMS sits roughly between 0.01 and 0.2; a square root
          // spreads that across the bar range.
          return Math.max(0, Math.min(1, Math.sqrt(Math.sqrt(sum / samples.length)) * 1.8 - 0.15))
        }
        release = () => {
          stream.getTracks().forEach((track) => track.stop())
          void context.close()
        }
        setLive(true)
      })
      .catch(() => setLive(false))
    return () => {
      cancelled = true
      release()
      read.current = null
      setLive(false)
    }
  }, [open])

  return { read, live }
}

/** Lets the demo shortcut type, record and send as if by hand. */
export type ComposerHandle = {
  setText: (text: string) => void
  send: () => void
  /** Starts recording one of the scripted spoken questions. */
  record: (phrase: number) => void
  /** Pauses with the full transcript, so sending makes a voice note. */
  pause: () => void
  reset: () => void
}

type ComposerProps = {
  onSend: (text: string) => void
  onSendAudio: (audio: { seconds: number; transcript: string; levels: number[] }) => void
  disabled?: boolean
  ref?: React.Ref<ComposerHandle>
}

export function GuideComposer({ onSend, onSendAudio, disabled, ref }: ComposerProps) {
  const [value, setValue] = React.useState("")
  const [mode, setMode] = React.useState<"text" | "recording" | "paused">("text")
  const [seconds, setSeconds] = React.useState(0)
  const [levels, setLevels] = React.useState<number[]>(() => Array(BAR_COUNT).fill(0))
  const [transcript, setTranscript] = React.useState("")
  const spokenIndex = React.useRef(0)
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)
  const mic = useMicLevel(mode !== "text")

  // While recording: tick the clock, push new levels, and type the transcript.
  React.useEffect(() => {
    if (mode !== "recording") return
    const phrase = SPOKEN[spokenIndex.current % SPOKEN.length].split(" ")
    let words = transcript ? transcript.split(" ").length : 0
    const clock = window.setInterval(() => setSeconds((current) => current + 1), 1000)
    // A new bar every 80ms from the mic, eased against the last one so the
    // wave flows; without a mic, a simulated level follows the transcript.
    let last = 0
    const wave = window.setInterval(() => {
      const speaking = words > 0 && words <= phrase.length
      const target = mic.read.current
        ? mic.read.current()
        : speaking
          ? 0.25 + Math.random() * 0.75
          : Math.random() * 0.15
      last = last + (target - last) * 0.6
      setLevels((current) => [...current.slice(1), last])
    }, 80)
    const typing = window.setInterval(() => {
      if (words >= phrase.length) return
      words += 1
      setTranscript(phrase.slice(0, words).join(" "))
    }, 320)
    return () => {
      window.clearInterval(clock)
      window.clearInterval(wave)
      window.clearInterval(typing)
    }
    // The transcript only seeds the word count when recording resumes; the
    // effect restarts when the mic comes online so the wave switches to it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, mic.live])

  React.useLayoutEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return
    textarea.style.height = "0px"
    textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`
  }, [value])

  const resetVoice = () => {
    setMode("text")
    setSeconds(0)
    setTranscript("")
    setLevels(Array(BAR_COUNT).fill(0))
    spokenIndex.current += 1
  }

  const startRecording = () => {
    setValue("")
    setSeconds(0)
    setTranscript("")
    setLevels(Array(BAR_COUNT).fill(0))
    setMode("recording")
  }

  const send = () => {
    if (disabled) return
    if (mode === "recording") {
      // Speech to text: what was said goes in as a typed question.
      const text = transcript || SPOKEN[spokenIndex.current % SPOKEN.length]
      resetVoice()
      onSend(text)
      return
    }
    if (mode === "paused") {
      // A paused recording goes as a voice note.
      const text = transcript || SPOKEN[spokenIndex.current % SPOKEN.length]
      const length = Math.max(seconds, 1)
      resetVoice()
      onSendAudio({ seconds: length, transcript: text, levels })
      return
    }
    const text = value.trim()
    if (!text) return
    setValue("")
    onSend(text)
  }

  React.useImperativeHandle(ref, () => ({
    setText: setValue,
    send,
    record: (phrase) => {
      spokenIndex.current = phrase
      startRecording()
    },
    pause: () => {
      setTranscript(SPOKEN[spokenIndex.current % SPOKEN.length])
      setMode("paused")
    },
    reset: () => {
      setValue("")
      resetVoice()
    },
  }))

  const sendButton = (
    <button
      type="button"
      aria-label="Send"
      onClick={send}
      disabled={disabled || (mode === "text" && !value.trim())}
      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity disabled:opacity-50 lg:w-auto lg:px-5"
    >
      <ArrowUp className="size-4" />
    </button>
  )

  if (mode !== "text") {
    const recording = mode === "recording"
    return (
      <div className="flex flex-col gap-3 rounded-[28px] border border-border p-2">
        {transcript ? <p className="px-2 pt-1.5 text-sm leading-5 text-foreground">{transcript}</p> : null}
        <div className="flex items-center gap-2">
          <span className="flex shrink-0 items-center gap-2 pl-2 text-sm leading-5 text-foreground tabular-nums">
            <span className={cn("size-2 rounded-full", recording ? "animate-pulse bg-red-600" : "bg-muted-foreground")} />
            {formatClock(seconds)}
          </span>
          <Waveform levels={levels} muted={!recording} className="px-2" />
          <button
            type="button"
            aria-label={recording ? "Pause recording" : "Resume recording"}
            onClick={() => setMode(recording ? "paused" : "recording")}
            className="flex h-9 shrink-0 items-center justify-center rounded-full bg-muted px-4 text-foreground transition-colors hover:bg-[color-mix(in_oklab,var(--muted),var(--foreground)_6%)]"
          >
            {recording ? <Pause weight="fill" className="size-4" /> : <Play weight="fill" className="size-4" />}
          </button>
          {sendButton}
        </div>
      </div>
    )
  }

  const typed = value.length > 0
  return (
    <div className={cn("flex rounded-[28px] border border-border p-2", typed ? "flex-col gap-3" : "items-center gap-2")}>
      {typed ? null : <AttachButton />}
      <textarea
        ref={textareaRef}
        rows={1}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault()
            send()
          }
        }}
        placeholder="Type your questions here"
        aria-label="Message Guide"
        className={cn(
          "min-w-0 flex-1 resize-none bg-transparent text-base leading-6 text-foreground outline-none placeholder:text-muted-foreground lg:text-sm lg:leading-5",
          typed ? "px-2 pt-1.5" : "py-2"
        )}
      />
      <div className={cn("flex items-center gap-2", typed && "justify-between")}>
        {typed ? <AttachButton /> : null}
        <span className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Speak your question"
            onClick={startRecording}
            disabled={disabled}
            className="flex size-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted disabled:opacity-50"
          >
            <Mic className="size-5" />
          </button>
          {sendButton}
        </span>
      </div>
    </div>
  )
}

function AttachButton() {
  return (
    <button
      type="button"
      aria-label="Add attachment"
      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-foreground transition-colors hover:bg-[color-mix(in_oklab,var(--muted),var(--foreground)_6%)] lg:w-auto lg:px-5"
    >
      <Plus className="size-4" />
    </button>
  )
}
