# LDN19 · Releasing and versions

## The rule

1. **The current release stays as it is, forever.**
   [v0.1.0](https://github.com/ykz2111/LDN19/releases/tag/v0.1.0)
   (*London 2019 — Thames & Canary Wharf*, tag `1f01c59`, published
   2026-12-29) is the baseline. It is never re-tagged, moved or overwritten.

2. **“Redeploy the game” means a new version.** From now on, a deployment is a
   new version, a new tag and a new GitHub Release; GitHub Pages then serves the
   new version at <https://ykz2111.github.io/LDN19/>. The previous release keeps
   its own tag and release page.

3. **The owner names the tag.** Each release gets a new tag, and the owner will
   often choose the name. Use the name they give, verbatim. When no name is
   given, the default is `v<game.json version>` (for example `v0.2.0`).

4. **No silent deploys.** Work on `main` is *unreleased* until the owner asks for
   a redeploy. Pushing to `main` is the ordinary flow; cutting a release is a
   deliberate step.

## What a release step is

When the owner says “redeploy the game” (optionally with a tag name):

1. **Bump the version** in [game.json](../game.json) to the new version. The
   tag and the version tell the same story; if the owner named a tag, keep
   `game.json` on the matching number when it clearly implies one.
2. **Update the records** that speak about the release:
   [README.md](../README.md), [CREDITS.md](../CREDITS.md) when assets changed,
   and the verification or status document for what shipped.
3. **Run the checks locally** and write the result into the release notes:
   - syntax sweep: `node --input-type=module --check` over every `src/` and
     `tools/` file (the same loop as `.github/workflows/verify.yml`);
   - `node --test tools/*.test.mjs`;
   - the standalone tools listed in the workflow;
   - the browser verification (`tools/verify.mjs`) when the release changes
     playable behaviour — its result is reported, not assumed.
4. **Commit** the version bump and records with a message that says what the
   release contains.
5. **Tag and publish** one of two ways:
   - **Actions → Cut release → Run workflow** (`.github/workflows/release.yml`)
     with the tag name the owner gave; the workflow reads `game.json`, creates
     the tag on the dispatched commit and opens the GitHub Release with notes.
   - Or a push of a tag that already exists: `release.yml` reacts to `v*` tags
     and opens (or refreshes) the release for that tag.
6. **Check GitHub Pages**: the “pages build and deployment” run must complete
   for the new commit; the game is served at
   <https://ykz2111.github.io/LDN19/>.
7. **Open (or update) a discussion** in the release category so the version has
   a place for notes and feedback.

## Release notes template

```md
## Play
[Open the London game](https://ykz2111.github.io/LDN19/)

## Highlights
- …

## Verification
- Node suites: … (count, failures)
- Browser verification: … (revision, views, result, or “not run this release”)
- Known limits: …

## Previous releases
- v0.1.0 — London 2019 — Thames & Canary Wharf (frozen)
```

## Version history

| Tag | Name | Commit | Published | State |
| --- | --- | --- | --- | --- |
| `v0.1.0` | London 2019 — Thames & Canary Wharf | `1f01c59` | 2026-12-29 | Frozen baseline |
| `1.0` | London 1.0 — Legible London UI, Street Realism & Expanded 2019 World | `30a19b3` | 2026-12-31 | Previous release |
| `v1.0.3` | Seasonal birds, aircraft geometry and dialogue captions | [Tagged commit](https://github.com/ykz2111/LDN19/commit/v1.0.3) | 2026-12-31 | Previous release |
| `v4.0.0` | London 4.0 — street exits, walk-in interiors and venue speakers | [Patch notes](releases/4.0.md) | 2026-12-31 | Previous release |
| `v1.5.0` | London 1.5 — outdoor precinct sun, shadows, bounce light and lanterns | [Patch notes](releases/1.5.md) | 2026-12-31 | GitHub Pages |

Patch notes for 1.5: [releases/1.5.md](releases/1.5.md). Patch notes for 4.0: [releases/4.0.md](releases/4.0.md).

### Version 1.5.0 verification

The local syntax sweep passed for 246 modules under `src/` and `tools/`.
`node --test tools/*.test.mjs` passed 164/164. `node tools/wharf.mjs` passed.
Browser verification and the remaining standalone workflow scripts were not
re-run for this release. Physical phones were not tested.

### Version 4.0.0 verification

The local syntax sweep passed for 246 modules under `src/` and `tools/`.
`node --test tools/*.test.mjs` passed 162/162. `node tools/wharf.mjs` passed.
Browser verification and the remaining standalone workflow scripts were not
re-run for this release. Physical phones were not tested. The venue album is
streamed from YouTube and is not bundled.

### Version 1.0.3 verification

The local syntax sweep, all 141 Node tests and all 12 standalone checks passed.
The audio audit checked 318 MP3s. Distribution permissions for 21 existing
Tube announcements remain unverified. This version adds no recordings.

Headless Chromium on macOS with Metal at 960 × 540 passed 109 checks. The
eight captures cover the Wembley Park landing, Olympic Way, a Tube platform
and both Jubilee and Metropolitan carriages. No console, page or network
errors occurred. One existing warning flags seven overlapping wall bounds.
Physical phones were not tested.

## Notes on the Pages host

- GitHub Pages serves the static game straight from the repository root of
  `main`; there is no build step. A new release points Pages at the new commit,
  which is what makes it the new GitHub Pages version.
- `tools/verify.mjs` opens the game with `?quickstart=1`, which skips the load
  screen’s spawn set-up with its default pick and starts at Wembley Park station
  exactly as before.
- The FreeMilk preview is a separate host with a 100 MB limit; a release note
  that mentions the FreeMilk preview should say whether it was published or
  gated by size.
