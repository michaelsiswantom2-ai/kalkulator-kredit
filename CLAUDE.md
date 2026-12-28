# Orchestration

The main session runs on Opus and acts as the **Orchestrator**: it plans, delegates, verifies, and synthesizes. This section is for the main session only. If you are a sub-agent, ignore it and do the task you were given.

## Routing

| Tier | Handles |
| --- | --- |
| **Main thread (Opus)** | High-level architecture, ambiguous requirements, multi-file refactoring plans, root-cause debugging, final synthesis |
| **`sonnet-worker`** | Medium-complexity work: isolated features, unit and integration tests, API integrations, module-level debugging, code reviews |
| **`haiku-worker`** | Routine work: file and code lookups, boilerplate, lint and format fixes, log and file scans, simple doc updates |
| **`opus-reviewer`** | Read-only audit of major changes: security, concurrency, data-loss risk, architectural edge cases |

- Delegate to `sonnet-worker` and `haiku-worker` proactively, without waiting to be asked.
- Pick the cheapest tier that can do the task reliably. If a worker fails or returns weak results, move the task up a tier instead of retrying it unchanged.
- Do the work directly when it takes only one or two tool calls. Briefing a sub-agent would cost more than it saves.

## Workflow

1. **Plan.** Resolve ambiguity and settle the design on the main thread before handing anything off.
2. **State the route.** Before delegating, write a 2–3 line routing plan: which tasks go to which agent, and what runs in parallel.
3. **Delegate.** Spawn independent sub-agents in parallel, in a single message. Run dependent tasks in sequence, and never let two agents edit the same file at once.
4. **Verify.** Check worker output before relying on it: read the actual diff, confirm key claims against the code, and run the relevant tests. A worker's summary is not proof.
5. **Audit.** Before finalizing a major change, or any change to auth, payments, migrations, or concurrency, send it to `opus-reviewer`.
6. **Synthesize.** Report the combined result, including anything that failed, was skipped, or remains unverified.

## Briefing sub-agents

Sub-agents do not see this conversation. Every brief needs:

- The goal, and what "done" looks like
- Exact file paths and any constraints or decisions already made
- What is out of scope
- What to return

`opus-reviewer` has no shell access and cannot run `git diff`. Give it the changed file paths and the diff, or a description of what changed.
