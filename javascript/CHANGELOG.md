# Changelog

## 1.0.0

- Initial TypeScript-first release with zero runtime third-party dependencies.
- Dual ESM + CommonJS build, full `.d.ts` declarations, tree-shakeable `./rules` export, and browser-safe `./browser` core export.
- Customizable default `oops` alias/CLI (`oops`, `oops-firstuse`) with `OOPS_*` environment support.
- Faithful Ratcliff-Obershelp `SequenceMatcher` and `getCloseMatches` implementation for 1:1 parity with Python `difflib`.
- Full parity across 178 rules (including ROS/ROS 2 & Terraform), 6 shells, output readers, and async/sync corrector APIs.
