"use client"

import * as React from "react"
import {
  Tabs as TabsPrimitive,
  type TabsList as TabsListPrimitive,
  type TabsPanel as TabsPanelPrimitive,
  type TabsRoot as TabsRootPrimitive,
  type TabsTab as TabsTabPrimitive,
} from "@base-ui/react/tabs"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const tabsListVariants = cva("inline-flex items-center", {
  variants: {
    variant: {
      default: "w-fit rounded-lg bg-muted p-1",
      line: "w-full justify-start gap-6 border-b border-border/70",
    },
  },
  defaultVariants: {
    variant: "default",
  },
})

const tabsTriggerVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors outline-none disabled:pointer-events-none disabled:opacity-40",
  {
    variants: {
      variant: {
        default:
          "min-h-8 rounded-md px-3 py-1.5 text-muted-foreground hover:text-foreground data-[active]:bg-background data-[active]:text-foreground [[data-slot=tabs-list][data-variant=line]_&]:min-h-10 [[data-slot=tabs-list][data-variant=line]_&]:rounded-none [[data-slot=tabs-list][data-variant=line]_&]:border-b-2 [[data-slot=tabs-list][data-variant=line]_&]:border-transparent [[data-slot=tabs-list][data-variant=line]_&]:px-0 [[data-slot=tabs-list][data-variant=line]_&]:pb-2 [[data-slot=tabs-list][data-variant=line]_&]:data-[active]:border-foreground [[data-slot=tabs-list][data-variant=line]_&]:data-[active]:bg-transparent",
        line:
          "group min-h-10 border-b-2 border-transparent px-0 pb-2 text-muted-foreground hover:text-foreground focus-visible:ring-0 data-[active]:border-foreground data-[active]:text-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Tabs({
  className,
  ...props
}: TabsRootPrimitive.Props & React.RefAttributes<HTMLDivElement>) {
  return <TabsPrimitive.Root data-slot="tabs" className={cn("flex flex-col gap-3", className)} {...props} />
}

function TabsList({
  className,
  variant,
  ...props
}: TabsListPrimitive.Props &
  VariantProps<typeof tabsListVariants> &
  React.RefAttributes<HTMLDivElement>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(tabsListVariants({ variant }), className)}
      {...props}
    />
  )
}

function TabsTrigger({
  className,
  variant,
  ...props
}: TabsTabPrimitive.Props &
  VariantProps<typeof tabsTriggerVariants> &
  React.RefAttributes<HTMLElement>) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      data-variant={variant}
      className={cn(tabsTriggerVariants({ variant }), className)}
      {...props}
    />
  )
}

function TabsContent({
  className,
  ...props
}: TabsPanelPrimitive.Props & React.RefAttributes<HTMLDivElement>) {
  return <TabsPrimitive.Panel data-slot="tabs-content" className={cn("outline-none", className)} {...props} />
}

export { Tabs, TabsContent, TabsList, TabsTrigger }
