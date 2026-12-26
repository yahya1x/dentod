export interface CompetitorData {
  slug: string
  name: string
  fullName: string
  tagline: string
  verdict: string[]
  features: {
    category: string
    items: {
      feature: string
      dentod: boolean | string
      competitor: boolean | string
    }[]
  }[]
  differences: {
    title: string
    description: string
  }[]
  competitorPricing: string
  faqs: { question: string; answer: string }[]
}
