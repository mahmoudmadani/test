"use client"

import * as React from "react"
import * as PopoverPrimitive from "@radix-ui/react-popover"

import { cn } from "@/lib/utils"

function useIsRtl() {
  const [dir, setDir] = React.useState<'ltr' | 'rtl'>('ltr')
  React.useEffect(() => {
    if (typeof document !== 'undefined') {
      setDir((document.documentElement.getAttribute('dir') as 'ltr' | 'rtl') || 'ltr')
    }
  }, [])
  return dir === 'rtl'
}
const Popover = PopoverPrimitive.Root

const PopoverTrigger = PopoverPrimitive.Trigger

const PopoverContent = React.forwardRef<
  React.ElementRef<typeof PopoverPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>
>(({ className, align = "center", sideOffset = 4, ...props }, ref) => {
  const isRtl = useIsRtl()
  const base = "z-50 w-72 rounded-md border bg-popover p-4 text-popover-foreground shadow-md outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2"

  const contentClass = isRtl
    ? base.replace(/data\-\[side=left\]:slide-in-from-right-2/g, '__p1__').replace(/data\-\[side=right\]:slide-in-from-left-2/g, 'data-[side=left]:slide-in-from-right-2').replace(/__p1__/g, 'data-[side=right]:slide-in-from-left-2')
    : base

  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        ref={ref}
        align={align}
        sideOffset={sideOffset}
        className={cn(contentClass, className)}
        {...props}
      />
    </PopoverPrimitive.Portal>
  )
})
PopoverContent.displayName = PopoverPrimitive.Content.displayName

export { Popover, PopoverTrigger, PopoverContent }
