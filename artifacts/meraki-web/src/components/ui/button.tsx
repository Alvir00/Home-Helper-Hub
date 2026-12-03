import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-[510] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-action text-action-foreground hover:bg-action/90",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline:
          "border border-border bg-panel text-ink hover:border-white/20 hover:bg-panel/80",
        secondary:
          "bg-panel text-ink border border-border hover:bg-panel/80",
        ghost:
          "border border-border bg-transparent text-muted-foreground hover:border-white/20 hover:text-ink",
        glass:
          "border border-border bg-panel text-ink hover:border-white/20 hover:bg-panel/80",
        link: "text-action underline-offset-4 hover:underline",
        dark: "bg-action text-action-foreground hover:bg-action/90",
        deal: "border border-border bg-panel text-ink hover:border-white/20",
      },
      size: {
        default: "min-h-10 px-4 text-sm",
        sm: "min-h-8 px-3 text-xs",
        lg: "min-h-12 px-6 text-sm",
        icon: "h-10 w-10 px-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
