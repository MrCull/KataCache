/**
 * The About page's words, shared by the app (views/AboutView.vue) and the
 * static page crawlers read (scripts/seo-pages.ts), so both say the same thing.
 * Plain text only: both sides escape it.
 */
import { siteName } from './site.ts'

export const ABOUT_DESCRIPTION =
  `Why ${siteName} exists: free, open-source coding practice in the browser, with no paywall and the languages people actually use at work.`

export const ABOUT_WHY = [
  'I like practising with coding katas, but I kept hitting the same two walls: a paywall in front of the good bits, '
    + "or the language I wanted to practise in wasn't supported.",
  `So I made ${siteName}: a completely free and open-source place to practise, in the languages people actually use at work.`,
]

export const ABOUT_POINTS: readonly { title: string; text: string }[] = [
  { title: 'Free, all of it', text: 'No account, no premium tier, no locked challenges. Every challenge, hint and worked solution is open to everyone.' },
  { title: 'Your languages', text: 'JavaScript, TypeScript, Python, SQL, C# and Java, plus EF Core query labs for .NET developers.' },
  { title: 'Runs on your device', text: 'Your code compiles and runs in your own browser, and your drafts and progress are saved there too. Nothing to install.' },
  { title: 'Open source', text: 'The site, the code runners and every challenge are MIT-licensed on GitHub. Spot a problem or fancy adding a challenge? Pull requests welcome.' },
]
