# Contributing

Start with the [local setup](README.md). Work on a branch and keep each change focused. Use invented class and lesson examples. Keep real PDFs, names, screenshots of schedules, credentials and analytics exports out of issues and patches.

For display problems, include the viewport, browser, online state and a synthetic lesson array. If the underlying feed is wrong, report the parsing problem in the scraper repository. A useful first contribution is a test for a lesson boundary in test/schedule.test.js.

Run `npm test`, `npm run lint` and `npm run build`. For UI changes test both levels at phone width, change day, reload, then test offline after a successful online visit. Check that the warning and PDF links still work.

In the pull request describe the user-visible effect, test results and any remaining uncertainty. Review [security reporting](SECURITY.md) before sharing logs.
