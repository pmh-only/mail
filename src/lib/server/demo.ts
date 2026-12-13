import { randomUUID } from 'node:crypto'
import { env } from '$lib/server/env-private'
import { ensureSeenFlag, isAlwaysReadMailbox } from '../mailbox'
import { contactDisplay, normalizeEmail, parseAddressFields, type ContactInput } from './contacts'
import { normalizeFilterConditions, type FilterConditionSet } from '$lib/filter-conditions'
import { outgoingMessageBody } from './outgoing-message'
import { DEFAULT_QUIET_HOURS, type QuietHoursConfig } from './quiet-hours'
import { SharedMessageReads } from './shared-message-reads'

type DemoUser = {
  id: string
  name: string
  email: string
  emailVerified: boolean
  createdAt: Date
  updatedAt: Date
}

type DemoSession = {
  id: string
  userId: string
  token: string
  expiresAt: Date
  createdAt: Date
  updatedAt: Date
}

export function isDemoModeEnabled() {
  const value = env.DEMO_MODE?.trim().toLowerCase()
  return value === '1' || value === 'true' || value === 'yes' || value === 'on'
}

export type DemoConfigSection = {
  id: string
  name: string
  host: string
  port: number
  secure: boolean
  allowInvalidCertificate: boolean
  user: string
  password: string
  source: string
}

type DemoDisplayConfig = {
  signature: string
  signatureProfiles: DemoSignature[]
  imap: DemoConfigSection & { mailbox: string; pollSeconds: number }
  imapServers: Array<DemoConfigSection & { mailbox: string; pollSeconds: number }>
  smtp: DemoConfigSection & { from: string; undoSendSeconds: number }
  smtpServers: Array<DemoConfigSection & { from: string }>
  github: {
    clientId: string
    clientSecret: string
    source: string
  }
  discord: {
    clientId: string
    clientSecret: string
    source: string
  }
  oidc: {
    issuer: string
    authorizationUrl: string
    tokenUrl: string
    userInfoUrl: string
    legacyDiscoveryUrl: string
    clientId: string
    clientSecret: string
    source: string
  }
  openai: {
    apiKey: string
    apiKeySource: string
    model: string
    importanceClassification: boolean
    source: string
  }
  quietHours: QuietHoursConfig
}

type DemoSignature = {
  id: number
  name: string
  html: string
  isDefault: boolean
  createdAt: Date
  updatedAt: Date
}

export type DemoMailRow = {
  id: number
  messageId: string
  mailbox: string
  uid: number
  flags: string
  subject: string
  from: string
  to: string
  cc: string
  preview: string
  receivedAt: Date | null
  snoozedUntil?: Date | null
  threadId: string | null
  textContent: string
  htmlContent: string | null
  replyTo: string | null
  inReplyTo: string | null
  references: string | null
  sendStatus?: 'sending' | 'failed' | 'sent' | null
  smtpJobId?: number | null
}

function isUnreadDemoMessage(message: Pick<DemoMailRow, 'mailbox' | 'flags'>) {
  return !isAlwaysReadMailbox(message.mailbox) && !JSON.parse(message.flags).includes('\\Seen')
}

function normalizeDemoMailRowFlags<T extends DemoMailRow>(message: T): T {
  return message
}

function isActiveDemoMessage(message: Pick<DemoMailRow, 'snoozedUntil'>) {
  return !message.snoozedUntil || message.snoozedUntil.getTime() <= Date.now()
}

type DemoAttachment = {
  id: number
  messageId: string
  filename: string
  contentType: string
  size: number
  content: Buffer
}

type DemoContact = {
  id: number
  name: string
  email: string
  source: 'auto' | 'manual'
  useCount: number
  lastUsedAt: Date | null
  updatedAt: Date
}

type DemoContactGroup = {
  id: number
  name: string
  description: string
  contactIds: number[]
  updatedAt: Date
}

type DemoDraft = {
  id: number
  toAddr: string
  cc: string
  bcc: string
  subject: string
  html: string
  attachments: string
  inReplyTo: string | null
  createdAt: Date
  updatedAt: Date
}

type DemoFilter = {
  id: number
  field: string
  operator: string
  value: string
  conditions: FilterConditionSet | null
  action: string
  target: string | null
  enabled: boolean
  sortOrder: number
}

type DemoMessageTemplate = {
  id: number
  name: string
  subject: string
  html: string
  isSnippet: boolean
  createdAt: Date
  updatedAt: Date
}

type DemoSenderRule = {
  id: number
  type: 'block' | 'allow'
  sender: string
  normalizedSender: string
  createdAt: Date
}

type DemoMailbox = {
  path: string
  name: string
  delimiter: string
}

const now = Date.now()
const DEMO_RESET_MS = 10 * 60 * 1000

const demoConfig: DemoDisplayConfig = {
  signature: '<p>Best,<br />Demo User</p>',
  signatureProfiles: [
    {
      id: 1,
      name: 'Default',
      html: '<p>Best,<br />Demo User</p>',
      isDefault: true,
      createdAt: new Date(now),
      updatedAt: new Date(now)
    }
  ],
  imap: {
    id: 'primary',
    name: 'Primary',
    host: 'demo-imap.local',
    port: 993,
    secure: true,
    allowInvalidCertificate: false,
    user: 'demo@example.com',
    password: 'demo-password',
    mailbox: 'Inbox',
    pollSeconds: 15,
    source: 'demo'
  },
  smtp: {
    id: 'primary',
    name: 'Primary',
    host: 'demo-smtp.local',
    port: 587,
    secure: false,
    allowInvalidCertificate: false,
    user: 'demo@example.com',
    password: 'demo-password',
    from: 'Demo User <demo@example.com>',
    undoSendSeconds: 0,
    source: 'demo'
  },
  get imapServers() {
    return [this.imap]
  },
  get smtpServers() {
    return [this.smtp]
  },
  github: {
    clientId: '',
    clientSecret: '',
    source: 'demo'
  },
  discord: {
    clientId: '',
    clientSecret: '',
    source: 'demo'
  },
  oidc: {
    issuer: 'https://demo-identity.local',
    authorizationUrl: 'https://demo-identity.local/authorize',
    tokenUrl: 'https://demo-identity.local/token',
    userInfoUrl: 'https://demo-identity.local/userinfo',
    legacyDiscoveryUrl: '',
    clientId: 'demo-client',
    clientSecret: 'demo-secret',
    source: 'demo'
  },
  openai: {
    apiKey: '',
    apiKeySource: 'demo',
    model: 'gpt-4.1-mini',
    importanceClassification: true,
    source: 'demo'
  },
  quietHours: { ...DEFAULT_QUIET_HOURS }
}

const demoMailboxes: DemoMailbox[] = [
  { path: 'Inbox', name: 'Inbox', delimiter: '/' },
  { path: 'Sent', name: 'Sent', delimiter: '/' },
  { path: 'Archive', name: 'Archive', delimiter: '/' },
  { path: 'Trash', name: 'Trash', delimiter: '/' },
  { path: 'Spam', name: 'Spam', delimiter: '/' }
]

