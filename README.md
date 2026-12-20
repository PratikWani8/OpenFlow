# OpenFlow

[![Checks](https://github.com/ali0786mehdi/OpenFlow/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/ali0786mehdi/OpenFlow/actions/workflows/checks.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-86efac)](LICENSE)

**Learn by track. Practise by topic. Contribute to open source.**

OpenFlow is a free, open-source practice platform for campus placements and technical interviews. Solve a coding problem in your own editor, review a worked answer or take an eight-minute mock. You can start without an account or API key.

[**Start practising**](https://open-flow-sable.vercel.app/dashboard) · [Take a mock](https://open-flow-sable.vercel.app/mock) · [Study tools](https://open-flow-sable.vercel.app/study) · [Run locally](#run-locally) · [Contribute](#contribute)

## Choose a learning track

The [learning hub](https://open-flow-sable.vercel.app/tracks) shows live exercise counts for each track and groups questions by topic. Open [DSA](https://open-flow-sable.vercel.app/tracks/dsa), [Aptitude](https://open-flow-sable.vercel.app/tracks/aptitude) or [CS fundamentals](https://open-flow-sable.vercel.app/tracks/cs-fundamentals) to browse the exercises.

| Question bank | How to practise | Try one |
| --- | --- | --- |
| [DSA](content/dsa/) | Test your approach against examples, then compare it with the Python solution and complexity analysis. | [Schedule interviews in one room](https://open-flow-sable.vercel.app/practice/interview-room-bookings) |
| [Aptitude](content/aptitude/) | Work through quantitative, logical and verbal reasoning questions with step-by-step explanations. | [Calculate the overall offer rate](https://open-flow-sable.vercel.app/practice/funnel-pooled-rate) |
| [CS fundamentals](content/cs-fundamentals/) | Check your understanding of databases, operating systems, networking, OOP and Git. | [Keep unmatched applicants in a SQL join](https://open-flow-sable.vercel.app/practice/sql-join) |

## Plan a practice session

- **Have eight minutes?** [Start a mock](https://open-flow-sable.vercel.app/mock) with three aptitude and three CS questions. Review your score and each explanation when you finish or time runs out.
- **Working on one topic?** Search the [practice library](https://open-flow-sable.vercel.app/dashboard) for `medium greedy`. Try [room scheduling](https://open-flow-sable.vercel.app/practice/interview-room-bookings) followed by [minimum-cost batch merging](https://open-flow-sable.vercel.app/practice/minimum-batch-merge-cost).
- **Returning after a break?** Open [Study tools](https://open-flow-sable.vercel.app/study) and choose a daily mission of 3, 5 or 10 exercises. Missed quizzes come first, followed by new exercises across tracks. You can also bookmark exercises, try the daily challenge or export progress as JSON.

**Skill DNA** shows topic coverage and accuracy based on your latest saved quiz answers. You mark coding exercises as solved yourself. OpenFlow does not execute or grade your code.

<details>
<summary>Where is my progress saved?</summary>

| Activity | Storage |
| --- | --- |
| Guest practice | Tabs on the same site and browser profile share answers. Clearing site data removes them. |
| Signed-in practice | When accounts are enabled, answers sync across devices. Guest answers stay separate. |
| Mock assessment | Refreshing the same tab preserves the answers and original deadline for that learner. |
| Achievements | Guests keep browser-local badge history. Signed-in quiz achievements use private account records across devices, with UTC days. Old browser history is never uploaded. |
| Mistake notes and roadmap | Signed-in saves sync privately. Reopen the page on a second device to refresh. Guest data remains local. Earlier account-only browser notes and plans move only on explicit save. |
| Bookmarks | Saved in the browser profile, including when signed in. |

Guest answers are saved per exercise. If two tabs edit the same exercise, the last save wins. Older progress is read as a fallback until you update or clear that exercise.

</details>

## Run locally

Use **Node.js 22** and npm. Guest mode works without Supabase.

```sh
git clone https://github.com/ali0786mehdi/OpenFlow.git
cd OpenFlow
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) and try [Find a pair within the exact budget](http://localhost:3000/practice/pair-budget).

<details>
<summary>Optional setup for email sign-in, Google and GitHub OAuth and synced progress</summary>

1. Create or select a Supabase project for OpenFlow. Apply [the practice answers migration](supabase/migrations/202612090001_practice_answers.sql) with the SQL editor or the Supabase CLI. It enables row-level security and restricts each learner to their own rows. Then apply the [achievement migration](supabase/migrations/202612180001_achievement_evidence.sql) before deploying the account badge UI. [Storage design, checks and rollback](docs/account-achievements.md).
   Apply the [private study items migration](supabase/migrations/202612180002_study_items.sql) after the achievement migration. The owner policy and revision trigger protect individual edits. Test against a disposable database with [the study checks](supabase/tests/study_items.sql). Roll back the web app first if needed and preserve the table to avoid losing saved notes.

2. Enable the Email provider and configure an email sender for public sign-ups. Set the Auth Site URL to your OpenFlow origin. Allow the exact callback URL `https://YOUR-OPENFLOW-DOMAIN/account`. For local development, also allow `http://localhost:3000/account`. Email sign-in links must be opened in the browser that requested them.
3. Copy [.env.example](.env.example) to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Add the same values to the OpenFlow Vercel project and rebuild. Keep secret and service-role keys out of frontend settings.
4. Configure [Google](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) and [GitHub](https://supabase.com/docs/guides/auth/social-sign-in/auth-github) independently under Supabase Authentication → Providers.
   - Create a Google web client with your OpenFlow origin as the authorized JavaScript origin. Create a GitHub OAuth App with the same homepage.
   - For both providers use the callback URL displayed by Supabase (`https://<project-ref>.supabase.co/auth/v1/callback`). Enter each client ID and secret only in its Supabase provider settings and enable it.
   - The signed-out account page reads public Supabase Auth settings to show enabled providers. No extra deployment flags are required. To hide a provider explicitly, set `NEXT_PUBLIC_GOOGLE_SIGN_IN=false` or `NEXT_PUBLIC_GITHUB_SIGN_IN=false` and rebuild. Remove any old false flags before enabling sign-in.
5. Visit `/account`, sign in, answer an exercise, and check the dashboard from a second device using the same account. On a test database run [the ownership checks](supabase/tests/owner_access.sql) to exercise guest and two-user permissions.

</details>

## Contribute

[Good first issues](https://github.com/ali0786mehdi/OpenFlow/issues?q=is%3Aissue+is%3Aopen+no%3Aassignee+label%3A%22good+first+issue%22) · [All open issues](https://github.com/ali0786mehdi/OpenFlow/issues) · [Contribution guide](CONTRIBUTING.md)

1. **Request an issue.** Check the assignee and recent comments. Describe your approach and wait for assignment before starting.
2. **Make a focused change.** Fork the repository and branch from the latest `main`. For a new exercise, add one JSON file under its track and topic. The learning hub calculates counts automatically.
3. **Verify and submit.** Link your issue in the PR, list the checks you ran and explain any AI assistance. For UI changes, check keyboard navigation and a narrow screen.

### Where to work

OpenFlow uses Next.js 16, React 19 and TypeScript. Supabase provides optional authentication and PostgreSQL storage.

| Task | Start here |
| --- | --- |
| Write an exercise | [Question banks](content/) and [catalog](lib/catalog.ts) |
| Improve the learning experience | [Track components](components/tracks/), [practice library](app/dashboard/library.tsx) and [timed mock](app/mock/page.tsx) |
| Work on study tools | [Study page](app/study/study-tools.tsx) and [recommendation logic](lib/learning-insights.ts) |
| Understand the codebase | [Architecture](docs/ARCHITECTURE.md), [migration plan](docs/MIGRATION.md) and [performance notes](docs/PERFORMANCE.md) |

### Check a contribution

After `npm ci`, run these commands from the repository root with Python 3 and Node.js 22. The Playwright suite starts its own server in guest mode.

```sh
python -m unittest discover -s tests
node --test tests/guest-progress.test.mjs
npm run typecheck
npm run build
npx playwright install chromium
npm run test:filters
```

The [catalog tests](tests/test_content.py) check exercise IDs, reference examples, source parity and deterministic catalog order. If another content PR merges first, sync with `main` and run the checks again.

### Winter of Code Social 2026

[Register for WOCS](https://woc.codesocial.tech) to qualify for points. Browse [WOCS issues](https://github.com/ali0786mehdi/OpenFlow/issues?q=is%3Aopen+is%3Aissue+label%3Awocs) and follow the same assignment process. For questions, join the [Code Social Discord](https://discord.gg/MSTNyRSPYW) and open the [OpenFlow discussion](https://discord.com/channels/1049667734025289729/1581745472291217529) under `#find-a-project`.

## The people behind OpenFlow

Thanks to everyone who writes exercises, tests solutions, improves accessibility and reviews contributions.

<p align="center">
  <a href="https://github.com/ali0786mehdi/OpenFlow/graphs/contributors">
    <img src="https://contrib.rocks/image?repo=ali0786mehdi/OpenFlow" alt="OpenFlow Contributors" />
  </a>
</p>

<!-- contributors:start -->
<p align="center">
  <a href="https://github.com/AdityaxDeore">@AdityaxDeore</a> ·
  <a href="https://github.com/Adonaaai">@Adonaaai</a> ·
  <a href="https://github.com/akshj17">@akshj17</a> ·
  <a href="https://github.com/Babin123456">@Babin123456</a> ·
  <a href="https://github.com/Deepanshi-0103">@Deepanshi-0103</a> ·
  <a href="https://github.com/flaviomartil">@flaviomartil</a> ·
  <a href="https://github.com/gourav-shaw">@gourav-shaw</a> ·
  <a href="https://github.com/KLATBOSS">@KLATBOSS</a> ·
  <a href="https://github.com/likhitha827">@likhitha827</a> ·
  <a href="https://github.com/MantashaTaibani">@MantashaTaibani</a> ·
  <a href="https://github.com/MugdhoAI">@MugdhoAI</a> ·
  <a href="https://github.com/Nandaninaulaa">@Nandaninaulaa</a> ·
  <a href="https://github.com/Rashtra03">@Rashtra03</a> ·
  <a href="https://github.com/RaunakTiwari798">@RaunakTiwari798</a> ·
  <a href="https://github.com/SarthakB-06">@SarthakB-06</a> ·
  <a href="https://github.com/ShubhiySharma">@ShubhiySharma</a> ·
  <a href="https://github.com/Siddharth-AI">@Siddharth-AI</a> ·
  <a href="https://github.com/Subhadip-Paul2006">@Subhadip-Paul2006</a> ·
  <a href="https://github.com/suirindo">@suirindo</a> ·
  <a href="https://github.com/tushar-313">@tushar-313</a> ·
  <a href="https://github.com/YUCAVALCANTE">@YUCAVALCANTE</a>
</p>
<!-- contributors:end -->

[Meet all contributors](https://github.com/ali0786mehdi/OpenFlow/graphs/contributors) · [Report a problem](https://github.com/ali0786mehdi/OpenFlow/issues/new)

If OpenFlow helped you prepare, share it with a classmate or star the repository. Stars are optional and never affect assignment or review.

[MIT license](LICENSE) · [Code of conduct](CODE_OF_CONDUCT.md) · [Security policy](SECURITY.md)
