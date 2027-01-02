# Kanjiman (mobile)

Android app to explore kanji by level. It works offline and needs no account. The project follows the setup of tix mobile:

- React Native (TS)
- react-native-unistyles for styles
- React Navigation
- op-sqlite for the database, with Drizzle for the queries and migrations
- Fluent for the texts, in `locales`

## Folders

```
index.js              Registers the theme, then the app
src/
├── constants/        Values shared by several features
│   └── records/      Types of what the repositories return
├── db/
│   ├── schema.ts     All tables
│   ├── dictionary/   Fills the dictionary on the first launch
│   └── repo/         One repository per domain, and the only import for screens
├── i18n/             Message keys and formatting
├── services/         The bundled dataset, and logic without database or screen
├── ui/
│   ├── index.tsx     Prepares the database, then shows the router
│   ├── router.tsx
│   ├── fragments/    Components shared by several screens
│   └── screens/      One folder per screen
└── unistyles.ts      Colors, fonts and spacing
drizzle/              Migrations
locales/              Texts shown in the app
test/                 Unit tests, and Detox specs in e2e/
```

## Prerequisites

- Node >= 22.11.0, [pnpm](https://pnpm.io)
- Android Studio (SDK, an emulator or a device), Java 17

The app runs on Android 7.0 and newer. There is no iOS project yet, and it will need Xcode 16.1 or newer.

## Setup and run

```
pnpm install
pnpm run android
```

## Build for Google Play

Run these in the root folder of the repository. Each one prints the path of the file that it made.

- `make keystore`: creates the key that signs the app. Needed once. Keep a copy of the two files that it names, since every update needs the same key. Git ignores them.
- `make aab`: builds the file to upload. Google Play takes no APK for new apps.
- `make apk`: builds a file to install on a phone directly.

Before each upload, increase `versionCode` in `android/app/build.gradle` by one. It is separate from the version of the app, since Google Play advises against large numbers. For a new version of the app, set `version` in `app.json` to the day and a number, as in `20270102.1`. Add it to `COMPATIBLE_APPS` in `../../data/kanjiman.rb` and build the dataset again, since the app only uses a dataset that lists its version. Without a key, Gradle signs release builds with the debug key, which is enough for the emulator.

## Database

The app ships only the dataset, `../../data/dist/kanjiman.json.zst`. On the first launch it creates `kanjiman.db` with the migrations, reads the dataset in pieces and adds the rows. It shows a progress bar until the kanji and the words of all levels are there, and adds the rest in the background. An interrupted launch continues the next time and skips the rows that are there.

- **The learner's data is in its own file, `learner.db`,** so that the dictionary can be deleted and filled again without touching it.
- **After a change in `src/db/schema/`:** run `pnpm run db:generate:dictionary --name=describe_the_change`, or `db:generate:learner` for the learner's data.
- **After a new dataset:** there is nothing to do. The dataset names its own version. The app compares it with the one in the registry of the dictionary, and replaces the old rows on the next launch.
- **After a change to what the app stores from the same dataset**, such as a new table: increase `ROWS_VERSION` in `src/db/dictionary/index.ts`, so that installed apps fill it.

## Testing

- `pnpm run test:unit`: unit tests.
- `pnpm run test:e2e`: builds the app and runs the Detox specs on the `Medium_Phone_API_35` emulator, which must be running together with `pnpm start`.

## Troubleshooting

- **A changed text, migration or icon does not show up:** these files are copied into the code when Metro starts, so stop Metro and run `pnpm start` again.
- **INSTALL_FAILED_INSUFFICIENT_STORAGE:** `pnpm run clear:storage` removes this app and large stock apps from the emulator.
- **Animations look instant:** `pnpm run avd:animations` turns them on again after an emulator restart.