const longDemoMailSections = [
  {
    heading: 'Why this guide exists',
    paragraphs: [
      'A calm launch is usually the result of many small decisions made before anyone opens the control room. This field guide collects the routines that helped our team stay focused during a week of rehearsals, handoffs, and production changes. It is intentionally detailed so that a new teammate can follow the reasoning instead of memorizing a sequence of buttons.',
      'Treat the guide as a map rather than a script. Every release has its own constraints, and the person closest to a problem should still use judgment. The useful habit is to make the current state visible, name the next decision, and leave enough context that another person can continue without starting over.'
    ]
  },
  {
    heading: 'The day before',
    paragraphs: [
      'Begin with the boring checks while there is still time to correct them. Confirm that the release artifact is immutable, the migration plan has been rehearsed, the rollback version is available, and the people responsible for infrastructure can reach the systems they may need. Open every dashboard from the same network and account that will be used during the release.',
      'Write down the expected shape of normal traffic. Record request volume, queue depth, error rate, database load, and delivery latency for an ordinary period. A graph without a baseline encourages guesswork, especially when normal daily variation happens at the same time as the release.'
    ]
  },
  {
    heading: 'Opening the room',
    paragraphs: [
      'Start the working session fifteen minutes early. Pin one message containing the release version, links to observability tools, the decision log, and the rollback command. Assign a coordinator, an operator, and an observer. The coordinator protects the sequence of work, the operator makes changes, and the observer watches signals without being distracted by the mechanics.',
      'Use plain language in status updates. Say what changed, when it changed, what signal should respond, and when the team will evaluate it. Avoid a stream of screenshots without interpretation. A concise written timeline becomes invaluable if the team later needs to understand why a decision looked reasonable at that moment.'
    ]
  },
  {
    heading: 'First production step',
    paragraphs: [
      'Prefer the smallest production change that can prove the path works. Route a narrow slice of traffic, process a limited batch, or enable the feature for internal accounts. Hold that state long enough to observe delayed work as well as immediate requests. Fast endpoints can look healthy while queues, notifications, or scheduled tasks quietly accumulate failures.',
      'Compare the new slice with an unchanged slice whenever possible. Relative differences are easier to interpret than isolated numbers. If both groups slow down together, the cause may be unrelated to the release. If only the changed group moves, the team has a stronger signal and can investigate with less speculation.'
    ]
  },
  {
    heading: 'Reading the signals',
    paragraphs: [
      'No single dashboard can declare a release healthy. Combine technical signals with the experience of a person completing the primary workflow. Watch logs for unfamiliar patterns, but also send a message, open the resulting conversation, download a file, and repeat the flow on a narrow screen. Synthetic probes often miss the friction introduced between individually healthy endpoints.',
      'Pay attention to absence as well as spikes. A drop in background activity may mean workers stopped polling. A perfectly flat latency chart may mean no requests are reaching the new instances. Ask what evidence should exist if the system is working, then verify that evidence directly.'
    ]
  },
  {
    heading: 'When something looks wrong',
    paragraphs: [
      'Pause expansion before beginning a broad investigation. Preserve the current traffic split and note the exact time. Decide whether the system is safe to observe for another few minutes or whether users are accumulating harm. This distinction keeps the team from rolling back harmless visual noise while also preventing a prolonged debate during a real incident.',
      'Choose one hypothesis at a time and state what would disprove it. Gather the smallest piece of evidence needed, then update the decision log. Parallel investigation is useful only when ownership is explicit; otherwise several people repeat the same query while an important subsystem receives no attention.'
    ]
  },
  {
    heading: 'Rollback is a normal operation',
    paragraphs: [
      'A rollback is not a verdict on the quality of the work. It is a tool for reducing uncertainty and restoring a known state. Define rollback thresholds before the release so the team does not negotiate them under pressure. Include both hard limits, such as sustained failed requests, and softer limits, such as an unexplained change that cannot be bounded quickly.',
      'After initiating rollback, continue observing until the system has drained delayed work and returned to baseline. Reverting application instances may not reverse data already written or jobs already queued. Confirm each layer separately, communicate what remains in flight, and resist closing the room merely because the deployment interface is green.'
    ]
  },
  {
    heading: 'Communication during uncertainty',
    paragraphs: [
      'Separate the working channel from broad updates. The working channel can contain hypotheses and raw evidence; the update channel should contain confirmed impact, current mitigation, and the time of the next report. This protects stakeholders from having to distinguish investigation notes from conclusions while allowing engineers to think in public.',
      'Use specific timestamps and avoid vague phrases such as recently or for a while. If impact is not known, say that it is being measured rather than calling it minor. Trust grows when updates distinguish facts, estimates, and open questions.'
    ]
  },
  {
    heading: 'Completing the rollout',
    paragraphs: [
      'Expand in deliberate stages and keep the observation window consistent. At each stage, record the traffic level, the important signals, and the decision to continue. Do not compress the final stages simply because the early ones were quiet; capacity effects and uneven data distribution often appear only near full volume.',
      'Once all traffic is on the new version, run the primary workflow again and check delayed systems one final time. Confirm that temporary overrides, muted alerts, and elevated permissions have been removed. A release is complete when the operating environment is normal, not merely when the newest code is serving requests.'
    ]
  },
  {
    heading: 'The next morning',
    paragraphs: [
      'Review overnight trends before declaring lasting success. Look for retries, storage growth, slow periodic jobs, and changes in support volume. Some regressions need a full cycle before becoming visible. Capture these observations while the release timeline is still easy to reconstruct.',
      'Hold a short review focused on improving the system of work. Keep what reduced uncertainty, remove steps that produced no useful evidence, and assign owners to follow-up tasks. The goal is not to produce a ceremonial document; it is to make the next release less dependent on memory and heroics.'
    ]
  },
  {
    heading: 'A note for the next operator',
    paragraphs: [
      'If you are reading this while preparing a release, take a breath and simplify the room. Make the current version and traffic state obvious. Ensure one person is making changes and another is watching outcomes. Write down the next decision before collecting more data.',
      'Good operations work can feel uneventful. That is not a lack of progress. A sequence of reversible changes, patient observation, and clear handoffs is exactly what allows a team to move quickly without turning every release into an emergency.'
    ]
  }
]

const longDemoMailText = longDemoMailSections
  .map(({ heading, paragraphs }) => `${heading}\n\n${paragraphs.join('\n\n')}`)
  .join('\n\n')
const longDemoMailHtml = longDemoMailSections
  .map(
    ({ heading, paragraphs }) =>
      `<section><h2>${heading}</h2>${paragraphs.map((paragraph) => `<p>${paragraph}</p>`).join('')}</section>`
  )
  .join('')

