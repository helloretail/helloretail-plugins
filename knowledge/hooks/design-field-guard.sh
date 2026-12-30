#!/usr/bin/env bash
# Blocks a design write that puts CSS into a markup field.
#   PreToolUse on pages_updateDesign / search_updateDesign / recoms_updateDesign.
#   Denies the call when a markup field it sends (templateHtml, resultTemplate, inputTemplate,
#   templateCode), or the newText of a search edit in RESULT_TEMPLATE / INPUT_TEMPLATE, contains
#   a <style> element. CSS belongs in the stylesheet field of the same
#   call (templateCss, resultStyles, templateStyles).
# Reads the hook JSON on stdin; prints hook JSON on stdout only when it denies.
set -euo pipefail

input=$(cat)

markup_fields='templateHtml|resultTemplate|inputTemplate|templateCode'

# Each markup field's JSON string value, escapes kept ("..." with \" and \\ inside).
values=$(printf '%s' "$input" |
  grep -oE "\"($markup_fields)\"[[:space:]]*:[[:space:]]*\"([^\"\\\\]|\\\\.)*\"" || true)

# Partial search edits: {"field": "RESULT_TEMPLATE", "oldText": "...", "newText": "..."}, any order.
str='"([^"\\]|\\.)*"'
member="[[:space:]]*${str}[[:space:]]*:[[:space:]]*($str|null)[[:space:]]*"
edits=$(printf '%s' "$input" | tr '\n' ' ' |
  grep -oE "\{$member(,$member)*\}" |
  grep -E '"field"[[:space:]]*:[[:space:]]*"(RESULT_TEMPLATE|INPUT_TEMPLATE)"' |
  grep -oE "\"newText\"[[:space:]]*:[[:space:]]*$str" || true)
values=$(printf '%s\n%s' "$values" "$edits" | sed '/^$/d')

[ -z "$values" ] && exit 0

# <style ...> or <style> - also JSON-escaped as <style. Not <styled-...> custom elements.
hits=$(printf '%s\n' "$values" |
  grep -iE '(<|\\u003c)style([^a-z0-9_-]|$)' |
  sed -E 's/^"([A-Za-z]+)".*/\1/' | sort -u | tr '\n' ' ' || true)

[ -z "$hits" ] && exit 0

reason="BLOCKED: a <style> element in the markup field ${hits% }. CSS goes ONLY in the design's stylesheet field - templateCss (Pages), resultStyles (Search), templateStyles (Recoms) - added in the section that already styles the element. Move the CSS there, remove the <style> block from the markup, show the operator the corrected diff labelled by field, and ask the Push gate again. If the <style> block was already in the design you read, say so and move it to the stylesheet field as part of this change. See docs/design-writes.md -> Each language in its own field."

printf '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"%s"}}\n' "$reason"
exit 0
