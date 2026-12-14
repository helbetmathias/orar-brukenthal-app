# Contributing to Brukenthal Schedule

Check the [feed format](https://github.com/helbetmathias/brukenthal-schedule/blob/main/docs/feed.md) first. If the underlying lesson is wrong, [report an extraction issue](https://github.com/helbetmathias/brukenthal-schedule/issues/new/choose). For a display problem, include a synthetic lesson array and the browser, viewport width and connection state.

Use invented examples. Keep student and teacher details, screenshots of real schedules, school PDFs, analytics exports and credentials out of issues and patches. [Report sensitive concerns privately](SECURITY.md).

## Make a change

1. Clone the repository with your GitHub account and create a local branch. Follow the [setup instructions](README.md).
2. Work on a focused branch. A good first change is a regression test for a lesson boundary in [calendar.test.js](test/calendar.test.js).
3. Reproduce the problem before changing the implementation. Keep the smallest example that catches it.
4. Run `npm test`, `npm run lint` and `npm run build`. For interface changes check both school levels, phone width, long labels, weekday changes, source links and offline reload.
5. Open a pull request against `main`. Describe the effect on users, the checks you ran and any remaining uncertainty.

## Check a date change

Use the synthetic dates in the calendar tests. Check a Friday before and after the relevant cutoff, then the following weekend. Confirm that a missing date shows **Orar indisponibil** and an explicitly empty date shows **Zi liberă**. Keep the original day tabs and avoid introducing a second source of schedule data.

## Reuse

Contribute only code you can share under the [MIT License](LICENSE). Keep third-party notices with their materials.
