# Tods Cloud

**[Tods](https://tods.to)** is a to-do list for you and your AI. Fast. Clear. Free. For iOS and macOS.

Pick tasks for the day and star the important ones, add subtasks and notes, group tasks your way, and sync with your Mac. Connect Tods to ChatGPT, Claude or any AI assistant, then ask in plain words: it can add and move tasks, break them into subtasks, or take a task and do it.

**Tods Cloud** is this repository. Tods syncs your iPhone and Mac through your own Cloud, which runs in your free Vercel account. Nobody else sees your tasks. The same Cloud connects your AI assistant.

## Connect your own Cloud in 3 minutes

The easiest way is the guided setup at **[tods.to/setup](https://tods.to/setup)**. It works on iPhone and on a computer, and there are no keys to create or copy:

1. **Create your Cloud.** Press the button, sign in to Vercel with GitHub, press Deploy and wait about a minute.

   [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fandneiman%2Ftodscloud&project-name=tods-server&repository-name=tods-server&stores=%5B%7B%22type%22%3A%22blob%22%2C%22access%22%3A%22private%22%7D%5D)

2. **Paste your Cloud address** into tods.to/setup. On Vercel's "Congratulations" page, open your project and copy its domain. It ends in `.vercel.app`.
3. **Open Tods.** The setup page makes your Cloud yours, and your Cloud creates its own keys. Then press Open in Tods and the app connects.
4. **Connect your AI assistant.** Copy the connector link at the end of the setup, or later in Tods → Settings. Claude: Settings → Connectors → Add custom connector. ChatGPT: open chatgpt.com in your browser, not the Mac app, go to Settings → Apps & Connectors and create a connector.

To connect another device, share the connection link from Tods → Settings on a device that is already connected.

### How the keys work

A Cloud has two secret keys: the **app key**, which the app uses to sync and which signs task links, and the **AI key**, the secret part of the connector address `/api/mcp/<AI key>`. A new Cloud has no keys and refuses everything until it is claimed. The setup page makes a random one-time code in your browser and sends it to `POST /api/claim`. The first code wins: the Cloud creates both keys, stores them next to your tasks, and returns the connection link to that code only. The same code can get the link again later; any other code is refused. So you never see or store the keys yourself.

If you set `APP_TOKEN` and `MCP_TOKEN` in the Vercel project settings, they take priority over the stored keys. Clouds set up before version 1.1 work this way and keep working unchanged. It is also how you replace the keys if you ever need to.

## Storage

- With Postgres connected (`DATABASE_URL`, `POSTGRES_URL` or `POSTGRES_PRISMA_URL`), the Cloud keeps its state there. This is recommended: it also keeps daily snapshots.
- Without a database, it keeps its state in a single private Vercel Blob (`BLOB_READ_WRITE_TOKEN`, added by Vercel when you connect a Blob store).

## Environment variables

| Variable | Needed | What it does |
| --- | --- | --- |
| `APP_TOKEN` | no | App key. Overrides the key the Cloud created for itself. |
| `MCP_TOKEN` | no | AI key. Overrides the key the Cloud created for itself. |
| `DATABASE_URL` / `POSTGRES_URL` | no | Postgres connection. |
| `BLOB_READ_WRITE_TOKEN` | no | Vercel Blob store, used when there is no Postgres. |
| `DEMO_SEED` | no | `1` fills an empty Cloud with sample tasks (used for the App Review demo). |

## Endpoints

| Path | For |
| --- | --- |
| `POST /api/claim` | tods.to/setup, once, right after deploy. |
| `POST /api/sync` | The app. Needs the app key. |
| `/api/mcp/<AI key>` | The MCP connector for Claude, ChatGPT and other assistants. |
| `/api/share/<id>` | Read-only task links. |
| `/api/version` | Public: the Cloud's version, the oldest app build it supports, and whether it is claimed. |

## How sync works

- Everything is stored as records of one shape (`group`, `list`, `task`, `step`). Every field of a record has its own timestamp, and the Cloud merges edits field by field: rename a task on the phone and star it on the Mac, and both changes survive.
- The Cloud never erases anything: deleted items are marked and can be restored (the `recover` tool in the connector).
- Once a day, on the first change, the Cloud saves a full snapshot in Postgres and a copy in Vercel Blob, and keeps them for 180 days.
- If the Cloud loses its data, any device uploads it back on its next sync.

## Development

```sh
npm ci
# claiming a new Cloud (on a local file; add DATABASE_URL to run it on Postgres)
node test/claim.test.mjs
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
