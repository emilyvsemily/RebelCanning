# Rebel Canning 🫙💥

Stick unsafe things in jars. Put them on a shared shelf under heat lamps. Fastest jar to explode wins.

## Run it

```bash
npm start            # http://localhost:3000, 1 shelf day = 60s
npm run fast         # 1 shelf day = 10s, auto-restarts on server changes
```

No dependencies. Node 18+. Matter.js (physics) loads from cdnjs.

Everyone on the same server shares one shelf. For a party, run it on a machine your friends can reach (or tunnel it) and send the link.

## Hosting

Live at **https://metaverse.fail/cans/** (also https://20-114-58-3.sslip.io). Routing and HTTPS for the whole domain, including `/cans/`, live in the private `emilyvsemily/metaverse` repo; this repo only runs the game on port 3000. It runs on an Azure VM: resource group `rebel-canning`, West US 2, Ubuntu 24.04, Standard_B1s.

The game is served by systemd behind Caddy, which handles HTTPS. The shelf is stored in `/var/lib/rebel-canning/data.json`, and settings are in `/etc/rebel-canning.env`.

Ship an update (it never touches the shelf):

```bash
deploy/push.sh azureuser@20.114.58.3 -i ~/.ssh/rebel-canning
```

**Admin key:** the server stores only a salted scrypt hash (`ADMIN_KEY_HASH` in `/etc/rebel-canning.env`). The key itself lives only with you. To make a new one:

```bash
npm run admin-key   # prints a new key (keep it) and the ADMIN_KEY_HASH=... line
```

Put that line in `/etc/rebel-canning.env` on the server, replacing the old one, then restart. Plain-text `ADMIN_KEY` is no longer accepted; if it's the only thing set, admin stays locked.

For local preview, put `ADMIN_KEY_HASH=...` in `.env.local` (git-ignored). With no hash set, admin is open, which is fine for local dev only.

Change speed or other settings: edit `/etc/rebel-canning.env` on the server, then run `sudo systemctl restart rebel-canning`.

Stop or start the VM:
- `az vm deallocate -g rebel-canning -n rebel-canning` stops compute billing; the disk and IP are still billed.
- `az vm start -g rebel-canning -n rebel-canning` starts it again.

Delete everything: `az group delete -n rebel-canning`.

To deploy to a fresh Ubuntu box, run `deploy/push.sh user@host`. The first run calls `deploy/setup-server.sh`, which installs Node and Caddy. Set `REBEL_DOMAIN=your.domain` to use your own domain instead of sslip.io; point the domain's A record at the server first.

## Tuning

| Env var | Default | What it does |
|---|---|---|
| `MS_PER_DAY` | `60000` | Real milliseconds per shelf day |
| `BASE_DAYS` | `10` | Overall slowness. Higher = jars last longer |
| `ADMIN_KEY_HASH` | *(empty)* | scrypt hash of the admin key (`npm run admin-key`). Empty = admin open (local dev only) |
| `PORT` | `3000` | |
| `DATA_FILE` | `./data.json` | Where the shelf is saved |

**Back office:** open `/admin`. It asks for the admin key if `ADMIN_KEY_HASH` is set. From there you can:
- change seconds-per-day and base days
- restart or re-roll every live jar's timer
- reset the day counter
- pop jars, or clear the shelf
- watch every live jar's secret fuse

It also lets you edit each ingredient's germ rating with a slider. Edits are saved in `data.json` as overrides on top of `server/germs.js`. They apply to newly sealed jars; press **Re-roll timers** to apply them to jars already on the shelf.

The quick in-game panel is still at `/?admin`.

## How explosion time works (server-side, secret)

```
germLoad  = Σ germ[ingredient] × amount-in-jar      (vinegar/lemon/salt subtract)
headspace = fill > 100% ? 2 : fill > 90% ? 1.5 : fill < 40% ? 0.7 : 1
combo     = product of secret combo multipliers     (e.g. garlic + butter ×1.3)
days      = BASE_DAYS × 100 / (germLoad × headspace × combo) × random(0.85–1.15)
```

Clamped to 0.5–30 days. Only stuff that actually lands in the jar counts; spills on the counter don't. Clients only ever see a 0–1 pressure value; germ ratings and combos (in `server/germs.js`) are revealed on the Hall of Shame after a jar pops.

## Files

- `server/index.js` – HTTP + Server-Sent Events, shelf clock, brew math, admin
- `server/germs.js` – secret germ ratings and combos
- `public/js/ingredients.js` – the 30 ingredients: physics size, behavior (solid / handful / crack / pour / dump)
- `public/js/sprites.js` – SVG art for every ingredient and container
- `public/js/scene.js` – Matter.js jar scene (stacking, egg cracking, pouring)
- `public/js/render.js` – canvas drawing for the jar, items, goo, shelf thumbnails
- `public/js/main.js` – UI: carousel, drag and drop, sealing, live shelf, leaderboard
