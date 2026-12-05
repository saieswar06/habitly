# Habitly Mobile

A premium, offline-first habit tracker for iOS, Android and web built with Expo SDK 58, React Native 0.88 and Expo Router. Every habit, completion and preference lives on the device — no account, no backend, no network calls.

## Stack

| Layer | Choice |
| --- | --- |
| Runtime | Expo SDK 58 (`expo-router` typed file routes) |
| UI | React Native 0.88 + React 19, Expo Blur and Linear Gradient |
| State | Zustand 5 (single store per domain) |
| Persistence | `@react-native-async-storage/async-storage` |
| Charts | `react-native-svg` (no chart library) |
| Notifications | `expo-notifications` (local habit alarms only — no push, no server) |
| Fonts | Roboto via `@expo-google-fonts/roboto` |
| Tests | Vitest over the pure `src/utils/*` domain logic |

## Commands

```bash
npm install             # once, or after changing dependencies
npm start               # start the Expo development server
npm run ios             # prebuild and launch the iOS simulator
npm run android         # prebuild and launch the Android emulator
npm run web             # browser
npm run typecheck       # tsc --noEmit
npm test                # vitest run (domain logic only)
npm run build:web       # static web export into dist/
npm run icons           # regenerate assets/*.png from scripts/generate-icons.mjs
npm run sounds          # regenerate assets/sounds/*.wav from scripts/generate-sounds.mjs
```

For a local Android release APK on Windows, with Java and the Android SDK installed:

```powershell
npx expo prebuild --platform android
Push-Location android
.\gradlew.bat app:assembleRelease
Pop-Location
```

The APK is written to `android/app/build/outputs/apk/release/app-release.apk`.

## Architecture

```
app/                        # expo-router routes (file based)
  _layout.tsx               # fonts, splash, store hydration, theme
  (tabs)/_layout.tsx        # bottom tabs + centred add button
  (tabs)/index.tsx          # Today: coach card (ring, momentum rail, next up) + today's habits
  (tabs)/calendar.tsx       # month heat grid + per-day list
  (tabs)/analytics.tsx      # ranges, bar chart, consistency map, per-habit rates
  (tabs)/settings.tsx       # profile, theme, week start, alarms, categories, data
  habit/new.tsx             # create habit (modal)
  habit/[id]/index.tsx      # habit detail: streaks, 10-week map, alarm summary, actions
  habit/[id]/edit.tsx       # edit habit (modal)
src/
  types/                    # domain types, categories, icons, id helpers
  theme/                    # design tokens + ThemeProvider (dark/light/system)
  utils/                    # pure logic: date, frequency, streaks, stats, motivation, alarm, categories, color
  store/                    # useHabitStore (habits + completions), usePrefsStore
  db/storage.ts             # AsyncStorage read/write with JSON guards
  hooks/                    # useTodayKey, useHabits, useCompletionIndex, useAlarm*
  components/               # ui primitives, habits, dashboard, calendar, analytics, settings, layout
  services/seed.ts          # optional, clearly labelled demo data
  services/alarms.ts        # OS alarm scheduling behind a guarded expo-notifications import
```

### Domain rules

- Dates are local calendar keys (`YYYY-MM-DD`). `toDateKey` never uses `toISOString()`, so a late-night tap stays on the right day in every timezone.
- A completion's identity is `${habitId}:${dateKey}` — toggling the same day can never duplicate a record.
- Frequency is a discriminated union: `daily`, `weekdays` (chosen weekdays) or `timesPerWeek` (target count).
- A habit is expected only from its `startDate` onward, only on scheduled days, and never after `archivedAt`.
- Streaks skip unscheduled days for day-based habits. `timesPerWeek` streaks are counted in whole weeks: the running week never breaks a streak, it only extends it once the target is hit.
- Expected effort for analytics is weighted: day-based habits contribute `1`, `timesPerWeek` habits contribute `count / 7` per day, and daily ratios are clamped to `1`.
- Archived habits are excluded from Today, calendar and analytics; their history is kept.
- Demo data is only created when the user asks for it in Settings (or via the empty state) and can be wiped with "Delete everything".

## Storage

Nothing leaves the device and there is no account. `src/db/storage.ts` is the only module that touches persistence, and it writes three AsyncStorage keys:

| Key | Contents |
| --- | --- |
| `habitly:v2:habits` | `Habit[]` — `id`, `name`, `notes`, `category`, `color`, `icon`, `frequency` union, `alarm`, `startDate`, `archivedAt`, `createdAt`, `updatedAt` |
| `habitly:v2:completions` | `Completion[]` — `{ id: "habitId:dateKey", habitId, dateKey, createdAt }` |
| `habitly:v2:preferences` | `Preferences` — `displayName`, `theme`, `weekStartsOn`, `customCategories`, alarm sound defaults |

