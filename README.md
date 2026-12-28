# Overlap

An offline dashboard for Instagram followers and following. Start with a fictional network of 1,210 accounts or import your own JSON files. No login, external scripts, server, or database.

**Two different questions**

- Who doesn't follow me back? Overlap checks the current following list against the current followers list.
- Who is missing compared with last time? Overlap compares followers across two exports. A changed handle, deactivation, or incomplete export can also explain a missing username.

## Try it

Open `index.html` in a modern browser. No package installation is required. Try **Not following back**, bookmark an account, then open **Saved**. The sample has 642 mutuals, 177 accounts that don't follow back and 391 followers you don't follow. Its two snapshots also show 24 new and 9 missing followers.

## Analyze your own data

1. Request **Followers and following** in **JSON** format for **All time** using Instagram's export option in Accounts Center. Extract the downloaded archive.
2. Select **Import data**. In the current export box, choose `following.json` and every `followers_*.json` file together. They are typically under `connections/followers_and_following`. Single unnumbered files are also supported. Use the original filenames.
3. Optionally select a second complete export of the same account in the earlier box. You choose the order and can use **Swap exports** to reverse it. The app cannot verify account identity, chronology, or whether the final part is missing.
4. Choose **Analyze connections**. Use **Changes** to compare snapshots, **Saved** to review or clear bookmarks, or **Export CSV** to download all rows matching the current filters and sort order.

Bookmarks and imported records last only for the current session. Reloading or clearing data returns you to the demo. Opening a profile link visits Instagram. CSV files may contain personal information. Keep them and all exports outside this repository.

## How it works

| File | Purpose |
| --- | --- |
| `analysis.js` | Reads array and wrapped JSON, normalizes usernames, rejects unsupported records, deduplicates names and computes set differences |
| `app.js` | Controls the three views, search, bookmarks, pagination, CSV download and import dialogs |
| `demo.js` | Generates deterministic example snapshots without contacting Instagram |
| `style.css` | Responsive layout, local typography and chart colors |
| `build.mjs` | Inlines local assets and adds content security policy hashes for a portable HTML file |

The follow-back rate is mutuals divided by following. The breakdown uses the union of followers and following, counting each username once. Comparisons match usernames rather than permanent account IDs. The analysis runs in linear time on average with memory proportional to the number of handles, in addition to JSON parsing. Interactive sorting is performed separately.

### Development

Use Node.js 22 or newer for the built-in test runner and the optional portable build.

```sh
node --test
node build.mjs
```

The build creates `Overlap.html`. No dependency install is needed. GitHub Actions runs both commands on pushes and pull requests.

### Scope and limits

The app analyzes exported files only. It cannot change accounts, run live scans, or verify why someone disappeared. It is not affiliated with Instagram or Meta. Supported inputs are extracted JSON files up to 50 MB per snapshot. HTML exports and ZIP archives are unsupported.
