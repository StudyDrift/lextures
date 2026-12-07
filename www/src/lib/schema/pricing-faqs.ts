/**
 * Pricing FAQ pairs — must match visible copy on pricing-page.tsx (FR-13).
 */
import type { FaqPair } from './faq'

export const PRICING_FAQS: FaqPair[] = [
  {
    question: 'Is self-hosting really free?',
    answer:
      'Yes. The software is open source under AGPL-3.0. You pay for your own servers, Postgres, and optional AI API keys — not per-seat licensing to us.',
  },
  {
    question: 'Do all features work out of the box when I self-host?',
    answer:
      'The codebase includes K–12, higher-ed, and homeschool capabilities. Some surfaces (parent portal, public catalog, Stripe billing) are controlled by platform feature flags your admin enables in Settings → Global platform.',
  },
  {
    question: 'How do university and district accounts work?',
    answer:
      'Institutions receive a dedicated environment — hosted by us or on infrastructure you control — with SSO, provisioning, and support scoped to your rollout. Hosted pricing is per student with bulk discounts; open the pricing calculator from this page to estimate cost, then request information when you are ready to talk.',
  },
  {
    question: 'How do homeschool accounts work?',
    answer:
      'A parent creates a family account at self.lextures.com and adds up to 8 children by name; the children do not need email addresses. The free account includes child sign-in by PIN or pictures, the starter library, your own courses, progress and a gradebook for each child, the hours log with CSV and PDF export, the transcript PDF, the portfolio export, and free marketplace courses.',
  },
  {
    question: 'What does the $20/month homeschool plan add, and is it per child?',
    answer:
      'The $20/month plan is per parent account, not per child. While you subscribe, your parent account has access to every paid marketplace course without buying each one separately. If you only want one or two paid courses, you can buy them one at a time instead, and a course bought that way can be assigned to a child on your account. Everything in the free family account works without a subscription.',
  },
  {
    question: 'Does AI cost extra?',
    answer:
      'AI-assisted question generation, tutoring, and grading require a customer-provided AI provider key (bring-your-own-key) configured in your instance — for example OpenRouter, Anthropic, OpenAI, Azure OpenAI, Bedrock, or Vertex. The LMS works without AI; adaptive IRT and spaced repetition do not require it.',
  },
  {
    question: 'Can we use Lextures inside Canvas or Moodle?',
    answer:
      'Yes. Lextures implements LTI 1.3 as both a tool provider (embed in another LMS) and a platform consumer (launch external tools). Grade passback uses AGS.',
  },
  {
    question: 'What about mobile apps?',
    answer:
      'Native iOS and Android apps in the repo connect to your API. Students, instructors, and parents (when the parent portal is enabled) use the same backend as the web app.',
  },
]