`v2` is the schema version. Each read prefers its `v2` key and transparently falls back to the `v1` key, copying the payload forward the first time, so an existing install keeps its habits. The segment was deliberately not bumped when reminders were removed: `loadHabits()` drops the stale `reminders` field instead, which keeps existing data intact without a migration. Bump the segment (and migrate) whenever a shape changes, so old payloads never get parsed as new ones. Every read is guarded — malformed JSON, a missing key or a storage error falls back to `[]` / `{}` instead of crashing the app. `useHabitStore` hydrates once at launch and re-persists the whole array on each mutation; habits and completions are tiny, so a full write is cheaper and far less error-prone than diffing. `resetAll()` removes habits and completions (both schema versions) but keeps preferences, and "Load sample data" goes through the same store so demo rows are indistinguishable from, and deletable like, real ones.

## Design system

Spotify-inspired green accents on charcoal surfaces, with frosted glass cards, fine highlight borders, and rounded corners. Subtle ambient gradients behind each screen make the translucency visible without reducing text contrast. Tokens in `src/theme/tokens.ts`:

- Dark: `#121212` background, `#181818` card, `#1DB954` primary
- Light: `#F7F7F7` background, `#FFFFFF` card, `#1DB954` primary
- Shared status colours: green success, amber warning, red error
- A restrained 10-colour habit palette, softened 8–26px card radii, 4–36px spacing scale
- Roboto typography throughout, with a floating icon-and-label bottom dock and central create action inspired by familiar social-app navigation

Completion has three distinct treatments, so "done" never has to compete with "brand colour":

- **Perfect day** — solid primary cell with a mint marker dot (calendar) or a mint progress ring (Today)
- **Partial day** — primary tint scaled by the day's ratio
- **Missed / rest** — faint error tint with an outline, or the neutral elevated surface for unscheduled days

`ThemeProvider` resolves `dark`, `light` or `system` from preferences, and every component reads colours from `useTheme()` instead of hardcoding hex values. Screens render inside a `Screen` wrapper that applies safe-area padding and a 640px max-width column on tablets and web.

### Motivation layer

The Today header is a coach, not a scoreboard: `src/utils/motivation.ts` derives a badge, headline and body from completion, streak, hour of day and two risk signals — the habit closest to being lost (`streakAtRisk`, longest open streak of 3+ days) and the easiest remaining habit (`nextHabit`, lowest weekly demand first). The card renders a per-habit momentum rail (one flexed pip per habit, so it stays readable from 2 to 20 habits), a one-tap "next up" shortcut, and a celebratory variant with the trend link once the day is closed. Completed days switch the ring, chip and rail to mint so the whole screen reads as finished at a glance.

Accessibility: all interactive elements are `Pressable`s with `accessibilityRole`, labels and state; the palette keeps text above a 4.5:1 ratio; motion is limited to presses and progress transitions.

### Alarms

Alarms are owned by the habit, not the app: a habit opts into interrupting you instead of every habit inheriting one global switch. The Alarm card (`src/components/habits/AlarmEditor.tsx`) lets the user choose one start time, selected weekdays, and an optional repeat interval (preset or custom, from 3 to 12 hours). Repeats stop before midnight; with repeat off, the alarm rings once. The stored `Alarm` also retains compatibility with older alarms that had multiple times.

