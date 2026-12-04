# FIN release preparation — December 4, 2026

Source baseline: b3f34ec7ebaa96b0c085d39c1e3e11f36cc7362e. No production ref or publication approval changed.

Both root and frontend npm lockfiles are absent in the baseline. Resolve them with the pinned Node/npm versions in a network-enabled environment, using:
```sh
node scripts/prepare-release-dependencies.mjs --resolve-locks --verify
```
Review and commit the actual resulting lockfiles, resolved dependency versions and tests. The script does not fabricate locks, enable publication, or deploy. The Netlify command now explicitly installs frontend dependencies from the frontend lockfile; root installation alone is insufficient.

Existing P4.10 gates remain intact. Before accepting the release, verify the data CDN and existing order endpoints, execute the actual staging React build, render the national route inventory and inspect browser results. Approve public URLs only from current source evidence plus rendered/editorial/order checks. Do not enable static production delivery until the existing production pilot restriction is resolved through real verification. The original website UI and commercial program order remain unchanged.