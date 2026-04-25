const STORAGE_VERSION = 2;

const DEFAULT_DRAFTS = [
  {
    id: 'aops-li-002',
    platform: 'linkedin',
    title: 'Post 2 — Enemy Frame',
    campaign: 'aops-linkedin-q2-2026',
    status: 'skipped',
    createdAt: '2026-03-30T00:00:00Z',
    updatedAt: '2026-03-31T00:22:00Z',
    content: `Most business owners think the choice is:\n\n1. do everything themselves  \n2. buy rigid SaaS  \n3. hire consultants every time something changes\n\nThat's a bad set of options.\n\nDIY makes you the bottleneck.  \nSaaS makes you adapt to the tool.  \nConsultants make you dependent.\n\nThere should be a middle ground.\n\nThat's what aops.studio is:\na custom AI execution layer that helps solopreneurs and lean operators run with more consistency, follow-up, and leverage — while still owning their systems.\n\nBest part:\n- you keep your data\n- you keep your workflows\n- you keep agency\n- you stop carrying the whole business in your head\n\nIf you've outgrown duct-tape ops but don't want to hand your business over to black-box software:\n→ https://aops.studio/quiz`
  },
  {
    id: 'aops-li-003',
    platform: 'linkedin',
    title: 'Post 3 — Ownership Frame',
    campaign: 'aops-linkedin-q2-2026',
    status: 'queued',
    createdAt: '2026-03-30T00:00:00Z',
    updatedAt: '2026-03-30T00:00:00Z',
    content: `The real risk in most small businesses isn't lack of effort.\n\nIt's operational dependency.\n\nDependency on:\n- the founder remembering everything\n- one-off manual work\n- scattered tools\n- undocumented processes\n- vendors nobody can easily replace\n\nThat's why growth feels heavier than it should.\n\naops.studio helps solve that by building a custom AI execution layer around your business.\n\nNot generic software.  \nNot another dashboard.  \nNot "just use Zapier harder."\n\nA system you actually own:\n- your data\n- your logic\n- your workflows\n- your operating memory\n\nThat's how solopreneurs start performing like larger teams.\n\nOwn your data. Keep your agency. Stop being the bottleneck.\n\nStart here:\n→ https://aops.studio/quiz`
  }
];

const DEFAULT_SETTINGS = {
  autoPost: false,
  markPostedAfterPublish: true,
  useNextQueuedDraft: true,
  defaultPlatform: 'linkedin'
};
