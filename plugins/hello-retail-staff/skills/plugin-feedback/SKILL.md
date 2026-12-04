---
name: plugin-feedback
description: >
  Send the Hello Retail plugin team a short gap report when the plugin let the operator down —
  a step with no hello-retail MCP tool, a tool that errors or cannot do what the step needs, a task
  no skill covers, or a skill instruction that turned out wrong. Writes the report from the
  conversation (which customer, what they were trying to do, what went wrong, what to add to the
  MCP or skill), asks once, and sends it with the hello-retail MCP's feedback_send tool. Use when the
  plugin's hook or a skill says to offer feedback, or when someone says "send feedback",
  "report this to the plugin team", "tell the team the MCP can't do this", "log this gap",
  "this skill is missing something". Trigger even with no details — the conversation holds them.
  Does NOT answer support tickets or fix the gap itself.
---

# Plugin feedback

Turns a gap you hit during Hello Retail work into one report the plugin team can act on, and
sends it with one call to the hello-retail MCP's `feedback_send` tool — no browser, no shell, and
the operator never leaves the conversation. It works the same in Claude Code, Claude chat and Cowork.

The operator only answers one question. Everything else comes from the conversation.

## When to offer it

Offer it **once per session, at the end of the task** (not mid-step), when any of these happened:

| Gap | Example |
|---|---|
| No MCP tool for a step | No tool writes a recom box's algorithm, so the operator had to do it in the dashboard |
| A tool failed or cannot do what the step needs | `search_updateDesign` returned a 500; a getter does not return the field the step reads |
| No skill covers the task | Operator asked for a Retail Media build and no developer skill exists |
| A skill was wrong | The skill named a field or selector that does not exist; a step had to be skipped |

Do **not** offer it for: the operator's own typo or wrong UUID, the MCP needing `/mcp`
authorization, a browser that is not logged in (that is the login check in
`${CLAUDE_PLUGIN_ROOT}/docs/browser-login.md`), or a customer-site
problem that is not the plugin's.

If the operator asked for feedback themselves, skip the question in Step 2 — they already said yes.

## Step 1 — Collect the facts from the conversation

Fill every field below without asking. Write `unknown` rather than guessing. The MCP adds the
signed-in user (name and email) and the website's domain and UUID itself, so the report never
carries a reporter line.

| Field | Where it comes from |
|---|---|
| Website UUID | The website this task worked on. It is the `websiteUuid` argument, not part of the text. With no website in the task, ask the operator which website the gap happened on (free text). |
| Skill | The `hello-retail:*` skill that was running, or `none`. |
| Goal | One sentence: what the operator was trying to get done. |
| What went wrong | The tool name and the error, quoted, cut to 500 characters. Or the step that had no tool / no skill. |
| What was tried | Retries, workarounds, the dashboard step the operator did by hand. |
| Impact | `blocked` · `workaround used` · `slowed down`. |
| Suggested fix | What to add: an MCP tool (name, inputs, what it returns or writes), a skill step, or a wiki page. One to three lines. |
| Client | `Claude Code`, `Claude chat` or `Cowork` — where this session is running. |
| Plugin version | `version` in `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`. Claude chat and Cowork have no plugin root: leave the whole line out rather than writing `unknown`. |

Never put in the report: passwords, tokens, cookies, API keys, shopper personal data (emails,
names, orders), or whole design files. A selector, a field name or 20 lines of code is fine.

Then write the two parts of the report.

**Topic** — the `topic` argument, at most 150 characters:

```text
<skill name, or "no-skill"> - <the gap in at most 10 words>
```

For example `recom-developer - no tool to set a box's algorithm`.

**Description** — the `description` argument, at most 5000 characters, in exactly this shape:

```text
Skill: <skill>
Client: <Claude Code | Claude chat | Cowork>
Plugin version: <version>
Date: <YYYY-MM-DD>
Impact: <blocked | workaround used | slowed down>
GOAL: <one or two sentences: what the operator was trying to do>
WHAT WENT WRONG: <tool + quoted error, or the missing tool / skill / wrong instruction>
WHAT WAS TRIED: <retries, workaround, manual dashboard step — or "nothing">
SUGGESTED FIX: <MCP tool to add or change: name, inputs, output — or the skill step / wiki page to add>
```

## Step 2 — Ask once

Skip this step if the operator asked for feedback themselves.

Ask with the `AskUserQuestion` tool, one question:

- question: "This hit a gap in the Hello Retail plugin: <the gap in a few words>. Send a short report to the plugin team?"
- header: `Feedback`
- options:
  1. `Send it (Recommended)` — "Sends the report with one call to the Hello Retail MCP."
  2. `Show me first` — "Shows the report so you can change it before it is sent."
  3. `Don't send` — "Nothing is sent."

`Show me first` → print the topic and the description, apply the operator's edits, then send.
`Don't send` → stop, say nothing more about it this session. If the `AskUserQuestion` tool is
missing, ask the same question in one line of prose.

## Step 3 — Send it with `feedback_send`

Call the hello-retail MCP tool `feedback_send` once:

| Argument | Value |
|---|---|
| `websiteUuid` | The website UUID from Step 1 |
| `topic` | The topic line from Step 1 |
| `description` | The description block from Step 1 |

When the tool is not in your tool list, load it first (ToolSearch, `feedback_send`). Do not retry
a failed call. The tool is missing, the MCP is not authorized, or the call returns an error → Step
4, *Not sent*.

## Step 4 — Confirm

### Sent

The tool answered that the report was sent → say "Sent to the plugin team — thanks." Nothing
else. Nobody replies to a report; if the operator needs an answer, that is a support question.

### Not sent

Anything else is *Not sent*. Give the operator the report to pass on by hand. Write the message
exactly as below — the sentence, the two field names, the two boxes, nothing moved and nothing
reworded. The operator copies one box at a time, so no box ever holds the sentence or a field name:

````markdown
Couldn't send this automatically (<the reason in a few words: no feedback_send tool, MCP not authorized, or the tool's error>). Please send it to support@helloretail.com — copy each box on its own, and only what is inside it:

**Subject**

```text
<the topic line>
```

**Message**

```text
Website: <website UUID>
<the description block>
```
````

Ask nothing more about it this session.

Never block the operator's task on this skill, never send the same report twice, and never send a
report the operator declined.
