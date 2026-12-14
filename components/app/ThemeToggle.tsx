'use client'

import { Moon, Sun } from 'lucide-react'

export function ThemeToggle() {
  function toggleTheme() {
    const root = document.documentElement
    const theme = root.dataset.theme === 'night' ? 'day' : 'night'
    root.dataset.theme = theme
    try {
      localStorage.setItem('megapay-theme', theme)
    } catch {
      // The current page can still switch themes if storage is unavailable.
    }
  }

  return (
    <button type="button" onClick={toggleTheme} className="p-2 rounded-lg text-gray-600 hover:bg-gray-100 focus-visible:ring-2 focus-visible:ring-accent-500">
      <span className="theme-day-action"><Moon className="h-5 w-5" aria-hidden /><span className="sr-only">Switch to Night mode</span></span>
      <span className="theme-night-action"><Sun className="h-5 w-5" aria-hidden /><span className="sr-only">Switch to Day mode</span></span>
    </button>
  )
}