- **Pure logic first.** `src/utils/alarm.ts` holds time parsing/shifting, repeat-time generation, day presets, `nextAlarmDate` and `normalizeAlarm`. It has no Expo imports, so it is fully unit-tested and the UI can render the next repeat without touching the OS.
- **One trigger per scheduled time.** Identifiers are `habitly:alarm:<habitId>:<weekday>:<HHmm>`, so `syncHabitAlarms()` diffs the desired start/repeat times against scheduled triggers: anything no longer wanted is cancelled, missing ones are scheduled, and a trigger whose stored fingerprint (`time/days/tone/interval`, kept in the notification's `data.alarm`) no longer matches is cancelled and re-scheduled. The cap is 60 pending alarms (`MAX_ALARM_TRIGGERS`), leaving headroom below iOS's 64-notification limit.
- **Graceful degradation.** `expo-notifications` is imported dynamically behind `alarmsSupported()`; on web, or if the module fails to load, every function no-ops and Settings explains that alarms need the native app instead of crashing the build.
- **Delivery.** Android uses `delivery: 'alarmClock'` plus a MAX-importance channel with `bypassDnd` and `USAGE_ALARM` audio attributes; iOS uses `interruptionLevel: 'timeSensitive'` and an `ALARM_CATEGORY_ID` category with a "Mark done" action. `SCHEDULE_EXACT_ALARM` is declared in `app.json`, and the config plugin points at `assets/icon.png`.
- **Sound.** Every habit carries its own tone. `AlarmSoundId` (`system | classic | chime | pulse | sunrise`) is validated by `normalizeAlarm`, so an unknown or missing id falls back to `DEFAULT_ALARM_SOUND` instead of an unplayable alarm. `src/utils/alarmSounds.ts` is the single registry of labels, hints and file names; the picker in the Alarm card reads it, the preview button schedules the real 10-second test alarm with the selected tone, and the habit detail prints the chosen label. `system` keeps the OS sound — iOS `defaultRingtone` (no asset) and Android `'default'`. The four bundled tones are generated WAVs in `assets/sounds/` (mono, 16-bit, 22.05 kHz, 3–4 s, under the 30 s notification limit), registered in the `expo-notifications` plugin's `sounds` array so Gradle copies them into `assets/sounds/` → `res/raw` on Android and into the Xcode resource bundle on iOS. Each tone owns an Android channel (`habit-alarms` for `system`, `habit-alarms-<id>` otherwise): a channel's sound is immutable after creation, so one channel per tone is what makes a change take effect. Re-run `npm run sounds` to regenerate the assets; `alarmSounds.test.ts` asserts the shipped files parse as WAV and stay in sync with both the registry and `app.json`.
- **Sync and response.** `useAlarmSync()` (mounted once in `app/_layout.tsx`) re-runs on habit changes and whenever the app returns to the foreground, skipping work when the habit signature is unchanged. `useAlarmResponses()` turns a tap into a navigation to the habit, and the "Mark done" action into today's completion.
- **Honest limits.** A full-screen alarm that loops until dismissed and works with the app killed is not reachable through `expo-notifications`: its manifest exposes no full-screen intent, only `RECEIVE_BOOT_COMPLETED` and `POST_NOTIFICATIONS`. Notification sounds must ship inside the app (`res/raw`, plugin `sounds`), and a sound picked from device storage can only be looped in-app with `expo-audio`. Exact alarms and the alarm channel only take effect in a development build or APK; Expo Go falls back to inexact delivery, and neither `defaultRingtone` nor a bundled sound is reachable before a native rebuild.

### Custom categories

`Category` is the ten built-in slugs plus any `string`, so a user category is stored as its own label and needs no migration. `Preferences.customCategories` holds the list (normalised, de-duplicated, capped at `MAX_CUSTOM_CATEGORIES = 20` by `src/utils/categories.ts`), and `categoryOptions()` merges it with the built-in set for the pickers. Built-in labels and custom labels can never collide — `validateCategoryLabel()` rejects a duplicate before it is saved — and `categoryLabel()` renders either kind, so analytics, habit detail and the Settings manager all print the same text. Removing a category from Settings does not rewrite habits that already use it; the label survives on those habits and simply stops appearing in the picker.

## Testing

`npm test` runs Vitest in a plain node environment against the pure modules:

- `date.test.ts` — local date keys, month grids, range helpers
- `frequency.test.ts` — scheduling, archive cut-off, labels
- `streaks.test.ts` — day chains, weekend gaps, weekly targets, unfinished current week
- `stats.test.ts` — weighted expectations, ratio clamping, perfect days, categories
- `motivation.test.ts` — coach copy precedence, next-best habit ranking, streak-at-risk detection
- `alarm.test.ts` — time parsing/shifting, day presets, next-alarm labels, payload normalisation
- `alarmSounds.test.ts` — preset registry, channel ids, WAV headers/duration/peak of every shipped tone, plugin sync
- `categories.test.ts` — option merging, de-duplication, label validation, the 20-category cap

UI components are intentionally not unit-tested; they are thin wrappers over these functions.

## Notes

- Icons are generated, not hand-exported: `npm run icons` runs `scripts/generate-icons.mjs`, a dependency-free Node script (its own PNG encoder on top of `zlib`) that renders `icon.png` (1024, full-bleed), `adaptive-icon.png` (1024, transparent foreground), `splash-icon.png` (512) and `favicon.png` (48) — green `#1DB954 → #15883E` backdrop with a dark check. Re-run it after changing the primary colour, then rebuild.
- Alarm tones are generated the same way: `npm run sounds` runs `scripts/generate-sounds.mjs`, its own synthesizer and 16-bit PCM/WAV encoder (no samples, no dependencies), writing `alarm_classic`, `alarm_chime`, `alarm_pulse` and `alarm_sunrise` into `assets/sounds/`. Re-run it after changing a melody, then rebuild the native app — notification sounds are read from `res/raw`/the app bundle, so a JS reload is not enough.
- Web export uses Metro with `output: "single"`, so `npm run build:web` produces a static bundle in `dist/` that can be hosted on any static host.
- `npx expo install --check` reports two advisory version drifts: `@react-native-async-storage/async-storage@3.1.1` (SDK expects 2.2.0) and `react-native-svg@15.16.2` (expects 15.16.0). Both are deliberately kept — the storage layer calls the v3 `removeMany` API in `src/db/storage.ts`, so downgrading would break it; the svg patch is newer than the SDK baseline and unchanged in behaviour.
