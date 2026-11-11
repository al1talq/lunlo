# Contributing to Lunlo

Start with [the README](README.md), the relevant specification, and an existing issue. This foundation is documentation-only; implementation starts through the roadmap issues.

## Workflow

1. Choose a ready issue and check dependencies.
2. Create a short-lived branch, such as `docs/clarify-preparation` or, once implementation starts, `feat/workspace-preparation`.
3. Make one coherent change and update related documentation.
4. Run checks appropriate to the affected platform; report checks you could not run.
5. Open a focused pull request linking the issue, with concrete behavior and verification evidence.
6. Squash merge and delete the merged branch. Keep `main` usable.

For docs-only changes, inspect rendering, relative links, and agreement with product decisions. No application build exists yet; do not add a placeholder passing workflow or claim an app test ran.

## Review expectations

Separate planned capabilities from working behavior. Do not include credentials, private study content, device paths, or recordings in examples, logs, issues, or screenshots. Use synthetic data. No open-source license has been selected; do not add one without the owner's decision.

Use pull requests as the default workflow. Do not require a second reviewer for solo work. Branch protection has not been configured as part of this foundation: support for private repositories depends on the account plan. Track enforcement in the [repository issues](https://github.com/al1talq/lunlo/issues) rather than describing a convention as an enforced restriction. See [GitHub's protected branch documentation](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches).
