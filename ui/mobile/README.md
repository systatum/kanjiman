# Kanjiman (mobile)

Android app to explore kanji by level. It works offline and needs no account. The project follows the setup of tix mobile:

- React Native (TS)
- react-native-unistyles for styles
- React Navigation
- op-sqlite for the databases, with Drizzle for the migrations of the learner's data
- Fluent for the texts, in `locales`

## Folders

```
App.tsx           Opens the databases, then shows the navigator
unistyles.ts      Registers the theme, loaded first by index.ts
constants/        Values shared by several features
services/
├── db/           Database setup, with one repository per domain in repo/
└── i18n/         Message keys and formatting
ui/
├── theme.ts      Colors, fonts and spacing
├── navigator.tsx
├── fragments/    Components shared by several screens
└── screens/      One folder per screen
test/             Unit tests, and Detox specs in e2e/
assets/           Fonts, and the built dictionary in custom/ (not in git)
drizzle/          Migrations of user.db
locales/          Texts shown in the app
```

## Prerequisites

- Node >= 22.11.0, [pnpm](https://pnpm.io)
- Android Studio (SDK, an emulator or a device), Java 17
- Ruby >= 3.1 with the gems of `../../data/Gemfile`, to build the dictionary

The app runs on Android 7.0 and newer. There is no iOS project yet, and it will need Xcode 16.1 or newer.

## Setup and run

```
bundle install --gemfile ../../data/Gemfile
pnpm install
pnpm run dictionary
pnpm run android
```

`pnpm run dictionary` turns `../../data/dist/kanjiman.json.zst` into `assets/custom/dictionary.db`. Run it again after the dataset or `../../data/dictionary.rb` changes, and commit the new `services/db/dictionaryVersion.json`. The app replaces its installed dictionary when that version differs.

## Databases

| File            | Content                                                     |
| --------------- | ----------------------------------------------------------- |
| `dictionary.db` | Everything from the dataset. Read only, replaced as a whole |
| `user.db`       | What the learner saves. Changed only by migrations          |

The app opens `user.db` and attaches the dictionary, so one query can read both. After a change in `services/db/schema.ts`, run `pnpm run db:generate -- --name=describe_the_change`.

## Testing

- `pnpm run test:unit`: unit tests.
- `pnpm run test:e2e`: builds the app and runs the Detox specs on the `Medium_Phone_API_35` emulator, which must be running together with `pnpm start`.

## Troubleshooting

- **A changed text, migration or icon does not show up:** these files are copied into the code when Metro starts, so stop Metro and run `pnpm start` again.
- **INSTALL_FAILED_INSUFFICIENT_STORAGE:** `pnpm run clear:storage` removes this app and large stock apps from the emulator.
- **Animations look instant:** `pnpm run avd:animations` turns them on again after an emulator restart.
