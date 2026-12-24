# Folder Structure — Smart Split Bills

**Status:** M0 Baseline

---

## 1. Current Verified Workspace Structure (End of M0)

This workspace is a native Android Gradle (Kotlin DSL) project:

```text
/ (workspace root)
├── app/
│   ├── .gitignore
│   ├── build.gradle.kts
│   ├── proguard-rules.pro
│   └── src/
│       ├── androidTest/java/com/example/
│       │   └── ExampleInstrumentedTest.kt
│       ├── main/
│       │   ├── AndroidManifest.xml
│       │   ├── java/com/example/
│       │   │   ├── MainActivity.kt
│       │   │   └── ui/theme/
│       │   │       ├── Color.kt
│       │   │       ├── Theme.kt
│       │   │       └── Type.kt
│       │   └── res/
│       │       ├── drawable/          (ic_launcher_background.xml, ic_launcher_foreground.xml)
│       │       ├── mipmap-*/          (template launcher icons)
│       │       ├── values/            (colors.xml, strings.xml, themes.xml)
│       │       └── xml/               (backup_rules.xml, data_extraction_rules.xml)
│       └── test/
│           ├── java/com/example/
│           │   ├── ExampleRobolectricTest.kt
│           │   └── ExampleUnitTest.kt
│           └── resources/
│               └── robolectric.properties
├── docs/
│   ├── PRODUCT_REQUIREMENTS.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE_SCHEMA.md
│   ├── FINANCIAL_RULES.md
│   ├── SECURITY_PRIVACY.md
│   ├── BACKUP_RESTORE.md
│   ├── TEST_STRATEGY.md
│   ├── ROADMAP.md
│   ├── DECISIONS_AND_ASSUMPTIONS.md
│   ├── FOLDER_STRUCTURE.md
│   ├── RELEASE_CHECKLIST.md
│   ├── CHANGELOG.md
│   ├── schemas/
│   │   └── backup-format-v1.schema.json
│   └── reports/
│       ├── REPORT_TEMPLATE.md
│       └── M0_DOCUMENTATION_BASELINE_REPORT.md
├── gradle/
│   ├── libs.versions.toml
│   └── wrapper/gradle-wrapper.properties
├── public/assets/aistudio/
│   └── Paste_December_25__2026_-_4_41AM_acf5f847   (original master blueprint)
├── scripts/
│   ├── safe-commit-push.sh
│   └── validate-docs-and-schema.py
├── .github/workflows/
│   └── ci.yml
├── .githooks/
│   └── post-commit
├── .env.example
├── .gitignore
├── GEMINI_PROJECT_INSTRUCTIONS.md
├── README.md
├── build.gradle.kts
├── debug.keystore              (platform-managed, gitignored)
├── debug.keystore.base64       (platform-managed)
├── gradle.properties
├── gradlew
├── metadata.json
└── settings.gradle.kts
```

---

## 2. Target Application Layout (Depends on `OD-001`)

### Option A — Native Android Kotlin / Jetpack Compose / Room
Keep `namespace = "com.example"` unchanged (per Android workspace conventions) and organize source under `app/src/main/java/com/example/`:

```text
app/src/main/java/com/example/
├── MainActivity.kt
├── SmartSplitApp.kt                (AppContainer manual DI root)
├── ui/
│   ├── theme/                      (Color.kt, Theme.kt, Type.kt)
│   ├── navigation/                 (Nav routes & scaffold)
│   ├── components/                 (shared Compose components, charts)
│   └── features/
│       ├── trips/
│       ├── friends/
│       ├── expenses/
│       ├── balances/
│       ├── settlements/
│       ├── reports/
│       └── backup/
├── application/
│   └── usecase/                    (Trip, Friend, Expense, Settlement, Backup)
├── domain/                         (PURE Kotlin — zero Android/Room imports)
│   ├── model/                      (entities, money, dates, enums)
│   ├── calculation/                (split engine, balance calculator, settlement suggester)
│   ├── validation/                 (rules & error models)
│   └── repository/                 (interfaces only)
└── data/
    ├── database/                   (Room database, DAOs, entities, migrations)
    ├── repository/                 (Room repository implementations)
    └── backup/                     (Moshi v1 serializer, schema & semantic validator)
```

### Option B — Companion or Separate React / TypeScript / Vite / Capacitor Repo
Follows the blueprint's proposed `src/` layout: `app/`, `components/`, `features/{trips,friends,expenses,balances,settlements,reports,backup}/`, `domain/{entities,calculations,validation,rules}/`, `data/{database,repositories,migrations,backup}/`, and `tests/{unit,integration,financial,fixtures}/`.

---

## 3. Documentation & Governance Layout (Shared Across Both Options)
`docs/`, `docs/schemas/`, `docs/reports/`, `scripts/`, `.github/workflows/`, `.githooks/`, `README.md`, and `GEMINI_PROJECT_INSTRUCTIONS.md` remain identical regardless of `OD-001`.
