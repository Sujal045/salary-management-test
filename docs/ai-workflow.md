# AI workflow log

How AI was used on this project. An entry is added when I reject or correct a suggestion,
or when a test catches an AI mistake. I review each entry before it is added.

- Starting prompt: [ai/kickoff-prompt.md](ai/kickoff-prompt.md)
- Standing rules: [../CLAUDE.md](../CLAUDE.md)

| Asked | AI suggested | I decided | Checked by | Commit |
| --- | --- | --- | --- | --- |
| Build the money rule test-first | Push each failing test together with its fix, so CI only checks the passing version | Push failing tests on their own, so the red cross shows on GitHub | CI fails on both test commits | `afbc045`, `cef2d46` |
| Build currency conversion test-first | Seven test cases that did not prove the conversion was exact | I kept the two replacement cases, which fail when the conversion is wrong, because a test that passes on broken code proves nothing. | Swapping in floating-point code: all seven passed, then the two new cases failed | `f41ed2d` |
| Build the salary change rules | Built the agreed rule (not before the latest record), then warned that a planned raise blocks earlier changes and suggested comparing with the salary in effect today | Use that comparison. Also limit dates to 12 months ahead, allow one salary per date, and warn about planned raises without blocking | Tests for April with June planned, June applying on its date, 2206 refused, and exactly 12 months accepted | `1432bf2`, `d3f7f97`, `e03a537` |
