import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-transparent whitespace-nowrap transition-[color,background-color,border-color,transform,opacity] duration-150 outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "display-button bg-primary text-primary-foreground hover:bg-primary/90",
        outline: "display-button border-input bg-transparent text-foreground hover:bg-secondary",
        secondary: "display-button bg-secondary text-secondary-foreground hover:bg-secondary/70",
        ghost: "display-button text-muted-foreground hover:bg-secondary hover:text-foreground",
        destructive:
          "display-button bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:ring-destructive/30",
        link: "text-sm font-medium text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-5 text-[0.8rem]",
        xs: "h-6 gap-1 rounded-lg px-2 text-[0.65rem]",
        sm: "h-9 rounded-lg px-3 text-xs",
        lg: "h-12 px-6 text-sm",
        icon: "size-11",
        "icon-xs": "size-6 rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-9 rounded-lg",
        "icon-lg": "size-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
