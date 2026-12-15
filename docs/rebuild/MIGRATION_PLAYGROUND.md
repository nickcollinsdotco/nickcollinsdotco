# Playground migration

From the repository root, run `node scripts/migrate/import/playground.mjs` after `npm ci` in `apps/site`. Use Node 24, FFmpeg on PATH and the private `MIGRATE_OUT` export. The importer overwrites the collection and its stills. Save later editorial changes separately before rerunning.

Of 171 rows, 11 were hidden, including all seven drafts. No retained image matched the 12 withheld project hashes. 22 items held for review. The 138 WebP stills total 31,911,630 bytes. Each has a maximum edge of 2,400 px. The importer checks the source hashes and uses the exported slug for the editor path. It links 86 rows to existing projects by unambiguous title or slug prefix.

The two MP4 links remain on Framer. The importer caches them privately and samples each at one second. The viewer only requests playback on a play action. Check the two exact media URLs in the header policy if the videos change.

The ten animated URLs are five original and preview pairs. Four eligible rows use posters only.

- `jabberwocky`
- `mbc-logo-animation`
- `kew-labs-gif`
- `the-entrepreneur-icons` uses frame 205 because the first is blank.

Each pair becomes `<id>.mp4` and `<id>-512.mp4` without audio in the private `playground-video` directory. The fifth pair belongs to a hidden row. No video files enter Git.

## Review

The page lists kept public items, featured first, then ascending order, with editor order breaking ties. The importer requires the private ID array in `MIGRATE_OUT/reviews/playground-holds.json`. To clear an item, remove its ID from that array and rerun. The importer retrieves its description from the private `playground-held-alt.json` alongside the list. Keep the notes and contact sheets private.