let demoMessages: DemoMailRow[] = [
  {
    id: 101,
    messageId: '<demo-1@mail.local>',
    mailbox: 'Inbox',
    uid: 101,
    flags: '[]',
    subject: 'Welcome to demo mode',
    from: 'Product Team <team@example.com>',
    to: 'Demo User <demo@example.com>',
    cc: '',
    preview:
      'This inbox runs entirely in memory so you can explore compose, drafts, contacts, filters, threads, sharing, and attachments safely.',
    receivedAt: new Date(now - 45 * 60 * 1000),
    threadId: 'thread-demo-welcome',
    textContent:
      'Welcome to demo mode. This inbox runs entirely in memory so you can explore compose, drafts, contacts, filters, threads, sharing, and attachments safely.',
    htmlContent:
      '<p>Welcome to <strong>demo mode</strong>.</p><p>This inbox runs entirely in memory so you can explore compose, drafts, contacts, filters, threads, sharing, and attachments safely.</p>',
    replyTo: 'team@example.com',
    inReplyTo: null,
    references: null
  },
  {
    id: 102,
    messageId: '<demo-2@mail.local>',
    mailbox: 'Inbox',
    uid: 102,
    flags: '["\\\\Seen"]',
    subject: 'Launch checklist thread',
    from: 'Alex Founder <alex@example.com>',
    to: 'Demo User <demo@example.com>',
    cc: 'Nina Ops <nina@example.com>',
    preview: 'Can you review the launch checklist before the customer walkthrough this afternoon?',
    receivedAt: new Date(now - 3 * 60 * 60 * 1000),
    threadId: 'thread-demo-launch',
    textContent:
      'Can you review the launch checklist before the customer walkthrough this afternoon?',
    htmlContent:
      '<p>Can you review the <strong>launch checklist</strong> before the customer walkthrough this afternoon?</p>',
    replyTo: 'alex@example.com',
    inReplyTo: null,
    references: null
  },
  {
    id: 103,
    messageId: '<demo-3@mail.local>',
    mailbox: 'Inbox',
    uid: 103,
    flags: '[]',
    subject: 'Re: Launch checklist thread',
    from: 'Nina Ops <nina@example.com>',
    to: 'Demo User <demo@example.com>',
    cc: 'Alex Founder <alex@example.com>',
    preview: 'Added the final screenshots and attached the rollout brief for the demo meeting.',
    receivedAt: new Date(now - 2 * 60 * 60 * 1000),
    threadId: 'thread-demo-launch',
    textContent: 'Added the final screenshots and attached the rollout brief for the demo meeting.',
    htmlContent:
      '<p>Added the final screenshots and attached the rollout brief for the demo meeting.</p>',
    replyTo: 'nina@example.com',
    inReplyTo: '<demo-2@mail.local>',
    references: '<demo-2@mail.local>'
  },
  {
    id: 104,
    messageId: '<demo-4@mail.local>',
    mailbox: 'Archive',
    uid: 104,
    flags: '["\\\\Seen"]',
    subject: 'Quarterly numbers attached',
    from: 'Finance <finance@example.com>',
    to: 'Demo User <demo@example.com>',
    cc: '',
    preview: 'Archive sample with an attachment for preview and download.',
    receivedAt: new Date(now - 26 * 60 * 60 * 1000),
    threadId: 'thread-demo-finance',
    textContent: 'Archive sample with an attachment for preview and download.',
    htmlContent: '<p>Archive sample with an attachment for preview and download.</p>',
    replyTo: 'finance@example.com',
    inReplyTo: null,
    references: null
  },
  {
    id: 105,
    messageId: '<demo-5@mail.local>',
    mailbox: 'Spam',
    uid: 105,
    flags: '[]',
    subject: 'You won a suspicious prize',
    from: 'Totally Legit <spam@example.net>',
    to: 'Demo User <demo@example.com>',
    cc: '',
    preview: 'Spam mailbox sample so move and recovery actions have somewhere to go.',
    receivedAt: new Date(now - 9 * 60 * 60 * 1000),
    threadId: 'thread-demo-spam',
    textContent: 'Spam mailbox sample so move and recovery actions have somewhere to go.',
    htmlContent: '<p>Spam mailbox sample so move and recovery actions have somewhere to go.</p>',
    replyTo: null,
    inReplyTo: null,
    references: null
  },
  {
    id: 106,
    messageId: '<demo-6@mail.local>',
    mailbox: 'Inbox',
    uid: 106,
    flags: '[]',
    subject: 'Customer feedback from pilot group',
    from: 'Maya Customer Success <maya@example.com>',
    to: 'Demo User <demo@example.com>',
    cc: 'Alex Founder <alex@example.com>',
    preview:
      'Three pilot users asked for faster search, clearer attachment previews, and keyboard shortcut hints.',
    receivedAt: new Date(now - 70 * 60 * 1000),
    threadId: 'thread-demo-pilot',
    textContent:
      'Three pilot users asked for faster search, clearer attachment previews, and keyboard shortcut hints. We should highlight those in the walkthrough.',
    htmlContent:
      '<p>Three pilot users asked for faster search, clearer attachment previews, and keyboard shortcut hints.</p><p>We should highlight those in the walkthrough.</p>',
    replyTo: 'maya@example.com',
    inReplyTo: null,
    references: null
  },
  {
    id: 107,
    messageId: '<demo-7@mail.local>',
    mailbox: 'Inbox',
    uid: 107,
    flags: '["\\\\Seen"]',
    subject: 'Design review notes',
    from: 'Iris Design <iris@example.com>',
    to: 'Demo User <demo@example.com>',
    cc: '',
    preview:
      'Spacing in the message pane looks good, but the empty states need stronger copy and a clearer next step.',
    receivedAt: new Date(now - 5 * 60 * 60 * 1000),
    threadId: 'thread-demo-design',
    textContent:
      'Spacing in the message pane looks good, but the empty states need stronger copy and a clearer next step.',
    htmlContent:
      '<p>Spacing in the message pane looks good, but the empty states need stronger copy and a clearer next step.</p>',
    replyTo: 'iris@example.com',
    inReplyTo: null,
    references: null
  },
  {
    id: 108,
    messageId: '<demo-8@mail.local>',
    mailbox: 'Inbox',
    uid: 108,
    flags: '[]',
    subject: 'Re: Design review notes',
    from: 'Demo User <demo@example.com>',
    to: 'Iris Design <iris@example.com>',
    cc: '',
    preview:
      'Agreed. I will tighten the empty state copy and keep the current layout density for the demo build.',
    receivedAt: new Date(now - 4 * 60 * 60 * 1000),
    threadId: 'thread-demo-design',
    textContent:
      'Agreed. I will tighten the empty state copy and keep the current layout density for the demo build.',
    htmlContent:
      '<p>Agreed. I will tighten the empty state copy and keep the current layout density for the demo build.</p>',
    replyTo: 'demo@example.com',
    inReplyTo: '<demo-7@mail.local>',
    references: '<demo-7@mail.local>'
  },
  {
    id: 109,
    messageId: '<demo-9@mail.local>',
    mailbox: 'Inbox',
    uid: 109,
    flags: '[]',
    subject: 'Weekly metrics snapshot',
    from: 'Metrics Bot <metrics@example.com>',
    to: 'Demo User <demo@example.com>',
    cc: '',
    preview:
      'Inbox zero rate is up 12 percent, average response time is down 18 percent, and mobile usage continues to climb.',
    receivedAt: new Date(now - 8 * 60 * 60 * 1000),
    threadId: 'thread-demo-metrics',
    textContent:
      'Inbox zero rate is up 12 percent, average response time is down 18 percent, and mobile usage continues to climb.',
    htmlContent:
      '<p>Inbox zero rate is up 12 percent, average response time is down 18 percent, and mobile usage continues to climb.</p>',
    replyTo: 'metrics@example.com',
    inReplyTo: null,
    references: null
  },
  {
    id: 110,
    messageId: '<demo-10@mail.local>',
    mailbox: 'Sent',
    uid: 110,
    flags: '["\\\\Seen"]',
    subject: 'Recap for investor sync',
    from: 'Demo User <demo@example.com>',
    to: 'Board <board@example.com>',
    cc: '',
    preview:
      'Sharing the short product recap ahead of tomorrow morning so everyone can review the inbox demo flow.',
    receivedAt: new Date(now - 13 * 60 * 60 * 1000),
    threadId: 'thread-demo-investor',
    textContent:
      'Sharing the short product recap ahead of tomorrow morning so everyone can review the inbox demo flow.',
    htmlContent:
      '<p>Sharing the short product recap ahead of tomorrow morning so everyone can review the inbox demo flow.</p>',
    replyTo: 'demo@example.com',
    inReplyTo: null,
    references: null
  },
  {
    id: 111,
    messageId: '<demo-11@mail.local>',
    mailbox: 'Trash',
    uid: 111,
    flags: '["\\\\Seen"]',
    subject: 'Obsolete staging alert',
    from: 'Infra Alerts <infra@example.com>',
    to: 'Demo User <demo@example.com>',
    cc: '',
    preview:
      'Old alert retained in Trash so delete and restore related UI states have realistic content.',
    receivedAt: new Date(now - 30 * 60 * 60 * 1000),
    threadId: 'thread-demo-alerts',
    textContent:
      'Old alert retained in Trash so delete and restore related UI states have realistic content.',
    htmlContent:
      '<p>Old alert retained in Trash so delete and restore related UI states have realistic content.</p>',
    replyTo: 'infra@example.com',
    inReplyTo: null,
    references: null
  },
  {
    id: 112,
    messageId: '<demo-12@mail.local>',
    mailbox: 'Inbox',
    uid: 112,
    flags: '["\\\\Seen"]',
    subject: 'A field guide to calm release days',
    from: 'Sam Reliability <sam@example.com>',
    to: 'Demo User <demo@example.com>',
    cc: 'Release Crew <release@example.com>',
    preview:
      'A detailed field guide covering preparation, observation, rollback, communication, and the morning after a production release.',
    receivedAt: new Date(now - 20 * 60 * 60 * 1000),
    threadId: 'thread-demo-long-read',
    textContent: longDemoMailText,
    htmlContent: longDemoMailHtml,
    replyTo: 'sam@example.com',
    inReplyTo: null,
    references: null
  }
]

const demoAttachments: DemoAttachment[] = [
  {
    id: 201,
    messageId: '<demo-3@mail.local>',
    filename: 'rollout-brief.txt',
    contentType: 'text/plain; charset=utf-8',
    content: Buffer.from('Demo rollout brief\n\n- Inbox\n- Threads\n- Contacts\n- Drafts\n'),
    size: Buffer.byteLength('Demo rollout brief\n\n- Inbox\n- Threads\n- Contacts\n- Drafts\n')
  },
  {
    id: 202,
    messageId: '<demo-4@mail.local>',
    filename: 'numbers.csv',
    contentType: 'text/csv; charset=utf-8',
    content: Buffer.from('month,revenue\nJan,12000\nFeb,16800\nMar,17450\n'),
    size: Buffer.byteLength('month,revenue\nJan,12000\nFeb,16800\nMar,17450\n')
  }
]

let demoContacts: DemoContact[] = [
  {
    id: 301,
    name: 'Alex Founder',
    email: 'alex@example.com',
    source: 'manual',
    useCount: 7,
    lastUsedAt: new Date(now - 2 * 60 * 60 * 1000),
    updatedAt: new Date(now - 2 * 24 * 60 * 60 * 1000)
  },
  {
    id: 302,
    name: 'Nina Ops',
    email: 'nina@example.com',
    source: 'auto',
    useCount: 4,
    lastUsedAt: new Date(now - 2 * 60 * 60 * 1000),
    updatedAt: new Date(now - 24 * 60 * 60 * 1000)
  }
]

let demoContactGroups: DemoContactGroup[] = []

let demoDrafts: DemoDraft[] = [
  {
    id: 401,
    toAddr: 'alex@example.com',
    cc: '',
    bcc: '',
    subject: 'Draft: follow-up notes',
    html: '<p>Here are the follow-up notes from the demo.</p>',
    attachments: '[]',
    inReplyTo: null,
    createdAt: new Date(now - 4 * 60 * 60 * 1000),
    updatedAt: new Date(now - 10 * 60 * 1000)
  }
]

let demoFilters: DemoFilter[] = [
  {
    id: 501,
    field: 'from',
    operator: 'contains',
    value: 'finance@example.com',
    conditions: {
      version: 1,
      match: 'all',
      conditions: [{ field: 'from', operator: 'contains', value: 'finance@example.com' }]
    },
    action: 'move',
    target: 'Archive',
    enabled: true,
    sortOrder: 0
  },
  {
    id: 502,
    field: 'subject',
    operator: 'contains',
    value: 'prize',
    conditions: {
      version: 1,
      match: 'all',
      conditions: [{ field: 'subject', operator: 'contains', value: 'prize' }]
    },
    action: 'spam',
    target: null,
    enabled: true,
    sortOrder: 1
  }
]

let demoMessageTemplates: DemoMessageTemplate[] = [
  {
    id: 601,
    name: 'Quick follow-up',
    subject: 'Following up',
    html: '<p>Hi,</p><p>Just following up on this. Let me know if you need anything else from me.</p><p>Thanks,</p>',
    isSnippet: false,
    createdAt: new Date(now - 3 * 24 * 60 * 60 * 1000),
    updatedAt: new Date(now - 3 * 24 * 60 * 60 * 1000)
  },
  {
    id: 602,
    name: 'Thanks snippet',
    subject: '',
    html: '<p>Thanks for the context. I will take a look and get back to you shortly.</p>',
    isSnippet: true,
    createdAt: new Date(now - 2 * 24 * 60 * 60 * 1000),
    updatedAt: new Date(now - 2 * 24 * 60 * 60 * 1000)
  }
]
let demoSenderRules: DemoSenderRule[] = []

const demoShares = new SharedMessageReads()
let nextMessageId = 113
let nextAttachmentId = 203
let nextContactId = 303
let nextDraftId = 402
let nextFilterId = 503
let nextMessageTemplateId = 603
let nextSenderRuleId = 601

