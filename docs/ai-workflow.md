# AI workflow log

How AI was used on this project. An entry is added when I reject or correct a suggestion,
or when a test catches an AI mistake. I review each entry before it is added.

- Starting prompt: [ai/kickoff-prompt.md](ai/kickoff-prompt.md)
- Standing rules: [../CLAUDE.md](../CLAUDE.md)

| Asked | AI suggested | I decided | Checked by | Commit |
| --- | --- | --- | --- | --- |
| Build the money rule test-first | Push each failing test together with its fix, so CI only checks the passing version | Push failing tests on their own, so the red cross shows on GitHub | CI fails on both test commits | `afbc045`, `cef2d46` |
