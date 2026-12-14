# Brukenthal Schedule · Web app

[![Checks](https://github.com/helbetmathias/orar-brukenthal-app/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/helbetmathias/orar-brukenthal-app/actions/workflows/ci.yml) [![MIT license](https://img.shields.io/badge/code-MIT-18745e)](LICENSE)

A mobile timetable for students at Colegiul Național „Samuel von Brukenthal” in Sibiu. Choose a class once, then open the app to see today’s lessons, the next class and gaps in the day.

**[Open Orar Brukenthal](https://orar.mathy.li/)** · [School timetable page](https://brukenthal.ro/orar-elevi/) · [PDF scraper](https://github.com/helbetmathias/brukenthal-schedule) · [Contribute](CONTRIBUTING.md)

<p align="center">
  <img src="docs/lessons.png" width="42%" alt="Monday example with the current German lesson highlighted and a free period at 11:00">
  &nbsp;
  <img src="docs/activities.png" width="42%" alt="Tuesday example with a robotics workshop, museum visit and reading club">
</p>

<p align="center"><em>Mobile views with sample lessons and invented teacher codes.</em></p>

## Using the timetable

- Choose **Gimnaziu** or **Liceu**, then your class. Tap a subject icon to toggle colors.
- The five weekday tabs follow Bucharest time. On Fridays the view advances to next week at 16:00 for liceu and 20:00 for gimnaziu.
- Workshops and other shared activities use ordinary lesson cards with their published times.
- **Zi liberă** means a dated class entry has no lessons. **Orar indisponibil** means the date is missing. Check the original PDF when in doubt.
- After an online visit, the app can show a saved timetable offline. The header shows the last feed update. Cached data may be out of date.

## Community impact

The [school’s timetable page](https://brukenthal.ro/orar-elevi/) credits Helbet Christoph Mathias for building the class view, links directly to the app and offers a feedback form.

In the 30 days ending December 14, 2026, the app recorded **517 visitors and 775 page views**, including 45 referrals from the school website. Mobile devices accounted for 96% of traffic and Romania for 97%. The final seven days saw 144 visitors.

_Source: the maintainer’s Vercel Analytics snapshot for orar.mathy.li. Visitor counts measure web traffic and don’t identify individual students._

## Local development

Use Node.js 22.12 or newer within the 22.x series. From the repository root, run the following commands. No API key or school account is required.

```sh
npm ci
npm test
npm run lint
npm run dev
```

Open the URL Vite prints. The development app reads the public feed. Tests use synthetic lessons. For a production build and service worker checks, run `npm run build` followed by `npm run preview` in a fresh browser profile.

## How it works

```mermaid
flowchart LR
    A["School PDFs"] --> B["Python scraper"]
    B --> C["timetable.json"]
    C --> D["React web app"]
    D --> E["Offline cache"]
```

The [Python scraper](https://github.com/helbetmathias/brukenthal-schedule) owns PDF selection and extraction. See its [feed reference](https://github.com/helbetmathias/brukenthal-schedule/blob/main/docs/feed.md) for a worked example.

| File | Responsibility |
| --- | --- |
| [App.jsx](src/App.jsx) | Class picker, lesson cards, PDF links and refreshes when visible or every two minutes while open |
| [schedule.js](src/schedule.js) | Date selection, subject labels, free periods and current lesson |
| [vite.config.js](vite.config.js) | PWA installation and network-first timetable caching |

The browser saves the last feed, class and display preferences locally. The app uses Vercel Analytics. Keep class selections and individual lessons out of analytics events.

## Contributing

Start with the [contributor guide](CONTRIBUTING.md). Use invented examples in bug reports. For sensitive issues, follow the [private reporting instructions](SECURITY.md).

## License

The [MIT License](LICENSE) covers original source code in this repository. School documents, timetable content, names, branding and third-party assets are excluded. Dependencies and third-party materials retain their own licenses.

The current app icon is [an original SVG](docs/app-icon.svg) released under the same MIT license. The home screen, maskable and browser icons are rendered from this source. Older artwork in the Git history is excluded from this grant.
