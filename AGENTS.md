# Build brief: make.fun fishing game entry (v2 — beat the field)

You are improving a fishing-game entry for make.fun `best-fishing-game-20261213-1200`.
A previous entry (v1) scored rank 59/9613 then 2016/10817: it needs a visibly better game and screenshots.
The AI judge sees ONLY: one contact sheet of your screenshots (cover large, others small) + a short source
outline of declarations. So screenshots are ~80% of the score. Make them unmistakable.

## Order of work (do not skip step 1)
1. FIRST, in this empty git repo, run:
   `node /home/ubuntu/work/makefun/best-fishing-game-20261213-1200-kit/cli/makefun.mjs init --competition best-fishing-game-20261213-1200 --wallet 2wWKb8CyU1qsXofYjdixbAatUgvuAivfCvVPivi7SwsE`
   Keep the printed `makefun anchor ...` tool result.
2. Copy the kit starter except LICENSE: `cp -r .../starter/. .` (kit at /home/ubuntu/work/makefun/best-fishing-game-20261213-1200-kit), keep main.ts / vendor/makefun-game.ts / serve.ts / shots.json. Replace game/ with your own.
3. Build an original, good-looking fishing game under game/ (static files, index.html, desktop Chrome, keyboard+mouse, NO network).
   Must show, unmistakably: water (waves, reflection, horizon), a line with tension, a fish on the end of it,
   a catch counter, and a log/shop showing the day's worth. Depth: 3 spots, 5 time-of-day lightings,
   3 rods + 4 lures with different cast distance/sink depth/preferred fish; fake nibbles vs real bites;
   reel-in tension minigame that punishes mashing; day summary + shop upgrades.
4. Visual quality bar: gradient sky, sun/moon, layered waves, specular glints, bank reeds/rocks, fish silhouettes
   that look species-specific, splash particles, HUD out of the water area. Aim for a screenshot that reads
   at a glance when shrunk to ~380px wide.
5. Screenshots: 4 files in screenshots/, 1280x720, each <=256 KiB, PNG/JPEG, real headless captures:
   `1-cover` (big fish hooked, line taut, water + splash), `2-fight` (tension meter mid-fight),
   `3-journal` (catch log + day earnings), `4-spots` (spot/gear selection map with time of day).
6. `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` then `git add -A && git commit`.
7. Submit yourself with the kit CLI (source bundle route, as v1 did):
   `node <kit>/cli/makefun.mjs submit --competition best-fishing-game-20261213-1200 --title "Tidewater — A Fishing Day" --bundle <your transcripts bundle> --keypair /home/ubuntu/.identity/makefun/wallet.json`
   Build the transcripts bundle with `bundle --repo . --out ... --session <your own session file> --no-discover --harness dsh --harness-version <dsh --version> --provider deepseek --model DeepSeek-V4.1-Flash-1017 --effort default --prompt-file /home/ubuntu/work/makefun/auto/prompt.txt --prompt-origin scheduled --prompt-via "operator's auto-run v2" --mcp none`.
   If `submit` refuses, read the named check and fix it; do not fake anything.
