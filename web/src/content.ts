// Study content lives in /content at the repo root and is shared with the future mobile app.
import fmMcqs from '../../content/subjects/financial-management/mcqs.json'
import fmQa from '../../content/subjects/financial-management/qa.md?raw'
import fmNotes from '../../content/subjects/financial-management/notes.md?raw'
import pmMcqs from '../../content/subjects/production-management/mcqs.json'
import pmNotes from '../../content/subjects/production-management/notes.md?raw'
import pmQa from '../../content/subjects/production-management/qa.md?raw'

export type Mcq = { id: number; unit: number; question: string; options: string[]; answer: number; explanation: string }

export type SubjectInfo = {
  slug: string
  code: string
  name: string
  emoji: string
  notes?: string
  mcqs?: Mcq[]
  qa?: string
}

export const subjects: SubjectInfo[] = [
  { slug: 'consumer-behaviour', code: 'BBA N 401', name: 'Consumer Behaviour', emoji: '🛍️' },
  { slug: 'financial-management', code: 'BBA N 402', name: 'Financial Management', emoji: '💰', notes: fmNotes, mcqs: fmMcqs.mcqs, qa: fmQa },
  { slug: 'production-management', code: 'BBA N 403', name: 'Production Management', emoji: '🏭', notes: pmNotes, mcqs: pmMcqs.mcqs, qa: pmQa },
  { slug: 'sales-management', code: 'BBA N 404', name: 'Sales Management', emoji: '🤝' },
]

export const getSubject = (slug: string) => subjects.find((s) => s.slug === slug)
export const readyParts = (s: SubjectInfo) => [s.notes && 'Notes', s.mcqs && 'MCQs', s.qa && 'Q&A'].filter(Boolean) as string[]
