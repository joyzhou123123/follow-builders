# Third-party notices

This program has no npm dependencies. `package.json` does not install a library,
and the scripts do not import one. The rewrite removed the packages the previous
feed scripts used:

| Package | Version that was locked | License | Why it is not used |
| --- | --- | --- | --- |
| dotenv | 16.6.1 | BSD-2-Clause | Loaded keys for email and chat delivery. This program does not send anything. |
| proper-lockfile | 4.1.2 | MIT | Locked the old shared feed file. There is no shared feed writer. |
| graceful-fs | 4.2.11 | ISC | Transitive dependency of proper-lockfile. |
| retry | 0.12.0 | MIT | Transitive dependency of proper-lockfile. |
| signal-exit | 3.0.7 | ISC | Transitive dependency of proper-lockfile. |

Runtime:

| Component | How it is used | License |
| --- | --- | --- |
| Node.js | Runtime. The program uses `node:fs`, `node:path`, `node:url`, and `node:test` from the standard library. | MIT. https://github.com/nodejs/node/blob/main/LICENSE |

Node.js bundles other libraries in its own distribution. Those files are not copied into this repository. Their notices stay with the Node.js install.

Continuous integration:

| Action | How it is used | License |
| --- | --- | --- |
| actions/checkout@v4 | Checks this repository out before `npm test`. | MIT. https://github.com/actions/checkout/blob/main/LICENSE |

The test workflow does not install npm packages and does not call an external API.

The previous README described the project as MIT. This rewrite is also MIT. See `LICENSE`.
