---
name: void-llm-cost-discipline
description: Control application LLM costs using observed quality, latency and usage. Apply when designing or reviewing API calls; Anthropic mechanics require claude-api. Native agent model choice belongs to void-orchestrate.
compatibility: Anthropic API work requires the external claude-api skill and its references; this declaration neither installs it nor verifies its presence.
metadata:
  anthropic-dependency: anthropics/skills
  anthropic-skill: claude-api
  anthropic-source: https://github.com/anthropics/skills/tree/main/skills/claude-api
---

# llm-cost-discipline

Apply to application LLM APIs. `void-orchestrate` owns native agent model selection.
Keep the project's provider and hosting choices; this policy authorizes no migration.
For Anthropic mechanics, load `claude-api` and the references needed for the task.
If unavailable, report it and pause only work that depends on that Anthropic dependency.
For every provider, verify current models, prices, fields and limits in its official
sources for the project's actual platform and SDK version. Do not copy Claude rules across providers.

1. Choose models against the required quality, latency and cost per completed task.
   Compare representative inputs when evidence is missing; label estimates and unknowns.
2. Bound output, elapsed time and total attempts using the provider's actual controls.
   Count SDK retries and application loops together; `void-async-safety` owns retry safety.
3. Evaluate caching and deferred processing against repetition, privacy and deadlines.
   Check the provider's isolation, retention and availability before enabling either.
4. Choose streaming from latency and timeout needs, including software consumers.
5. Define failure behavior for refusals, truncation, timeouts and unavailable service.
   Do not add a fallback model or router unless the application needs one.
6. Record available token, latency, model and cache signals through `void-observability`.
   Exclude prompts, responses and secrets; `void-security` owns data and trust boundaries.

Review these choices at the call site. No installed hook enforces LLM cost policy.
See `.source` for provenance; the external skill's presence is not checked automatically.
