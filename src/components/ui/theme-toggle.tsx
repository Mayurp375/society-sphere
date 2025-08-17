
import * as React from "react"
import { Sun } from "lucide-react"

import { Button } from "@/components/ui/button"

export function ThemeToggle() {
  // Always show light theme icon since dark mode is disabled
  return (
    <Button variant="ghost" size="icon" disabled>
      <Sun className="h-[1.2rem] w-[1.2rem]" />
      <span className="sr-only">Light theme (Dark mode disabled)</span>
    </Button>
  )
}
