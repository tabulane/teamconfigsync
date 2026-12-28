# TeamConfigSync — Share & Compare VS Code Settings

Keep a team's editor settings consistent, without any server.
Everything works with plain JSON files inside your own repositories.

## Features

- **Export My Settings (JSON)** — your user `settings.json`, parsed as JSONC
  (comments and trailing commas included) and re-emitted sorted
- **Save Settings to Workspace (Pro)** — write `.vscode/team-settings.json`
  into the project so the whole team shares one baseline
- **Compare With Team File (Pro)** — key-level drift report: only in mine,
  only in theirs, different values (values themselves are never printed)
- **Import Team File (Pro)** — merge a team file into your user settings,
  with a `settings.json.bak` backup written first

## Free vs Pro

| Feature | Free | Pro |
|---|:---:|:---:|
| Export my settings as JSON | ✓ | ✓ |
| Save to workspace `.vscode/team-settings.json` | — | ✓ |
| Compare against a team file | — | ✓ |
| Import / merge a team file | — | ✓ |

Pro is a one-time purchase licence sold through Gumroad:
<https://tabulane.gumroad.com/l/teamconfigsync-pro>. Buy the licence there,
then run **TeamConfigSync: Activate License Key** and paste the key from your receipt.
The Marketplace listing itself never asks for your legal name or address.

## Commands

- `TeamConfigSync: Export My Settings (JSON)`
- `TeamConfigSync: Save Settings to Workspace (Pro)`
- `TeamConfigSync: Compare With Team File (Pro)`
- `TeamConfigSync: Import Team File (Pro)`
- `TeamConfigSync: Activate License Key`
- `TeamConfigSync: Show License Status`

## Privacy

- Settings files are read and written locally only — no sync server, no uploads.
- The only network request is license verification against Gumroad.
- The license key is stored in VS Code **SecretStorage**.
- Gumroad is the merchant of record; buyers see only the store/profile name
  and a support email.

## License & Terms

The source code in this repository is MIT licensed (see `LICENSE`).

Pro features are commercial software licensed to the purchaser through Gumroad:
one license key per purchaser (or per seat, where seat purchase is enabled),
for use on your own machines. Redistributing the packaged extension (.vsix),
sharing or reselling license keys, and removing copyright notices are not
permitted. Gumroad can revoke keys for purchases that are refunded or charged back.

## More from Tabulane

- [DataConvert](https://marketplace.visualstudio.com/items?itemName=tabulane.dataconvert) — Convert JSON, CSV, TSV and YAML locally.
- [MdTable](https://marketplace.visualstudio.com/items?itemName=tabulane.mdtable) — Format and convert Markdown tables.
- [EnvManager](https://marketplace.visualstudio.com/items?itemName=tabulane.envmanager-pro) — Mask and validate .env files.
- [RegexLab](https://marketplace.visualstudio.com/items?itemName=tabulane.regexlab) — Test regex, highlight matches and generate code.
- [CronExplain](https://marketplace.visualstudio.com/items?itemName=tabulane.cronexplain) — Explain cron expressions and preview next runs.
- [PortDeck](https://marketplace.visualstudio.com/items?itemName=tabulane.portdeck) — See listening ports and free busy ports.
- [DriftGuard](https://marketplace.visualstudio.com/items?itemName=tabulane.driftguard) — Scan for leaked secrets and .env drift.
- [ReleaseNote](https://marketplace.visualstudio.com/items?itemName=tabulane.releasenote) — Generate release notes from git history.
- [AiCommitMate](https://marketplace.visualstudio.com/items?itemName=tabulane.aicommitmate) — Generate commit messages from your staged diff (BYOK AI).
- [ApiDeck](https://marketplace.visualstudio.com/items?itemName=tabulane.apideck-runner) — Run .http requests and inspect API responses.
- [LogLens](https://marketplace.visualstudio.com/items?itemName=tabulane.loglens-plus) — Filter, summarize and export log files.
- [UpdateRadar](https://marketplace.visualstudio.com/items?itemName=tabulane.updateradar) — Check npm dependencies against the registry.

All run locally, with optional Pro licenses via Gumroad.
