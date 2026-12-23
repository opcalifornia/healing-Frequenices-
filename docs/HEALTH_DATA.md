# Health data in Rooted

How sleep, steps and heart data get into the app, what is kept, and the rules that shape what we can do with it.

## What exists today

| Piece | Where | Status |
|---|---|---|
| Daily check-in (mood, energy, how sleep felt) | Home, `/quick` | Live on the web |
| Quick log (water, "today I…", hours slept, steps) | `/quick` | Live on the web |
| Your patterns (week averages, 14 days, habit patterns) | `/insights` | Live on the web |
| Import from the Health app's export file | `/health` | Live on the web. Tested with a generated export, not yet with a real person's file |
| Direct Apple Health connection | `/health` in the iPhone app | Written, **not yet compiled**. Needs a Mac with Xcode |
| Home Screen widget | `frontend/ios/Widgets/` | Written, **not yet compiled**. See `WIDGET_SETUP.md` |
| Download my data, remove health data | `/health` | Live on the web |

## What is kept
One small record per day: hours asleep, steps, resting heart rate, heart rate variability (SDNN) and Apple exercise minutes. Nothing else from the export is stored. It lives in the browser's storage on the device, under `rooted-checkin`, per profile. It is not uploaded, and a test (`daily.test.ts`) fails if the import or the store gains a network call.

How the numbers are worked out:
- **Steps and exercise minutes:** summed per day per source, then the largest source is used, so a phone and a watch counting the same walk aren't added together.
- **Sleep:** only "asleep" stretches count ("awake" never does; "in bed" is used only on days with no measured sleep). A stretch that starts after 6pm counts toward the next morning.
- **Resting heart rate and HRV:** the day's average.

## How patterns are found
`frontend/src/rooted/insights.ts`. For each habit and each outcome (mood, energy, how sleep felt) it compares the average on days with the habit against days without. A pattern is shown only when there are at least 10 check-in days, at least 4 days on each side, a gap of at least 0.4 points out of 5, and the gap is at least half the person's normal day-to-day swing. Sleep is compared with the day before. Each pattern shows how many days it rests on, and the page says plainly that a pattern is not proof.

## The rules, before any partnership
This matters for revenue plans, so it is written down. It is a summary, not legal advice: have a lawyer check before signing anything.

- **Apple (App Store guideline 5.1.3 and the HealthKit rules):** data read from Apple Health may not be used for advertising or sold to ad platforms, data brokers or resellers. Sharing with a third party for health research is allowed only with the person's consent. We are responsible for any third-party code in the app that touches it.
- **Privacy labels:** whatever health data leaves the device must be declared in App Store Connect and is shown on the App Store page.
- **Laws:** health data collected by an app is generally outside HIPAA but inside consumer health privacy laws, such as the FTC's Health Breach Notification Rule and Washington State's My Health My Data Act in the US, and GDPR in Europe. These centre on explicit, separate consent and the right to delete.

### What that still allows
1. **Opt-in research studies.** A university or company runs a study; a person chooses to join and sees exactly what is shared. Revenue comes from the study sponsor.
2. **Aggregate insights.** Counts and averages across many people with nothing that identifies anyone ("people who walk after lunch rate their energy higher"). Useful for content, marketing and partners. Needs enough people that no one can be picked out, and consent in the terms.
3. **Person-directed sharing.** The person sends their own summary to their coach, dietitian or clinician. This fits the planned Pro partners programme.
4. **Employer or insurer wellness programmes,** where the person opts in and only participation or aggregate results are shared.

### What it rules out
Selling or renting individual health records, and using health data to target ads.

### What has to be built first for any of it
Accounts and a deployed server, a consent screen per programme with a record of who agreed to what and when, a way to withdraw, and a privacy policy written by a lawyer. None of this exists yet, and the app says so: "If a research or partner programme is ever offered, you would be asked first, each time."

## To finish on a Mac
1. Open the iOS project, add the HealthKit capability (already used for the Watch).
2. Build. The plugin methods are `requestHealthRead`, `readDailyHealth` and `setWidgetData` in `frontend/plugins/rooted-heart`.
3. On a real iPhone, open Health data in the app and tap Connect Apple Health. The simulator has no real health data.
4. Check the numbers against the Health app for the same days.
