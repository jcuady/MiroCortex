"use client"

import { Brain } from "lucide-react"
import { cn } from "@/lib/utils"

/**
 * A decorative Brain icon component with Miro styling.
 * Can be used standalone or as visual content.
 */
export function BrainIcon({
    className,
    size = "md",
}: {
    className?: string
    size?: "sm" | "md" | "lg"
}) {
    const sizeMap = {
        sm: "w-8 h-8",
        md: "w-12 h-12",
        lg: "w-24 h-24",
    }

    return (
        <div className={cn("flex items-center justify-center", className)}>
            <Brain className={cn(sizeMap[size], "text-[#2D9CDB]")} />
        </div>
    )
}