const initialDemoConfig = {
  signature: demoConfig.signature,
  signatureProfiles: demoConfig.signatureProfiles.map((signature) => ({ ...signature })),
  imap: { ...demoConfig.imap },
  smtp: { ...demoConfig.smtp },
  github: { ...demoConfig.github },
  discord: { ...demoConfig.discord },
  oidc: { ...demoConfig.oidc }
}
const initialDemoMessages = demoMessages.map((message) => ({
  ...message,
  receivedAt: new Date(message.receivedAt!)
}))
const initialDemoAttachments = demoAttachments.map((attachment) => ({
  ...attachment,
  content: Buffer.from(attachment.content)
}))
const initialDemoContacts = demoContacts.map((contact) => ({
  ...contact,
  lastUsedAt: new Date(contact.lastUsedAt!),
  updatedAt: new Date(contact.updatedAt)
}))
const initialDemoDrafts = demoDrafts.map((draft) => ({
  ...draft,
  createdAt: new Date(draft.createdAt),
  updatedAt: new Date(draft.updatedAt)
}))
const initialDemoFilters = demoFilters.map((filter) => ({ ...filter }))
const initialDemoMessageTemplates = demoMessageTemplates.map((template) => ({
  ...template,
  createdAt: new Date(template.createdAt),
  updatedAt: new Date(template.updatedAt)
}))
const initialNextMessageId = nextMessageId
const initialNextAttachmentId = nextAttachmentId
const initialNextContactId = nextContactId
const initialNextDraftId = nextDraftId
const initialNextFilterId = nextFilterId
const initialNextMessageTemplateId = nextMessageTemplateId
const initialNextSenderRuleId = nextSenderRuleId

export function resetDemoState() {
  demoConfig.signature = initialDemoConfig.signature
  demoConfig.signatureProfiles = initialDemoConfig.signatureProfiles.map((signature) => ({
    ...signature
  }))
  Object.assign(demoConfig.imap, initialDemoConfig.imap)
  Object.assign(demoConfig.smtp, initialDemoConfig.smtp)
  Object.assign(demoConfig.github, initialDemoConfig.github)
  Object.assign(demoConfig.discord, initialDemoConfig.discord)
  Object.assign(demoConfig.oidc, initialDemoConfig.oidc)

  demoMessages = initialDemoMessages.map((message) => ({
    ...message,
    receivedAt: new Date(message.receivedAt!)
  }))
  demoAttachments.length = 0
  demoAttachments.push(
    ...initialDemoAttachments.map((attachment) => ({
      ...attachment,
      content: Buffer.from(attachment.content)
    }))
  )
  demoContacts = initialDemoContacts.map((contact) => ({
    ...contact,
    lastUsedAt: new Date(contact.lastUsedAt!),
    updatedAt: new Date(contact.updatedAt)
  }))
  demoContactGroups = []
  demoDrafts = initialDemoDrafts.map((draft) => ({
    ...draft,
    createdAt: new Date(draft.createdAt),
    updatedAt: new Date(draft.updatedAt)
  }))
  demoFilters = initialDemoFilters.map((filter) => ({ ...filter }))
  demoMessageTemplates = initialDemoMessageTemplates.map((template) => ({
    ...template,
    createdAt: new Date(template.createdAt),
    updatedAt: new Date(template.updatedAt)
  }))
  demoSenderRules = []
  demoShares.clear()

  nextMessageId = initialNextMessageId
  nextAttachmentId = initialNextAttachmentId
  nextContactId = initialNextContactId
  nextDraftId = initialNextDraftId
  nextFilterId = initialNextFilterId
  nextMessageTemplateId = initialNextMessageTemplateId
  nextSenderRuleId = initialNextSenderRuleId
}

if (isDemoModeEnabled()) {
  const timer = setInterval(resetDemoState, DEMO_RESET_MS)
  timer.unref()
}

const demoUser: DemoUser = {
  id: 'demo-user',
  name: 'Demo User',
  email: 'demo@example.com',
  emailVerified: true,
  createdAt: new Date(now - 30 * 24 * 60 * 60 * 1000),
  updatedAt: new Date(now)
}

