# Tods Cloud

**[Tods](https://tods.to)** is a to-do list for you and your AI. Fast. Clear. Free. For iOS and macOS.

Pick tasks for the day and star the important ones, add subtasks and notes, group tasks your way, and sync with your Mac. Connect Tods to ChatGPT, Claude or any AI assistant, then ask in plain words: it can add and move tasks, break them into subtasks, or take a task and do it.

**Tods Cloud** is this repository. Tods syncs your iPhone and Mac through your own Cloud, which runs in your free Vercel account. Nobody else sees your tasks. The same Cloud connects your AI assistant.

## Connect your own Cloud in 3 minutes

The easiest way is the guided setup at **[tods.to/setup](https://tods.to/setup)**. Just follow the steps:

1. **Create two keys.** The app key connects Tods (`APP_TOKEN`), the AI key connects your assistant (`MCP_TOKEN`). The setup page can generate them in your browser; save both somewhere safe, like your password manager.
2. **Create your Cloud.** Press the button and sign in to Vercel with GitHub. When Vercel asks for `APP_TOKEN` and `MCP_TOKEN`, paste your app key and AI key. Then press Deploy and wait about a minute.

   [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fandneiman%2Ftodscloud&project-name=tods-server&repository-name=tods-server&env=APP_TOKEN%2CMCP_TOKEN&envDescription=Paste%20the%20app%20key%20and%20the%20AI%20key%20from%20tods.to%2Fsetup.&envLink=https%3A%2F%2Ftods.to%2Fsetup&stores=%5B%7B%22type%22%3A%22blob%22%2C%22access%22%3A%22private%22%7D%5D)

3. **Copy your Cloud address.** On Vercel's "Congratulations" page, open your project and copy its domain. It ends in `.vercel.app`.
4. **Connect Tods on iPhone and Mac.** Open `tods://setup?url=<your Cloud address>&token=<app key>` on the device, or paste it into Tods → Settings → Connection Code. tods.to/setup builds this link for you.
5. **Connect your AI assistant.** Add `https://<your Cloud address>/api/mcp/<AI key>` as a custom connector. Claude: Settings → Connectors → Add custom connector. ChatGPT: open chatgpt.com in your browser, not the Mac app, go to Settings → Apps & Connectors and create a connector.

## Storage

- With Postgres connected (`DATABASE_URL`, `POSTGRES_URL` or `POSTGRES_PRISMA_URL`), the Cloud keeps its state there. This is recommended: it also keeps daily snapshots.
- Without a database, it keeps its state in a single private Vercel Blob (`BLOB_READ_WRITE_TOKEN`, added by Vercel when you connect a Blob store).

## Environment variables

| Variable | Needed | What it does |
| --- | --- | --- |
| `APP_TOKEN` | yes | Key the app uses to sync, and the key inside task links. |
| `MCP_TOKEN` | yes | Secret part of the AI connector address. |
| `DATABASE_URL` / `POSTGRES_URL` | no | Postgres connection. |
| `BLOB_READ_WRITE_TOKEN` | no | Vercel Blob store, used when there is no Postgres. |
| `DEMO_SEED` | no | `1` fills an empty Cloud with sample tasks (used for the App Review demo). |

## Endpoints

| Path | For |
| --- | --- |
| `POST /api/sync` | The app. Needs `APP_TOKEN`. |
| `/api/mcp/<MCP_TOKEN>` | The MCP connector for Claude, ChatGPT and other assistants. |
| `/api/share/<id>` | Read-only task links. |
| `/api/version` | Public: the Cloud's version and the oldest app build it supports. |

## How sync works

- Everything is stored as records of one shape (`group`, `list`, `task`, `step`). Every field of a record has its own timestamp, and the Cloud merges edits field by field: rename a task on the phone and star it on the Mac, and both changes survive.
- The Cloud never erases anything: deleted items are marked and can be restored (the `recover` tool in the connector).
- Once a day, on the first change, the Cloud saves a full snapshot in Postgres and a copy in Vercel Blob, and keeps them for 180 days.
- If the Cloud loses its data, any device uploads it back on its next sync.

## Development

```sh
npm ci
# tests on Postgres (seed from a local file first, then run against the database)
TODS_LOCAL_FILE=/tmp/seed.json node test/sync.test.mjs seed
TODS_LOCAL_FILE=/tmp/seed.json DATABASE_URL=postgres://... node test/sync.test.mjs run
# a local Cloud on a file, for the app's end-to-end test
PORT=8787 TODS_LOCAL_FILE=/tmp/tods.json node test/local-server.mjs
```

The `Test` workflow runs the tests on every push.

## Releases

1. Bump `SERVER_VERSION` (and `MIN_APP_BUILD` if needed) in `lib/version.js`.
2. Run the **Release Cloud** workflow in GitHub Actions. It runs the tests and publishes the release `server-v<version>` with `tods-server.tar.gz` and a `manifest.json` (version, minimum app build, rollout share, checksum).

## License

[PolyForm Noncommercial License 1.0.0](LICENSE.md). You may run your own Cloud, study and change the code for personal, educational, research or other noncommercial purposes. Commercial use is not allowed. For a commercial license, contact the author through [GitHub](https://github.com/andneiman).
