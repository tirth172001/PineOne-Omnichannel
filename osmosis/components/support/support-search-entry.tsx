"use client"

import { MagnifyingGlass, X } from "@/lib/reicon"

import { cn } from "@/lib/utils"

type SupportSearchEntryProps = {
  value: string
  onValueChange: (value: string) => void
  placeholder: string
  className?: string
}

function SupportSearchEntry({
  value,
  onValueChange,
  placeholder,
  className,
}: SupportSearchEntryProps) {
  return (
    <label
      className={cn(
        "flex h-10 w-full items-center gap-2 rounded-[12px] border border-[#e8e8e3] bg-white px-3 text-sm text-muted-foreground shadow-none transition-colors hover:border-[#d8ddd5] hover:bg-[#fbfbf9] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50",
        className
      )}
    >
      <MagnifyingGlass className="size-4 shrink-0" />
      <input
        type="search"
        value={value}
        onChange={(event) => onValueChange(event.currentTarget.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="min-w-0 flex-1 appearance-none bg-transparent text-sm text-[#171d1b] outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none"
      />
      {value ? (
        <button
          type="button"
          aria-label="Clear search"
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-full text-[#667064] transition-colors hover:bg-[#f4f4f0] hover:text-[#171d1b] focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
          onClick={() => onValueChange("")}
        >
          <X className="size-4" weight="bold" />
        </button>
      ) : null}
    </label>
  )
}

export { SupportSearchEntry }
