import { Globe, Zap, ShieldCheck } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface Benefit {
  icon: LucideIcon
  title: string
  description: string
}

export const benefits: Benefit[] = [
  {
    icon: Globe,
    title: 'Your Brand Everywhere',
    description:
      'Custom subdomain, your logo, your colors. Patients see your clinic, not our software.',
  },
  {
    icon: Zap,
    title: 'Live in 5 Minutes',
    description:
      'Sign up, brand it, go live. No installations, no servers, no waiting for IT.',
  },
  {
    icon: ShieldCheck,
    title: 'No IT Department Needed',
    description:
      'Cloud-hosted, auto-updates, we handle backups and security. You focus on dentistry.',
  },
]
