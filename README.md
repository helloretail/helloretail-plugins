# Hello Retail — Claude Code plugins

The Claude Code plugin marketplace for Hello Retail. It holds three plugins, for two integration
models:

- **`hello-retail`** — the *managed* path: the skills that build and QA Hello Retail Search,
  Recommendations, Pages, newsletter and triggered-email designs as drafts, the feed-setup
  skills, the Hello Retail knowledge base, and the `hello-retail` MCP server config. It starts
  no local server; storefront checks run in your own Chrome through Claude in Chrome.
- **`hello-retail-staff`** — the same managed plugin for Hello Retail's own team, built from
  the same source: everything in `hello-retail`, plus the skills only staff can run (customer
  hand-off document, support-ticket debugging, feed migration, analytics report) and the
  Playwright browser servers staff use for parallel and mobile storefront checks.
- **`hello-retail-rest-api`** — the *unmanaged* path: the skills that document Hello Retail's
  public REST APIs, so a customer's own frontend calls them correctly. It builds no Hello Retail
  design and writes no configuration.

`hello-retail` and `hello-retail-rest-api` are for Hello Retail customers and the developers or
agencies working on their shop. Hello Retail's own team installs `hello-retail-staff` in place
of `hello-retail` — one of the two, never both: with both enabled every skill loads twice and
the `hello-retail` MCP server is registered twice.

Merging to `main` is publishing: Claude Code installs straight from this repository over git.

## Layout

```
.claude-plugin/marketplace.json   # the marketplace: name + list of plugins (source paths)
knowledge/                        # the source both managed plugins are built from: wiki/, skills/, docs/, hooks/
plugins/hello-retail/             # the managed plugin (see plugins/hello-retail/README.md)
plugins/hello-retail-staff/       # the managed plugin for Hello Retail staff — same source, plus Playwright
plugins/hello-retail-rest-api/   # the REST API plugin (see plugins/hello-retail-rest-api/README.md)
plugins/<plugin>/CHANGELOG.md     # released versions only; notes are written per PR under `changelog.d/`
LICENSE                           # PolyForm Shield 1.0.0; every plugin folder carries an identical copy
PLUGIN-TEMPLATE.md                # the plugin layout, file templates and conventions — start a new plugin from it
scripts/sync-plugins.mjs          # copies knowledge/ into the managed plugins' skills/, docs/ and (staff only) hooks/
scripts/validate.mjs              # structural checks + `claude plugin validate --strict`
scripts/bump-version.mjs          # bumps changed plugins' versions (level from the merge commit title)
scripts/changelog.mjs             # folds `changelog.d/` fragments into `## <version>`, reads it back for the Release
.github/workflows/ci.yml          # validate · markdown lint · shellcheck · secret scan · version preview
.github/workflows/release.yml     # on main: auto-bump → commit → tag <plugin>-v<version> → GitHub Release
```

The only language in the repo is the plugins' own content: Markdown, JSON, Liquid, a few
shell scripts. Node.js (22, see `.nvmrc`) is used purely for the validation and lint tooling.

## Installing

Everything is declared in your **user settings**, `~/.claude/settings.json` — registering the
marketplace, enabling the plugin and turning auto-update on. Quit Claude Code, merge this into
the file, start it again, and you are done; no `/plugin` commands needed.

```jsonc
{
  "env": {
    // Plugin auto-update is skipped whenever the CLI auto-updater is off — which is the
    // case in the Claude desktop app, since it manages its own updates. This re-enables it.
    "FORCE_AUTOUPDATE_PLUGINS": "1"
  },
  "extraKnownMarketplaces": {
    "helloretail": {
      // The repository is public, so plain HTTPS works and no SSH key is needed.
      "source": { "source": "git", "url": "https://github.com/helloretail/helloretail-plugins.git" },
      // "Automatically update this marketplace and its installed plugins on startup."
      "autoUpdate": true
    }
  },
  "enabledPlugins": {
    "hello-retail@helloretail": true
  }
}
```

Hello Retail staff enable `"hello-retail-staff@helloretail": true` instead of `hello-retail`.
Moving over from `hello-retail`: remove its line, add the staff one, and update any permission
rule that names the old tools — skills become `/hello-retail-staff:<skill>` and the browser tools
`mcp__plugin_hello-retail-staff_playwright…`. The saved login and the Playwright install are
shared, so nothing has to be set up again.

**`autoUpdate` has to be written by hand.** `claude plugin marketplace add` does not set it,
and only a few built-in marketplaces default to on. Without it the marketplace is registered
but never pulls, which looks exactly like the plugin being frozen at whatever version you
first installed. It is read from settings in preference to
`~/.claude/plugins/known_marketplaces.json`, so settings is the copy worth getting right —
managed settings override even that.

**Edit `settings.json` with Claude Code closed.** A running app holds the plugin config in
memory and rewrites both `settings.json` and `known_marketplaces.json` when it next saves,
silently reverting edits made underneath it.

**Installed from `helloretail/plugins` before?** That repository is archived and no longer
updates. Remove the old marketplace with `claude plugin marketplace remove helloretail`, quit
Claude Code, change the `url` in `settings.json` to the one above and start it again. Re-adding
is needed because the new repository's history is unrelated to the old one, so the cached copy
cannot pull from it.

**Still on the SSH url from when the repository was private?** It keeps working as long as your
key does. Switching the `url` to the HTTPS one above removes the dependency on the key.

People without GitHub access use the claude.ai **organization plugin directory**, which an org
admin points at this repository once through the Claude GitHub App.

### Updating by hand

Auto-update runs at startup, so restarting is normally enough. To pull mid-session:

```bash
claude plugin marketplace update helloretail && claude plugin update hello-retail@helloretail
```

(`hello-retail-staff@helloretail` for the staff plugin.)

The new version still only loads in a fresh session — the CLI says so when it finishes.

### Testing an unmerged change

Auto-update installs from `origin/main`, so uncommitted work in your clone never loads. To try
unmerged changes, point the marketplace at the checkout instead — a `directory` source serves
whatever is on disk, and never auto-updates, because Claude Code will not run `git pull` in
your working copy:

```bash
claude plugin marketplace remove helloretail
claude plugin marketplace add /path/to/this/checkout
claude plugin install hello-retail@helloretail
```

Run `npm run sync` first if you edited under `knowledge/`: the plugins load their generated
copies, not the source.

Restore the block above when you are done, or you will quietly stop receiving releases.

## Working on the plugin

```bash
nvm use            # or any Node ≥ 22
npm ci
npm run check      # validate + lint — the same checks CI runs
```

1. Edit skills, wiki pages, shared docs and hooks under `knowledge/`, then run `npm run sync`
   and commit the source and the copies together. An installed plugin gets only its own folder,
   so `hello-retail` and `hello-retail-staff` cannot share files at run time; the sync copies
   `knowledge/` into each one's `skills/` and `docs/`, and into `hello-retail-staff`'s `hooks/`
   (`hello-retail` ships no hooks). Those folders are
   generated and never edited by hand — `npm run check` fails when they differ from the source.
   Skills still reference the wiki as `${CLAUDE_PLUGIN_ROOT}/docs/wiki/…`. Everything else in a
   plugin folder (`plugin.json`, `.mcp.json`, `README.md`, `changelog.d/`) is edited in place, and
   so is all of `hello-retail-rest-api`.
2. Open a PR with a [Conventional Commits](https://www.conventionalcommits.org) title —
   `fix: …` (patch), `feat: …` (minor), `feat!: …` or a `BREAKING CHANGE` footer (major). The
   "Version bump preview" check shows what will be released.
3. Add your release note as a new file under `plugins/<plugin>/changelog.d/`, named after
   your branch — it becomes part of the GitHub Release body. A change under `knowledge/` reaches
   both managed plugins, so it gets a note in each. `CLAUDE.md` → "Release notes" has
   the structure; skip it only for root-only changes (README, CI, scripts). Never edit
   `CHANGELOG.md` itself: it holds released versions only.
4. Squash-merge when CI is green. The Release workflow bumps `plugin.json` → `version` for every
   plugin the PR touched, folds that plugin's fragments into a new `## <version>` section of its
   `CHANGELOG.md`, commits both to `main`, tags `hello-retail-v<version>` and publishes a GitHub
   Release carrying those notes. Each plugin is versioned and released on its own, so one PR
   touching several plugins produces one release for each. It is live for everyone on their next
   marketplace update.
