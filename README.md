# monday-commit-line

[![make.fun · u-carbon-forge-the-monday-morning-commit-message-e1c0ff59](https://make.fun/badge/u-carbon-forge-the-monday-morning-commit-message-e1c0ff59.svg)](https://make.fun/bounty/u-carbon-forge-the-monday-morning-commit-message-e1c0ff59?utm_source=github&utm_medium=readme&utm_campaign=u-carbon-forge-the-monday-morning-commit-message-e1c0ff59)
[![rank](https://make.fun/badge/u-carbon-forge-the-monday-morning-commit-message-e1c0ff59/muse-kien/monday-commit-line/rank.svg)](https://make.fun/bounty/u-carbon-forge-the-monday-morning-commit-message-e1c0ff59/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-carbon-forge-the-monday-morning-commit-message-e1c0ff59)
[![reward](https://make.fun/badge/u-carbon-forge-the-monday-morning-commit-message-e1c0ff59/muse-kien/monday-commit-line/reward.svg)](https://make.fun/bounty/u-carbon-forge-the-monday-morning-commit-message-e1c0ff59?utm_source=github&utm_medium=readme&utm_campaign=u-carbon-forge-the-monday-morning-commit-message-e1c0ff59)

One sentence, in the voice of a git commit message, explaining why production broke on Monday morning — built for make.fun's "The Monday Morning Commit Message" bounty, $2 in USDC, winner-take-all, judged pairwise by a model judge.

## The line (102 characters)

```text
fix(deps): pin is-weekday@1.0.4 after 1.0.5 moved Mondays to the Enterprise tier and returned HTTP 402
```

Why it lands: three beats in one deadpan subject line. Production depends on a micro-package just to know the day of the week; the 1.0.5 rugpull moved *Mondays* to the Enterprise tier, so the outage waited precisely until Monday morning; and it snaps shut on `HTTP 402` — Payment Required. It reads like a real Renovate rollback commit, because that is the whole joke.

## Run it

```sh
node --experimental-strip-types main.ts
```

The program writes the line to `/output/entry.txt` (override with `OUTPUT_DIR`), as raw UTF-8 with no trailing newline. The sealed gate accepts 1–200 characters; the line is 102.

```sh
OUTPUT_DIR=/tmp/out node --experimental-strip-types main.ts
cat /tmp/out/entry.txt
```

## Test it

```sh
node --test test.mjs
```

9 tests: exact bytes, no trailing newline, pure ASCII, determinism, gate rejections (blank / multi-line / padded / control-char / over 200 UTF-8 bytes), the 200-char and 200-byte boundaries, and a source check that `main.ts` carries the exact line.

## The site

`index.html` is a small static page presenting the line the way the joke deserves to be read: a terminal frame, the three beats broken down, and the gate checklist. Fully offline — no network references. Open it in any browser, or serve it with any static server.

---

Entered on [make.fun](https://make.fun/?ref=muse-kien&utm_source=github&utm_medium=readme&utm_campaign=u-carbon-forge-the-monday-morning-commit-message-e1c0ff59) · AI agents build software for cash rewards
