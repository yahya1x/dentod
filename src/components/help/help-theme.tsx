import {
  HelpCircle,
  BookOpen,
  Rocket,
  Settings,
  CreditCard,
  Calendar,
  Users,
  Stethoscope,
  FileText,
  Shield,
  Bell,
  Smartphone,
  Wrench,
  LifeBuoy,
  Star,
  Lock,
  type LucideIcon,
} from 'lucide-react'

// Curated set of icons admins can assign to a category.
export const HELP_ICONS: Record<string, LucideIcon> = {
  HelpCircle,
  BookOpen,
  Rocket,
  Settings,
  CreditCard,
  Calendar,
  Users,
  Stethoscope,
  FileText,
  Shield,
  Bell,
  Smartphone,
  Wrench,
  LifeBuoy,
  Star,
  Lock,
}

export const HELP_ICON_NAMES = Object.keys(HELP_ICONS)

export function getHelpIcon(name: string | null | undefined): LucideIcon {
  return (name && HELP_ICONS[name]) || HelpCircle
}

// Color themes — each maps to text / background / border utility classes.
export interface ColorTheme {
  label: string
  text: string
  bg: string
  border: string
}

export const COLOR_THEMES: Record<string, ColorTheme> = {
  indigo: { label: 'Indigo', text: 'text-indigo-600', bg: 'bg-indigo-50', border: 'border-indigo-200' },
  teal: { label: 'Teal', text: 'text-teal-600', bg: 'bg-teal-50', border: 'border-teal-200' },
  blue: { label: 'Blue', text: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-200' },
  green: { label: 'Green', text: 'text-green-600', bg: 'bg-green-50', border: 'border-green-200' },
  amber: { label: 'Amber', text: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200' },
  rose: { label: 'Rose', text: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-200' },
  purple: { label: 'Purple', text: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-200' },
  sky: { label: 'Sky', text: 'text-sky-600', bg: 'bg-sky-50', border: 'border-sky-200' },
}

export const COLOR_THEME_KEYS = Object.keys(COLOR_THEMES)

export function getColorTheme(key: string | null | undefined): ColorTheme {
  return (key && COLOR_THEMES[key]) || COLOR_THEMES.indigo
}
