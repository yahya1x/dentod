// Client-safe re-exports + view types for the public help center components.
// (Kept separate from lib/help-center.ts, which is server-only.)
export { getHelpIcon, getColorTheme } from '@/components/help/help-theme'

export interface HelpCategoryCardLike {
  id: string
  title: string
  description: string
  slug: string
  icon: string
  color: string
  articleCount: number
}

export interface HelpNavCategoryLike {
  id: string
  title: string
  slug: string
}
