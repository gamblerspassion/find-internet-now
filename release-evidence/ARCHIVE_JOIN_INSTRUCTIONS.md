# Find Internet Now — Complete National Website Archive

Download all nine files `FindInternetNow_FULL_NATIONAL_APPROVED_RESULTS_DESIGN_2026-11-17.tar.zst.part00` through `.part08` from this folder into the SAME local directory.

**Linux/macOS:**

```bash
cat FindInternetNow_FULL_NATIONAL_APPROVED_RESULTS_DESIGN_2026-11-17.tar.zst.part* > FindInternetNow_FULL_NATIONAL_APPROVED_RESULTS_DESIGN_2026-11-17.tar.zst
sha256sum FindInternetNow_FULL_NATIONAL_APPROVED_RESULTS_DESIGN_2026-11-17.tar.zst
# Compare the SHA-256 to SHA256.txt in this folder.
tar -I zstd -xf FindInternetNow_FULL_NATIONAL_APPROVED_RESULTS_DESIGN_2026-11-17.tar.zst
```

**Windows PowerShell:** download all parts, then use `cmd /c copy /b` with each part in numerical order or a binary joining tool; verify the resulting SHA-256 with `Get-FileHash` before extracting with 7-Zip.

The archive includes the ENTIRE Find Internet Now national source project and original data, not just results-page UI files. Use `README_FIRST.md` to understand source changes, data integrity and actual browser acceptance requirements. A small patch ZIP and the approved target images are also in this folder for inspection.

**Not production certified:** React dependencies and a compiled MapLibre browser run still require separate verification. Source tests pass; no production deployment was performed.
