# PSST Builders

[Explore the quest board](https://josslignio.github.io/psst-builders/) · [Developer issues](https://github.com/josslignio/psst-builders/issues)

## Community track

Writers, researchers, local contributors and reviewers can choose from 21 practical missions. Filter by role or channel. Link a public profile, cite a public source, write your own draft and disclose your relationship. Use fictional examples for this pilot. Local role switching demonstrates how to request changes, revise and accept a draft. Export a private evidence file to retain the work. Do not put private drafts or account details in an issue.

Profiles are self-declared links. The board does not authenticate those accounts, transmit drafts or publish posts. Anyone sharing this browser profile could see saved work. Use Clear data after a shared demo. Acceptance in this workshop is local and does not establish a publication or permission to publish.

## Developer track

Build a small, independent tool around a documented PSST output. Each quest ships with a synthetic example, an implementation boundary and a test suite. No PSST credentials, private repository or customer account are needed.

## Explore the board

Use Node 24. Run `npm ci --ignore-scripts`, then `npm run check`. Open `dist/index.html` directly. This file includes the interface, example, quest briefs, data and contributor guide. No server is required. The HTML does not run submitted code.

- **Propose a quest** turns a product priority into an issue draft with a positive case, rejection case and exclusions. Download or copy the draft before closing the panel.
- **Quest board** shows the first sprint. Open a card for the allowed file, synthetic input, acceptance command and PR template.
- **My work** tracks your assignment. **Reviews** lists decisions and exceptions. **Activity** records the rehearsal locally. Use **Switch role** to rehearse the other side. Reset clears this browser's rehearsal.
- In a GitHub export the developer track is read-only. **My work** filters by username. Open the linked issue or pull request for its live history and decisions. Developer role switching and mock progress are disabled.

A rehearsal does not create accounts, run CI, merge code, publish content or trigger payments. A verified extension still requires a separate product decision before adoption by PSST.

## First sprint

| Quest | User outcome | Read-only input | Only module to add |
| --- | --- | --- | --- |
| [01 · Manifest changes](quests/status.md) | Identify changed paths | Two CLI status exports | `modules/status.mts` |
| [02 · Visibility](quests/visibility.md) | Explain the percentage and sample | Visibility field of a brands report | `modules/visibility.mts` |
| [03 · Action preview](quests/actions.md) | Preview a page of assigned work | Actions list | `modules/actions.mts` |

[Reference module](modules/doctor.mts) · [Reference tests](acceptance/doctor.mjs) · [Contribution rules](CONTRIBUTING.md)

Read the brief before coding. A dedicated suite is expected to fail for a missing module. The default suite covers installed modules and the board logic. All identifiers and examples are synthetic. Timings are planning estimates.

## Operating a dedicated GitHub repository

1. A maintainer sets the roadmap and selects useful requests. Check whether a native PSST tool already handles the case. This is a public evaluation kit. No open-source license is granted. Agree contribution and reuse terms before accepting outside work. This distribution grants no license to the PSST core.
2. Use a separate non-fork repository named `psst-builders` with the same owner as the single user in [CODEOWNERS](.github/CODEOWNERS). Use `main`. Restrict pushes and bypass, protect workflows, require the acceptance job, CODEOWNER approval, dismissal of stale approvals and conversation resolution. Require approval before running external workflows, use hosted disposable runners, keep secrets and production access out. Inspect the proposed workflow diff before every run. A pull request can modify its own workflow. Review is mandatory.
3. Run `npm run board:github -- OWNER/psst-builders` with the GitHub CLI authenticated for read access from a trusted maintainer checkout. The command refuses private repositories, forks, archived repositories and other names. Open `dist/github.html`. The optional [snapshot workflow](.github/workflows/board.yml) creates a dated Actions artifact after issue changes and completed extension checks. Refresh manually after a review. In the designated pilot, a separate Pages job serves the static export. Repository settings, Actions permissions and actual runs must be verified on GitHub.
4. Open a draft card, expand **Maintainer · Prepare GitHub issue**, record the priority and open its prefilled issue. The owner must submit it. Keep the contract marker intact. Assign one developer per issue. Revise the existing issue when the brief changes and request fresh checks. Competing issues for one module require manual reconciliation.
5. Builders work on forks. Use one separate line `Refs #123` in the PR body. Avoid auto-close keywords. The fork job checks the changed paths, open issue, author and fingerprint before testing. The issue number links the code to the approved brief. Re-run checks if the assignment changed. Check the evidence independently. Request changes on the same PR, decline with a reason, or approve its current revision.
6. After merging, verify the main build at that merge SHA, test the user outcome and record the expected and actual output in the issue. Write three lines in one GitHub issue comment after the checks pass. Use `Verified <full merge SHA>`, `Expected: <expected outcome>` and `Observed: <observed outcome>`. Only then should the owner close the issue as completed. The board can check chronology and identity. The maintainer owns the actual acceptance decision. Reopen the issue if verification fails. Revert the specific merge in a new reviewed PR.

### Adding another developer quest

Use one lowercase slug. Add `quests/<slug>.md` following the Q01 heading, summary and bullets, `fixtures/<slug>.json` and `acceptance/<slug>.mjs`. Register the metadata in `board/domain.mts` and a category icon in `board/main.tsx`. Review a good and a deliberately broken solution in an isolated checkout. Keep both out of the starter. Verify that the full suite runs after adding the module. Open an issue only when the contract is stable.

### Trust and data flow

The repository stores the specification. GitHub owns assignment, submission, review and closure. The board only derives status from public repository facts at export time. No keys go into the HTML. The offline rehearsal is a separate mode with a local event history. Neither mode reads PSST internals or triggers a client action. A missing proof can hold a row for review. An API or schema failure aborts generation. Check the capture time on previous exports.
