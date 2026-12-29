# One quest, one owner, one pull request

1. Find an issue a maintainer has opened for contribution. Comment with your proposed approach, estimate and any ambiguity. Wait for assignment before coding. Ask the maintainer for the applicable contribution terms if they are absent.
2. Read the pinned brief and acceptance cases. Record the base commit. Use a fork of the designated repository. Never fork the private application. Conflicts in the brief go back to the maintainer before coding.
3. Build only the named module. Optional extra tests go in `tests/<module>.test.mjs`. Add no packages. Leave fixtures, acceptance tests, workflows, owners and other modules alone. If a contract is wrong, propose a separate correction.
4. Use strict TypeScript, validate what you read, preserve the input and handle missing data explicitly. Keep imports local. No network, secrets, storage, analytics, executable hooks or shared state. Never act on a customer record. Keep sensitive data out of prompts, issues and PRs.
5. Run the command in the quest, then `npm run check`. Provide the exact output, a negative case, limitations and reversal plan. AI assistance is fine. You must understand and be able to explain the code you submit.
6. Open a PR from your fork. Link the assigned issue using “Refs #…”. Address feedback in that PR. The reviewer can accept, request changes or decline. A merge here does not enable the module in PSST. The maintainer closes the issue after independently verifying the accepted commit.

Report security concerns privately to the maintainer. Do not post credentials or customer data.