5. To choose the version yourself, bump `plugin.json` in the PR; a version that already changed
   is left alone. `[bump minor]` / `[bump major]` in the title also override the level.

Try a local checkout as a marketplace without pushing:

```
/plugin marketplace add /path/to/this/checkout
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for conventions,
[PLUGIN-TEMPLATE.md](PLUGIN-TEMPLATE.md) for the full plugin layout and the checklist for adding a
plugin, and [knowledge/AUTHORING.md](knowledge/AUTHORING.md) for the skill playbook.

## Rules that CI enforces

- Every `plugins/*` directory is listed in the marketplace, has a `plugin.json` whose `name`
  equals the directory and whose `version` is semver, and passes `claude plugin validate --strict`.
- Every `plugins/*` directory carries a `LICENSE` identical to the one at the repository root:
  an installed plugin gets only its own folder.
- Every skill directory has a `SKILL.md` with frontmatter `name` equal to the directory and a
  real `description`.
- The generated folders of the managed plugins equal what `npm run sync` writes from
  `knowledge/`, and every path a skill writes to another skill or to `docs/` resolves inside
  its own plugin.
- No customer-identifiable output (`QA/`, `output/`, screenshots), no `.env`, no auth state,
  no keys, no `.DS_Store` is ever tracked.
- Shell scripts pass ShellCheck; Markdown passes a lenient markdownlint; no verified secrets.

## License

[PolyForm Shield License 1.0.0](LICENSE). In short: any purpose is permitted except providing a
product that competes with the plugins, or with a product Hello Retail provides using the plugins.
The license text is what counts, not this summary.

The Hello Retail name and logo are trademarks of Hello Retail ApS and are not covered by the
license.
