"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { DayPicker } from "react-day-picker"
import { ar, enUS } from "date-fns/locale"
import { useLocale } from "next-intl"

import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/button"

export type CalendarProps = React.ComponentProps<typeof DayPicker>

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  const locale = useLocale()

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn(
        "p-4 bg-background border rounded-xl shadow-sm",
        className
      )}
      locale={locale === "ar" ? ar : enUS}
      dir={locale === "ar" ? "rtl" : "ltr"}
      weekStartsOn={locale === "ar" ? 6 : 0}
      classNames={{
        months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
        month: "space-y-4",
        caption: "flex justify-center pt-1 relative items-center mb-2",
        caption_label: "text-sm font-semibold text-foreground/90",
        nav: "space-x-1 flex items-center bg-muted/50 rounded-md p-0.5",
        nav_button: cn(
          buttonVariants({ variant: "ghost" }),
          "h-7 w-7 bg-transparent p-0 hover:bg-background hover:shadow-sm transition-all"
        ),
        nav_button_next: "absolute right-1 rtl:right-auto rtl:left-1",
        table: "w-full border-collapse",
        head_row: "",
        head_cell: "text-muted-foreground rounded-md w-9 font-normal text-[0.8rem] uppercase tracking-wide text-center",
        row: "",
        cell: "h-9 w-9 text-center text-sm p-0 relative [&:has([aria-selected].day-range-end)]:rounded-r-md [&:has([aria-selected].day-outside)]:bg-accent/50 [&:has([aria-selected])]:bg-accent first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
        day: cn(
          buttonVariants({ variant: "ghost" }),
          "h-9 w-9 p-0 font-normal aria-selected:opacity-100 hover:bg-accent hover:text-accent-foreground transition-colors rounded-full"
        ),
        day_range_end: "day-range-end",
        day_range_start: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground shadow-lg ring-2 ring-primary ring-offset-2",
        day_selected: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground shadow-lg ring-2 ring-primary ring-offset-2",
        day_today: "bg-accent/50 text-accent-foreground font-semibold border border-primary/20",
        day_outside: "text-muted-foreground opacity-40 rounded-full",
        day_disabled: "opacity-50 text-muted-foreground line-through",
        day_range_middle: "aria-selected:bg-primary/20 aria-selected:text-foreground aria-selected:rounded-none",
        day_hidden: "invisible",
        ...classNames,
      }}
      modifiersClassNames={{
        disabled: "opacity-50 text-muted-foreground line-through",
      }}
      components={{
        Chevron: ({ className, orientation, ...props }) => {
          const Icon = orientation === "left" ? ChevronLeft : ChevronRight
          return <Icon className={cn("h-4 w-4", className)} {...props} />
        },
      }}
      {...props}
    />
  )
}
Calendar.displayName = "Calendar"

export { Calendar }
