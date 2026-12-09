# Tods Cloud

The Cloud for [Tods](https://tods.to), a minimalist, calm to-do app for iPhone and Mac in the style of native Apple apps.

Tods works on its own, with your tasks kept on your device. Add your own Cloud to sync your iPhone and Mac and to let Claude or ChatGPT read and edit your tasks. The Cloud is a few small Vercel Functions that you run in your own Vercel account, so your tasks stay with you.

## Set it up

The easiest way is the guided setup at **[tods.to/setup](https://tods.to/setup)**. It makes your two keys in the browser, deploys this repository to your Vercel account with one button, and gives you a link that connects the app.

To do it by hand:

1. Deploy this repository to Vercel:

   [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fandneiman%2Ftodscloud&project-name=tods-server&repository-name=tods-server&env=APP_TOKEN%2CMCP_TOKEN&envDescription=Paste%20the%20app%20key%20and%20the%20AI%20key%20from%20tods.to%2Fsetup.&envLink=https%3A%2F%2Ftods.to%2Fsetup&stores=%5B%7B%22type%22%3A%22blob%22%2C%22access%22%3A%22private%22%7D%5D)

2. Set two long random keys as environment variables: `APP_TOKEN` (for the app and task links) and `MCP_TOKEN` (for AI assistants).
3. Connect the app: open a link like `tods://setup?url=<your Cloud address>&token=<APP_TOKEN>` on the device, or paste it into Settings → Connection Code.
4. For Claude or ChatGPT, add a connector with the address `https://<your Cloud address>/api/mcp/<MCP_TOKEN>`.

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