const demoSession: DemoSession = {
  id: 'demo-session',
  userId: demoUser.id,
  token: 'demo-session-token',
  expiresAt: new Date(now + 365 * 24 * 60 * 60 * 1000),
  createdAt: new Date(now - 24 * 60 * 60 * 1000),
  updatedAt: new Date(now)
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function stripHtml(html: string) {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function looksKorean(value: string) {
  return /korean|ko\b|한국|한글/i.test(value)
}

function textPreview(value: string, fallback: string) {
  const normalized = stripHtml(value)
  return normalized || fallback
}

function sortedMessages(rows: DemoMailRow[]) {
  return [...rows].sort((left, right) => {
    const leftTime = left.receivedAt!.getTime()
    const rightTime = right.receivedAt!.getTime()
    if (rightTime !== leftTime) return rightTime - leftTime
    return right.uid - left.uid
  })
}

function serializeContactRow(contact: DemoContact) {
  return {
    id: contact.id,
    name: contact.name,
    email: contact.email,
    display: contactDisplay(contact),
    source: contact.source,
    useCount: contact.useCount,
    lastUsedAt: contact.lastUsedAt?.toISOString() ?? null,
    updatedAt: contact.updatedAt.toISOString()
  }
}

function serializeContactGroupRow(group: DemoContactGroup) {
  const members = group.contactIds
    .map((id) => demoContacts.find((contact) => contact.id === id))
    .filter((contact): contact is DemoContact => Boolean(contact))
    .map(serializeContactRow)

  return {
    id: group.id,
    name: group.name,
    description: group.description,
    display: `${group.name} (${members.length})`,
    members,
    updatedAt: group.updatedAt.toISOString()
  }
}

export function getDemoAuthSession() {
  return { user: demoUser, session: demoSession }
}

export function getDemoDisplayConfig() {
  const imap = { ...demoConfig.imap, password: '••••••••' }
  const smtp = { ...demoConfig.smtp, password: '••••••••' }
  return {
    signature: demoConfig.signature,
    signatureProfiles: demoConfig.signatureProfiles.map((signature) => ({ ...signature })),
    imap,
    imapServers: demoConfig.imapServers.map((server) => ({ ...server, password: '••••••••' })),
    smtp,
    smtpServers: demoConfig.smtpServers.map((server) => ({ ...server, password: '••••••••' })),
    github: { ...demoConfig.github },
    discord: { ...demoConfig.discord },
    oidc: { ...demoConfig.oidc, clientSecret: '••••••••' },
    openai: { ...demoConfig.openai, apiKey: demoConfig.openai.apiKey ? '••••••••' : '' },
    secretStorage: { configured: false, text: 'Demo mode' },
    quietHours: { ...demoConfig.quietHours }
  }
}

export function getDemoSignatureProfiles() {
  return demoConfig.signatureProfiles.map((signature) => ({ ...signature }))
}

export function getDemoImapConfig() {
  return { ...demoConfig.imap }
}

export function getDemoSmtpConfig() {
  return { ...demoConfig.smtp }
}

export function getDemoOidcConfig() {
  return { ...demoConfig.oidc }
}

export function saveDemoSettings(body: Record<string, unknown>) {
  if (typeof body.signature === 'string') demoConfig.signature = body.signature
  if (Array.isArray(body.signatureProfiles)) {
    const signatures = body.signatureProfiles
      .filter(
        (signature): signature is Record<string, unknown> =>
          Boolean(signature) && typeof signature === 'object'
      )
      .map((signature, index) => ({
        id: typeof signature.id === 'number' && signature.id > 0 ? signature.id : index + 1,
        name:
          typeof signature.name === 'string' && signature.name.trim()
            ? signature.name.trim()
            : `Signature ${index + 1}`,
        html: typeof signature.html === 'string' ? signature.html : '',
        isDefault: signature.isDefault === true,
        createdAt: new Date(),
        updatedAt: new Date()
      }))
    if (signatures.length > 0 && !signatures.some((signature) => signature.isDefault)) {
      signatures[0].isDefault = true
    }
    demoConfig.signatureProfiles = signatures
    demoConfig.signature =
      signatures.find((signature) => signature.isDefault)?.html ?? signatures[0]?.html ?? ''
  }
  if (body.imap && typeof body.imap === 'object') {
    const imap = body.imap as Record<string, unknown>
    if (typeof imap.host === 'string')
      demoConfig.imap.host = imap.host.trim() || demoConfig.imap.host
    if (typeof imap.port === 'number' && imap.port > 0) demoConfig.imap.port = imap.port
    if (typeof imap.secure === 'boolean') demoConfig.imap.secure = imap.secure
    if (typeof imap.allowInvalidCertificate === 'boolean') {
      demoConfig.imap.allowInvalidCertificate = imap.allowInvalidCertificate
    }
    if (typeof imap.user === 'string')
      demoConfig.imap.user = imap.user.trim() || demoConfig.imap.user
    if (typeof imap.password === 'string' && imap.password.trim() && imap.password !== '••••••••') {
      demoConfig.imap.password = imap.password
    }
    if (typeof imap.mailbox === 'string')
      demoConfig.imap.mailbox = imap.mailbox.trim() || demoConfig.imap.mailbox
    if (typeof imap.pollSeconds === 'number' && imap.pollSeconds > 0) {
      demoConfig.imap.pollSeconds = imap.pollSeconds
    }
  }

  if (body.smtp && typeof body.smtp === 'object') {
    const smtp = body.smtp as Record<string, unknown>
    if (typeof smtp.host === 'string')
      demoConfig.smtp.host = smtp.host.trim() || demoConfig.smtp.host
    if (typeof smtp.port === 'number' && smtp.port > 0) demoConfig.smtp.port = smtp.port
    if (typeof smtp.secure === 'boolean') demoConfig.smtp.secure = smtp.secure
    if (typeof smtp.allowInvalidCertificate === 'boolean') {
      demoConfig.smtp.allowInvalidCertificate = smtp.allowInvalidCertificate
    }
    if (typeof smtp.user === 'string')
      demoConfig.smtp.user = smtp.user.trim() || demoConfig.smtp.user
    if (typeof smtp.password === 'string' && smtp.password.trim() && smtp.password !== '••••••••') {
      demoConfig.smtp.password = smtp.password
    }
    if (typeof smtp.from === 'string')
      demoConfig.smtp.from = smtp.from.trim() || demoConfig.smtp.from
    if (typeof smtp.undoSendSeconds === 'number') {
      demoConfig.smtp.undoSendSeconds = Math.min(30, Math.max(0, Math.floor(smtp.undoSendSeconds)))
    }
  }

  if (body.openai && typeof body.openai === 'object') {
    const openai = body.openai as Record<string, unknown>
    if (openai.clearApiKey === true) demoConfig.openai.apiKey = ''
    if (typeof openai.apiKey === 'string' && openai.apiKey.trim() && openai.apiKey !== '••••••••') {
      demoConfig.openai.apiKey = openai.apiKey.trim()
    }
    if (typeof openai.model === 'string' && openai.model.trim()) {
      demoConfig.openai.model = openai.model.trim()
    }
    if (typeof openai.importanceClassification === 'boolean') {
      demoConfig.openai.importanceClassification = openai.importanceClassification
    }
  }

  if (body.oidc && typeof body.oidc === 'object') {
    const oidc = body.oidc as Record<string, unknown>
    for (const key of ['issuer', 'authorizationUrl', 'tokenUrl', 'userInfoUrl'] as const) {
      if (typeof oidc[key] === 'string') {
        demoConfig.oidc[key] = oidc[key].trim() || demoConfig.oidc[key]
      }
    }
    if (typeof oidc.clientId === 'string')
      demoConfig.oidc.clientId = oidc.clientId.trim() || demoConfig.oidc.clientId
    if (
      typeof oidc.clientSecret === 'string' &&
      oidc.clientSecret.trim() &&
      oidc.clientSecret !== '••••••••'
    ) {
      demoConfig.oidc.clientSecret = oidc.clientSecret
    }
  }

  for (const provider of ['github', 'discord'] as const) {
    const value = body[provider]
    if (!value || typeof value !== 'object') continue
    const config = value as Record<string, unknown>
    if (typeof config.clientId === 'string') demoConfig[provider].clientId = config.clientId.trim()
    if (
      typeof config.clientSecret === 'string' &&
      config.clientSecret.trim() &&
      config.clientSecret !== '••••••••'
    ) {
      demoConfig[provider].clientSecret = config.clientSecret
    }
  }

  if (body.quietHours && typeof body.quietHours === 'object') {
    const quietHours = body.quietHours as Record<string, unknown>
    if (typeof quietHours.enabled === 'boolean') demoConfig.quietHours.enabled = quietHours.enabled
    if (typeof quietHours.start === 'string') demoConfig.quietHours.start = quietHours.start
    if (typeof quietHours.end === 'string') demoConfig.quietHours.end = quietHours.end
    if (typeof quietHours.timezone === 'string')
      demoConfig.quietHours.timezone = quietHours.timezone
  }
}

export function listDemoImapMailboxes() {
  return [...demoMailboxes]
}

export function getDemoImapMailboxes() {
  return listDemoImapMailboxes()
}

export function getDemoUnreadCounts() {
  return Object.fromEntries(
    demoMailboxes.map((mailbox) => [
      mailbox.path,
      isAlwaysReadMailbox(mailbox.path)
        ? 0
        : demoMessages.filter(
            (message) => message.mailbox === mailbox.path && isUnreadDemoMessage(message)
          ).length
    ])
  ) as Record<string, number>
}

export function getDemoUnreadCount(mailbox = demoConfig.imap.mailbox) {
  if (isAlwaysReadMailbox(mailbox)) return 0

  return demoMessages.filter(
    (message) => message.mailbox === mailbox && isUnreadDemoMessage(message)
  ).length
}

export function getDemoSyncSummary() {
  return {
    syncing: false,
    configured: true,
    hasError: false,
    lastSyncedAt: new Date().toISOString(),
    lastMailReceivedAt: null,
    errorMessage: null,
    progress: null
  }
}

export function getDemoMailboxSyncStatus(mailboxPath: string) {
  const storedCount = demoMessages.filter((message) => message.mailbox === mailboxPath).length
  return {
    mailbox: mailboxPath,
    configured: true,
    skipped: true,
    syncing: false,
    fetchedCount: storedCount,
    storedCount,
    lastSyncedAt: new Date().toISOString(),
    lastError: null,
    reason: 'Demo data is preloaded.'
  }
}

export function listDemoStoredMessages(
  mailboxPath: string,
  limit = 100,
  offset = 0,
  unreadOnly = false
) {
  if (unreadOnly && isAlwaysReadMailbox(mailboxPath)) return []

  const msgs = demoMessages.filter(
    (message) =>
      message.mailbox === mailboxPath &&
      isActiveDemoMessage(message) &&
      (!unreadOnly || isUnreadDemoMessage(message))
  )
  return sortedMessages(msgs)
    .slice(offset, offset + limit)
    .map(normalizeDemoMailRowFlags)
}

export function countDemoStoredMessages(mailboxPath: string, unreadOnly = false) {
  if (unreadOnly && isAlwaysReadMailbox(mailboxPath)) return 0

  return demoMessages.filter(
    (message) =>
      message.mailbox === mailboxPath &&
      isActiveDemoMessage(message) &&
      (!unreadOnly || isUnreadDemoMessage(message))
  ).length
}

export function listDemoStoredThreads(
  mailboxPath: string,
  limit = 100,
  offset = 0,
  unreadOnly = false
) {
  if (unreadOnly && isAlwaysReadMailbox(mailboxPath)) return []

  const alwaysReadMailbox = isAlwaysReadMailbox(mailboxPath)
  const mailboxMessages = demoMessages.filter(
    (message) => message.mailbox === mailboxPath && isActiveDemoMessage(message)
  )
  const byThread = new Map<string, DemoMailRow[]>()
  for (const message of mailboxMessages) {
    const key = message.threadId!
    const bucket = byThread.get(key) ?? []
    bucket.push(message)
    byThread.set(key, bucket)
  }

  const rows = sortedMessages(
    [...byThread.values()].map((messages) => sortedMessages(messages)[0])
  ).map((message) => ({
    ...normalizeDemoMailRowFlags(message),
    threadCount: byThread.get(message.threadId!)!.length,
    hasUnread: alwaysReadMailbox
      ? false
      : byThread.get(message.threadId!)!.some(isUnreadDemoMessage)
  }))

  const filtered = unreadOnly ? rows.filter((r) => r.hasUnread) : rows
  return filtered.slice(offset, offset + limit)
}

export function countDemoStoredThreads(mailboxPath: string, unreadOnly = false) {
  const mailboxMessages = demoMessages.filter(
    (message) => message.mailbox === mailboxPath && isActiveDemoMessage(message)
  )
  if (!unreadOnly) {
    return new Set(mailboxMessages.map((message) => message.threadId!)).size
  }
  if (isAlwaysReadMailbox(mailboxPath)) return 0

  const byThread = new Map<string, typeof mailboxMessages>()
  for (const message of mailboxMessages) {
    const key = message.threadId!
    const bucket = byThread.get(key) ?? []
    bucket.push(message)
    byThread.set(key, bucket)
  }
  let unreadThreads = 0
  for (const messages of byThread.values()) {
    if (messages.some(isUnreadDemoMessage)) unreadThreads++
  }
  return unreadThreads
}

export function getDemoMessagesInThread(threadKey: string, mailboxPath: string) {
  const threadMessages = demoMessages.filter((message) => message.threadId === threadKey)
  return [...threadMessages]
    .sort((left, right) => {
      const leftTime = left.receivedAt!.getTime()
      const rightTime = right.receivedAt!.getTime()
      if (leftTime !== rightTime) return leftTime - rightTime
      if (left.mailbox === mailboxPath && right.mailbox !== mailboxPath) return -1
      if (right.mailbox === mailboxPath && left.mailbox !== mailboxPath) return 1
      return left.uid - right.uid
    })
    .map(normalizeDemoMailRowFlags)
}

export function splitDemoThreadFromMessage(
  threadKey: string,
  mailboxPath: string,
  mailboxEntryId: number
) {
  const current = getDemoMessagesInThread(threadKey, mailboxPath).filter(
    (message) => message.mailbox === mailboxPath
  )
  const splitIndex = current.findIndex((message) => message.id === mailboxEntryId)
  if (splitIndex <= 0) return null
  const splitMessages = current.slice(splitIndex)

  const newThreadKey = `${splitMessages[0].messageId}#split-${randomUUID()}`
  const splitIds = new Set(splitMessages.map((message) => message.messageId))
  demoMessages = demoMessages.map((message) =>
    splitIds.has(message.messageId) ? { ...message, threadId: newThreadKey } : message
  )

  return {
    threadKey: newThreadKey,
    splitCount: splitMessages.length,
    remainingCount: current.length - splitMessages.length
  }
}

export function searchDemoMessages(query: string, limit: number, offset: number) {
  const matcher = new RegExp(escapeRegExp(query.trim()), 'i')
  const results = sortedMessages(
    demoMessages.filter(
      (message) =>
        matcher.test(message.subject) ||
        matcher.test(message.from) ||
        matcher.test(message.to) ||
        matcher.test(message.textContent)
    )
  )

  const seen = new Set<string>()
  const deduped = results.filter((message) => {
    if (seen.has(message.messageId)) return false
    seen.add(message.messageId)
    return true
  })

  return deduped.slice(offset, offset + limit).map(normalizeDemoMailRowFlags)
}

export function searchDemoMessagesByRegex(pattern: string, limit: number) {
  const terms = pattern
    .split('|')
    .map((term) =>
      term
        .replace(/\\[mMyY]|[\\^$.*+?()[\]{}]/g, '')
        .trim()
        .toLowerCase()
    )
    .filter((term) => term.length >= 2)
  const results = sortedMessages(
    demoMessages.filter((message) => {
      const text = [message.subject, message.from, message.to, message.preview, message.textContent]
        .join('\n')
        .toLowerCase()
      return terms.some((term) => text.includes(term))
    })
  )

  const seen = new Set<string>()
  return results
    .filter((message) => {
      if (seen.has(message.messageId)) return false
      seen.add(message.messageId)
      return true
    })
    .slice(0, limit)
    .map(normalizeDemoMailRowFlags)
}

export function countDemoSearchMessages(query: string) {
  return searchDemoMessages(query, Number.MAX_SAFE_INTEGER, 0).length
}

export function getDemoStoredMessageById(id: string | number) {
  const numericId = typeof id === 'string' ? Number.parseInt(id, 10) : id
  const message = demoMessages.find((row) => row.id === numericId)
  return message ? normalizeDemoMailRowFlags(message) : null
}

export function markDemoMessageAsRead(message: Pick<DemoMailRow, 'id'>) {
  markDemoMessagesSeen([message.id], true)
}

export function markDemoMessageAsUnread(message: Pick<DemoMailRow, 'id'>) {
  markDemoMessagesSeen([message.id], false)
}

export function markDemoMessagesSeen(ids: number[], seen: boolean) {
  let count = 0
  const selectedIds = new Set(ids)
  const messageIds = new Set(
    demoMessages
      .filter((message) => selectedIds.has(message.id))
      .map((message) => message.messageId)
  )

  demoMessages = demoMessages.map((message) => {
    if (!messageIds.has(message.messageId) || (!seen && isAlwaysReadMailbox(message.mailbox))) {
      return message
    }

    const flags = JSON.parse(message.flags) as string[]
    const hasSeen = flags.includes('\\Seen')
    if (hasSeen === seen) return message

    count++
    return {
      ...message,
      flags: JSON.stringify(
        seen ? ensureSeenFlag(flags) : flags.filter((flag) => flag !== '\\Seen')
      )
    }
  })

  return count
}

export function markDemoMailboxMessagesSeen(paths: string[]) {
  const pathSet = new Set(paths)
  const ids = demoMessages
    .filter((m) => pathSet.has(m.mailbox) && !(JSON.parse(m.flags) as string[]).includes('\\Seen'))
    .map((m) => m.id)

  if (ids.length === 0) return 0
  return markDemoMessagesSeen(ids, true)
}

export function snoozeDemoMessages(ids: number[], snoozedUntil: Date | null) {
  let count = 0
  const selectedIds = new Set(ids)
  demoMessages = demoMessages.map((message) => {
    if (!selectedIds.has(message.id)) return message
    count++
    return { ...message, snoozedUntil }
  })
  return count
}

export function moveDemoMessage(
  message: Pick<DemoMailRow, 'id' | 'mailbox'>,
  action: 'archive' | 'trash' | 'spam' | 'inbox'
) {
  const targetMailbox =
    action === 'archive'
      ? 'Archive'
      : action === 'trash'
        ? 'Trash'
        : action === 'spam'
          ? 'Spam'
          : 'Inbox'
  if (targetMailbox === message.mailbox) return null
  demoMessages = demoMessages.map((row) =>
    row.id === message.id ? { ...row, mailbox: targetMailbox } : row
  )
  return targetMailbox
}

export function createDemoShareToken(mailboxEntryId: number) {
  const message = getDemoStoredMessageById(mailboxEntryId)
  if (!message) return null
  const existing = demoShares.findExistingToken(message.messageId)
  if (existing) return existing
  const token = randomUUID()
  demoShares.add(token, message.messageId)
  return token
}

export function createDemoThreadShareToken(messageIds: string[]) {
  if (!messageIds || messageIds.length === 0) return null
  const existing = demoShares.findExistingToken(messageIds[0], messageIds)
  if (existing) return existing
  const token = randomUUID()
  demoShares.add(token, messageIds[0], messageIds)
  return token
}

export function getDemoMessageByShareToken(token: string) {
  const messageId = demoShares.getMessageId(token)
  if (!messageId) return null
  return demoMessages.find((message) => message.messageId === messageId) ?? null
}

export function getDemoSharedMessagesByShareToken(token: string) {
  const ids = demoShares.getMessageIds(token)
  if (!ids || ids.length === 0) return []
  const set = new Set(ids)
  return demoMessages.filter((msg) => set.has(msg.messageId))
}

export function markDemoShareTokenAsRead(token: string) {
  demoShares.markRead(token)
}

export function countDemoSharedMessageReads(messageId: string) {
  return demoShares.count(messageId)
}

export function listDemoAttachmentsForMessage(messageId: string) {
  return demoAttachments
    .filter((attachment) => attachment.messageId === messageId)
    .map(({ id, filename, contentType, size }) => ({ id, filename, contentType, size }))
}

export function listDemoAttachmentsForMessages(messageIds: string[]) {
  const allowed = new Set(messageIds)
  return demoAttachments
    .filter((attachment) => allowed.has(attachment.messageId))
    .map(({ id, messageId, filename, contentType, size }) => ({
      id,
      messageId,
      filename,
      contentType,
      size
    }))
}

export function getDemoAttachment(id: number) {
  return demoAttachments.find((attachment) => attachment.id === id) ?? null
}

export function getDemoSharedAttachment(token: string, id: number) {
  const sharedMessages = getDemoSharedMessagesByShareToken(token)
  if (!sharedMessages || sharedMessages.length === 0) return null
  const allowed = new Set(sharedMessages.map((m) => m.messageId))
  const attachment = getDemoAttachment(id)
  if (!attachment || !allowed.has(attachment.messageId)) return null
  return attachment
}

export async function upsertDemoContacts(inputs: ContactInput[]) {
  for (const input of inputs) {
    const email = normalizeEmail(input.email)
    if (!email) continue
    const existing = demoContacts.find((contact) => contact.email === email)
    const useCount = Math.max(0, input.useCount ?? 1)
    const lastUsedAt = input.lastUsedAt ?? (useCount > 0 ? new Date() : null)
    if (existing) {
      existing.name = input.name.trim() || existing.name
      existing.source = existing.source === 'manual' ? 'manual' : (input.source ?? 'auto')
      existing.useCount += useCount
      existing.lastUsedAt =
        existing.lastUsedAt && lastUsedAt && existing.lastUsedAt > lastUsedAt
          ? existing.lastUsedAt
          : (lastUsedAt ?? existing.lastUsedAt)
      existing.updatedAt = new Date()
      continue
    }

    demoContacts.push({
      id: nextContactId++,
      name: input.name.trim(),
      email,
      source: input.source ?? 'auto',
      useCount,
      lastUsedAt,
      updatedAt: new Date()
    })
  }
}

export function listDemoContacts(query = '', limit = 50) {
  const q = query.trim().toLowerCase()
  return demoContacts
    .filter(
      (contact) =>
        !q || contact.email.toLowerCase().includes(q) || contact.name.toLowerCase().includes(q)
    )
    .sort((left, right) => {
      if (right.useCount !== left.useCount) return right.useCount - left.useCount
      const leftTime = left.lastUsedAt?.getTime() ?? 0
      const rightTime = right.lastUsedAt?.getTime() ?? 0
      if (rightTime !== leftTime) return rightTime - leftTime
      return left.email.localeCompare(right.email)
    })
    .slice(0, limit)
    .map(serializeContactRow)
}

export function findDemoContactByEmail(email: string) {
  const contact = demoContacts.find((row) => row.email === normalizeEmail(email))
  return contact ? serializeContactRow(contact) : null
}

export function getDemoContactById(id: number) {
  const contact = demoContacts.find((row) => row.id === id)
  return contact ? serializeContactRow(contact) : null
}

export function listDemoMessagesForContact(email: string, limit = 20) {
  const q = normalizeEmail(email)
  return sortedMessages(
    demoMessages.filter((message) =>
      [message.from, message.to, message.cc, message.replyTo ?? ''].some((field) =>
        field.toLowerCase().includes(q)
      )
    )
  )
    .slice(0, limit)
    .map((message) => ({
      id: message.id,
      messageId: message.messageId,
      mailbox: message.mailbox,
      uid: message.uid,
      flags: JSON.parse(normalizeDemoMailRowFlags(message).flags) as string[],
      subject: message.subject,
      from: message.from,
      to: message.to,
      cc: message.cc,
      preview: message.preview,
      receivedAt: message.receivedAt!.toISOString(),
      threadId: message.threadId
    }))
}

export function listDemoContactGroups(query = '', limit = 50) {
  const q = query.trim().toLowerCase()
  return demoContactGroups
    .filter(
      (group) =>
        !q || group.name.toLowerCase().includes(q) || group.description.toLowerCase().includes(q)
    )
    .sort((left, right) => left.name.localeCompare(right.name))
    .slice(0, limit)
    .map(serializeContactGroupRow)
}

export function saveDemoContactGroup(input: {
  id?: number | null
  name: string
  description?: string
  contactIds: number[]
}) {
  const contactIds = [...new Set(input.contactIds.filter((id) => Number.isFinite(id) && id > 0))]
  const existing = input.id ? demoContactGroups.find((group) => group.id === input.id) : null
  if (existing) {
    existing.name = input.name.trim()
    existing.description = input.description?.trim() ?? ''
    existing.contactIds = contactIds
    existing.updatedAt = new Date()
    return serializeContactGroupRow(existing)
  }

  const group: DemoContactGroup = {
    id: nextContactId++,
    name: input.name.trim(),
    description: input.description?.trim() ?? '',
    contactIds,
    updatedAt: new Date()
  }
  demoContactGroups.push(group)
  return serializeContactGroupRow(group)
}

export function deleteDemoContactGroup(id: number) {
  demoContactGroups = demoContactGroups.filter((group) => group.id !== id)
}

export async function importDemoContactsFromMessages() {
  const contacts = demoMessages.flatMap((message) =>
    parseAddressFields([message.from, message.to, message.cc, message.replyTo]).map((contact) => ({
      ...contact,
      source: 'auto' as const,
      useCount: 1,
      lastUsedAt: message.receivedAt
    }))
  )
  await upsertDemoContacts(contacts)
  return contacts.length
}

export function updateDemoContact(id: number, values: { name: string; email: string }) {
  const contact = demoContacts.find((row) => row.id === id)
  if (!contact) return null
  contact.name = values.name
  contact.email = normalizeEmail(values.email)
  contact.source = 'manual'
  contact.updatedAt = new Date()
  return serializeContactRow(contact)
}

export function deleteDemoContact(id: number) {
  demoContacts = demoContacts.filter((contact) => contact.id !== id)
}

export function listDemoDrafts() {
  return [...demoDrafts].sort((left, right) => right.updatedAt.getTime() - left.updatedAt.getTime())
}

export function getDemoDraft(id: number) {
  return demoDrafts.find((draft) => draft.id === id) ?? null
}

export function saveDemoDraft(body: Record<string, unknown>, serializedAttachments: string) {
  const now = new Date()
  const id = typeof body.id === 'number' ? body.id : null
  const values = {
    toAddr: typeof body.to === 'string' ? body.to : '',
    cc: typeof body.cc === 'string' ? body.cc : '',
    bcc: typeof body.bcc === 'string' ? body.bcc : '',
    subject: typeof body.subject === 'string' ? body.subject : '',
    html: typeof body.html === 'string' ? body.html : '',
    attachments: serializedAttachments,
    inReplyTo: typeof body.inReplyTo === 'string' ? body.inReplyTo : null
  }

  if (id !== null) {
    const existing = getDemoDraft(id)
    if (existing) {
      Object.assign(existing, values, { updatedAt: now })
      return { id, updatedAt: now.toISOString() }
    }
  }

  const draft = { id: nextDraftId++, createdAt: now, updatedAt: now, ...values }
  demoDrafts.unshift(draft)
  return { id: draft.id, updatedAt: now.toISOString() }
}

export function deleteDemoDraft(id: number) {
  demoDrafts = demoDrafts.filter((draft) => draft.id !== id)
}

export function listDemoFilters() {
  return [...demoFilters].sort((left, right) => left.sortOrder - right.sortOrder)
}

export function createDemoFilter(body: Record<string, unknown>) {
  const conditionSet = normalizeFilterConditions(body.conditions, {
    field: String(body.field ?? ''),
    operator: String(body.operator ?? ''),
    value: String(body.value ?? '')
  })
  const firstCondition = conditionSet.conditions[0] ?? { field: '', operator: '', value: '' }
  const filter: DemoFilter = {
    id: nextFilterId++,
    field: firstCondition.field,
    operator: firstCondition.operator,
    value: firstCondition.value,
    conditions: conditionSet,
    action: String(body.action ?? ''),
    target: typeof body.target === 'string' ? body.target : null,
    enabled: body.enabled !== false,
    sortOrder: typeof body.sort_order === 'number' ? body.sort_order : demoFilters.length
  }
  demoFilters.push(filter)
  return filter.id
}

export function createDemoFilters(
  rows: Array<{
    field: string
    operator: string
    value: string
    action: string
    target: string | null
    enabled: boolean
    sortOrder: number
  }>
) {
  for (const row of rows) {
    demoFilters.push({ id: nextFilterId++, conditions: null, ...row })
  }
}

export function updateDemoFilter(id: number, body: Record<string, unknown>) {
  const filter = demoFilters.find((row) => row.id === id)
  if (!filter) return
  if (body.conditions !== undefined) {
    const conditionSet = normalizeFilterConditions(body.conditions, {
      field: String(body.field ?? ''),
      operator: String(body.operator ?? ''),
      value: String(body.value ?? '')
    })
    const firstCondition = conditionSet.conditions[0]
    if (firstCondition) {
      filter.field = firstCondition.field
      filter.operator = firstCondition.operator
      filter.value = firstCondition.value
      filter.conditions = conditionSet
    }
  } else {
    if (typeof body.field === 'string') filter.field = body.field
    if (typeof body.operator === 'string') filter.operator = body.operator
    if (typeof body.value === 'string') filter.value = body.value
  }
  if (typeof body.action === 'string') filter.action = body.action
  if (body.target !== undefined)
    filter.target = typeof body.target === 'string' ? body.target : null
  if (typeof body.enabled === 'boolean') filter.enabled = body.enabled
  if (typeof body.sort_order === 'number') filter.sortOrder = body.sort_order
}

export function deleteDemoFilter(id: number) {
  demoFilters = demoFilters.filter((filter) => filter.id !== id)
}

export function reorderDemoFilters(ids: number[]) {
  for (let index = 0; index < ids.length; index++) {
    const filter = demoFilters.find((row) => row.id === ids[index])
    if (filter) filter.sortOrder = index
  }
}

export function listDemoMessageTemplates() {
  return [...demoMessageTemplates].sort((left, right) => left.name.localeCompare(right.name))
}

export function createDemoMessageTemplate(body: Record<string, unknown>) {
  const now = new Date()
  const template: DemoMessageTemplate = {
    id: nextMessageTemplateId++,
    name: String(body.name ?? ''),
    subject: String(body.subject ?? ''),
    html: String(body.html ?? ''),
    isSnippet: body.isSnippet === true,
    createdAt: now,
    updatedAt: now
  }
  demoMessageTemplates.push(template)
  return template.id
}

export function updateDemoMessageTemplate(id: number, body: Record<string, unknown>) {
  const template = demoMessageTemplates.find((row) => row.id === id)
  if (!template) return
  if (typeof body.name === 'string') template.name = body.name
  if (typeof body.subject === 'string') template.subject = body.subject
  if (typeof body.html === 'string') template.html = body.html
  if (typeof body.isSnippet === 'boolean') template.isSnippet = body.isSnippet
  template.updatedAt = new Date()
}

export function deleteDemoMessageTemplate(id: number) {
  demoMessageTemplates = demoMessageTemplates.filter((template) => template.id !== id)
}

function normalizeDemoSender(sender: string) {
  const trimmed = sender.trim().toLowerCase()
  const bracketMatch = trimmed.match(/<([^>]+)>/)
  const email =
    bracketMatch?.[1] ?? trimmed.match(/[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}/i)?.[0]
  return (email ?? trimmed).trim().toLowerCase()
}

export function listDemoSenderRules() {
  return [...demoSenderRules].sort(
    (left, right) => right.createdAt.getTime() - left.createdAt.getTime()
  )
}

export function createDemoSenderRule(body: Record<string, unknown>) {
  const type = body.type === 'allow' ? 'allow' : 'block'
  const sender = typeof body.sender === 'string' ? body.sender.trim() : ''
  const normalizedSender = normalizeDemoSender(sender)
  if (!normalizedSender) return null

  const existing = demoSenderRules.find(
    (rule) => rule.type === type && rule.normalizedSender === normalizedSender
  )
  if (existing) {
    existing.sender = sender
    existing.createdAt = new Date()
    return existing.id
  }

  const rule: DemoSenderRule = {
    id: nextSenderRuleId++,
    type,
    sender,
    normalizedSender,
    createdAt: new Date()
  }
  demoSenderRules.push(rule)
  return rule.id
}

export function deleteDemoSenderRule(id: number) {
  demoSenderRules = demoSenderRules.filter((rule) => rule.id !== id)
}

export async function sendDemoMessage(payload: {
  to: string
  cc?: string
  bcc?: string
  subject: string
  html?: string
  inReplyTo?: string
  fromName?: string | null
  attachments: Array<{ name: string; contentType: string; contentBase64: string; size: number }>
}) {
  const receivedAt = new Date()
  const html = payload.html ?? null
  const body = outgoingMessageBody(html)
  const textContent = body.text?.trim() ? body.text : payload.subject
  const messageId = `<demo-sent-${randomUUID()}@mail.local>`
  const threadId = payload.inReplyTo ?? messageId
  const message: DemoMailRow = {
    id: nextMessageId++,
    messageId,
    mailbox: 'Sent',
    uid: nextMessageId + 1000,
    flags: '["\\\\Seen"]',
    subject: payload.subject,
    from: payload.fromName ? `${payload.fromName} <${demoConfig.smtp.from}>` : demoConfig.smtp.from,
    to: payload.to,
    cc: payload.cc ?? '',
    preview: textContent.slice(0, 240),
    receivedAt,
    threadId,
    textContent,
    htmlContent: body.text !== undefined && !body.html ? null : html,
    replyTo: 'demo@example.com',
    inReplyTo: payload.inReplyTo ?? null,
    references: payload.inReplyTo ?? null,
    sendStatus: 'sent',
    smtpJobId: null
  }

  demoMessages.unshift(message)

  for (const attachment of payload.attachments) {
    demoAttachments.push({
      id: nextAttachmentId++,
      messageId,
      filename: attachment.name,
      contentType: attachment.contentType,
      content: Buffer.from(attachment.contentBase64, 'base64'),
      size: attachment.size
    })
  }

  await upsertDemoContacts(
    parseAddressFields([payload.to, payload.cc, payload.bcc]).map((contact) => ({
      ...contact,
      source: 'auto' as const,
      useCount: 1,
      lastUsedAt: receivedAt
    }))
  )

  return message
}

const demoPublicAttachments = new Map<
  string,
  {
    filename: string
    contentType: string
    size: number
    content: Buffer | null
    committedAt: Date | null
  }
>()

export function storeDemoPublicAttachments(
  attachments: Array<{ name: string; contentType: string; contentBase64: string; size: number }>,
  links: Array<{ token: string }>
) {
  for (const [index, attachment] of attachments.entries()) {
    demoPublicAttachments.set(links[index].token, {
      filename: attachment.name,
      contentType: attachment.contentType,
      size: attachment.size,
      content: Buffer.from(attachment.contentBase64, 'base64'),
      committedAt: null
    })
  }
}

export function getDemoPublicAttachment(token: string) {
  return demoPublicAttachments.get(token) ?? null
}

export function registerDemoPublicAttachment(
  token: string,
  attachment: { filename: string; contentType: string; size: number }
) {
  demoPublicAttachments.set(token, { ...attachment, content: null, committedAt: null })
}

export function commitDemoPublicAttachments(tokens: string[]) {
  const committedAt = new Date()
  const committed: string[] = []
  for (const token of tokens) {
    const attachment = demoPublicAttachments.get(token)
    if (attachment && !attachment.committedAt) {
      attachment.committedAt = committedAt
      committed.push(token)
    }
  }
  return committed
}

export function uncommitDemoPublicAttachments(tokens: string[]) {
  for (const token of tokens) {
    const attachment = demoPublicAttachments.get(token)
    if (attachment) attachment.committedAt = null
  }
}

export function deleteDemoPublicAttachments(tokens: string[]) {
  const deleted: string[] = []
  for (const token of tokens) {
    if (demoPublicAttachments.get(token)?.committedAt) continue
    if (demoPublicAttachments.delete(token)) deleted.push(token)
  }
  return deleted
}

export function getDemoVapidPublicKey() {
  return null
}

export function generateDemoVapidKeys() {
  return { publicKey: 'demo-mode-disabled', subject: 'Demo mode disables live push delivery.' }
}

export function generateDemoAiCompose(input: {
  mode: string
  subject: string
  html: string
  to: string
  rewriteMode?: string
}) {
  const subject = input.subject || 'Follow-up'
  const body = textPreview(
    input.html,
    'Thanks for the update. Here is a polished version for the demo.'
  )
  const toneLead =
    input.rewriteMode === 'concise'
      ? 'Here is a shorter version:'
      : input.rewriteMode === 'formal'
        ? 'Here is a more formal version:'
        : input.rewriteMode === 'friendly'
          ? 'Here is a friendlier version:'
          : ''
  const opener = /reply/i.test(input.mode)
    ? 'Thanks for the note.'
    : input.to
      ? `Hello ${input.to.split(',')[0]?.split('<')[0]?.trim() || 'there'},`
      : 'Hello,'

  return [
    `<p>${opener}</p>`,
    toneLead ? `<p>${toneLead}</p>` : '',
    `<p>${body}</p>`,
    `<p>To keep demo mode realistic, this draft is pre-generated and does not call a live AI service.</p>`,
    `<p>Please let me know if you would like any changes to <strong>${subject}</strong>.</p>`
  ].join('')
}

export function generateDemoAiReplyDraft(
  messages: { from: string | null; preview: string | null; subject: string | null }[],
  targetMessage: { from: string | null; preview: string | null; subject: string | null },
  replyAll: boolean
) {
  const sender = targetMessage.from?.split('<')[0]?.trim() || 'there'
  const latestContext = textPreview(
    targetMessage.preview || messages[messages.length - 1]?.preview || '',
    'Thanks for the context.'
  )

  return [
    `<p>Hi ${sender},</p>`,
    `<p>Thanks for the update. I reviewed the thread and the latest note about ${latestContext.toLowerCase()}</p>`,
    '<p>This direction works for me. I will follow up with any specific questions after checking the remaining details.</p>',
    `<p>${replyAll ? 'Looping everyone in for visibility.' : 'Please let me know if there is anything else you want me to cover.'}</p>`,
    '<p><em>Demo mode generated this reply without calling a live AI service.</em></p>'
  ].join('')
}

export function generateDemoRecentSummary(
  mailboxPath: string,
  targetLanguage: string,
  limit: number
) {
  const messages = listDemoStoredMessages(mailboxPath, limit, 0)
  if (messages.length === 0) return 'No recent mail to summarize.'

  if (looksKorean(targetLanguage)) {
    return [
      `데모 요약: 최근 ${messages.length}개의 메일을 기반으로 생성된 미리 준비된 결과입니다.`,
      `- 우선순위 높음: ${messages[0].subject} 확인 필요`,
      `- 진행 중인 대화: ${messages
        .slice(0, 3)
        .map((message) => message.subject)
        .join(', ')}`,
      '- 참고: 데모 모드에서는 OpenAI를 호출하지 않고 고정된 요약을 보여줍니다.'
    ].join('\n')
  }

  return [
    `Demo summary: pre-generated from the latest ${messages.length} messages.`,
    `- Highest priority: review "${messages[0].subject}"`,
    `- Active conversations: ${messages
      .slice(0, 3)
      .map((message) => message.subject)
      .join(', ')}`,
    '- Note: demo mode does not call a live AI service.'
  ].join('\n')
}

export function generateDemoThreadSummary(
  mailboxPath: string,
  threadId: string,
  targetLanguage: string
) {
  const messages = getDemoMessagesInThread(threadId, mailboxPath)
  if (messages.length === 0) return null

  const participants = Array.from(new Set(messages.map((message) => message.from))).join(', ')
  const latest = messages[messages.length - 1]

  if (looksKorean(targetLanguage)) {
    return [
      `요약: "${latest.subject}" 스레드는 ${messages.length}개의 메시지로 구성됩니다.`,
      `- 참여자: ${participants}`,
      `- 현재 상태: 최신 메시지는 "${latest.preview}" 입니다.`,
      '- 후속 조치: 데모 화면에서 답장, 전달, 스레드 분리 기능을 계속 시험할 수 있습니다.',
      '- 참고: 이 요약은 데모용으로 미리 생성되었습니다.'
    ].join('\n')
  }

  return [
    `Summary: "${latest.subject}" contains ${messages.length} messages.`,
    `- Participants: ${participants}`,
    `- Current status: the latest update says "${latest.preview}"`,
    '- Follow-up: you can continue testing reply, forward, and split-thread actions in demo mode.',
    '- Note: this summary is pre-generated for the demo.'
  ].join('\n')
}

export function generateDemoThreadActions(mailboxPath: string, threadId: string) {
  const messages = getDemoMessagesInThread(threadId, mailboxPath)
  if (messages.length === 0) return null

  const latest = messages[messages.length - 1]
  return [
    {
      title: `Follow up on ${latest.subject}`,
      description: latest.preview,
      owner: 'You',
      dueDate: null,
      priority: 'medium' as const,
      sourceMessageId: latest.messageId
    }
  ]
}

export function generateDemoTranslations(segments: string[], targetLanguage: string) {
  const korean = looksKorean(targetLanguage)
  return segments.map((segment) => {
    const text = segment.trim()
    if (!text) return segment
    if (korean) return `[데모 번역] ${text}`
    return `[Demo ${targetLanguage}] ${text}`
  })
}
