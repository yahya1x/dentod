export interface Testimonial {
  quote: string
  name: string
  role: string
  clinic: string
}

export const testimonials: Testimonial[] = [
  {
    quote:
      'We went from paper scheduling to a fully branded online booking portal in one afternoon. Our patients love it.',
    name: 'Dr. Sarah Mitchell',
    role: 'Clinic Owner',
    clinic: 'Bright Smile Dental',
  },
  {
    quote:
      'The dental charting and treatment tracking saves us hours every week. And it looks like our own custom software.',
    name: 'Dr. James Patel',
    role: 'Lead Dentist',
    clinic: 'ClearView Dental Care',
  },
  {
    quote:
      'Switching from OpenDental was the best decision. No more server maintenance, no more IT headaches.',
    name: 'Maria Gonzalez',
    role: 'Practice Manager',
    clinic: 'Family Dental Group',
  },
]
