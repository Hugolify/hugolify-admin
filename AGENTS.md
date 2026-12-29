# hugolify-admin — Guide for AI Assistants

## What this project is

`hugolify-admin` is a **Hugo module** that generates CMS admin configuration files (YAML/JS/JSON) for multiple headless CMS platforms. It provides a unified abstraction layer over 7 CMS systems so a single Hugo-based site can switch CMS by changing one parameter.

It is **not a web app** — it produces configuration files consumed by CMS frontends.

## Tech stack

- **Hugo** static site generator (Go templates, `.yml` / `.html` / `.js` templates)
- **Go module** (`go.mod`): `github.com/hugolify/hugolify-admin`
- **No npm build pipeline** — Hugo handles everything
- **Output formats**: `admin_config_yml` (YAML), `admin_config_js` (JS for Tina), `admin_archetypes_json` (JSON)

## Project structure

```
hugolify-admin/
├── content/admin/config.md          # Entry point: triggers config generation
├── layouts/
│   ├── admin/
│   │   ├── single.yml               # Routes to CMS-specific YAML config partial
│   │   ├── single.js                # Routes to CMS-specific JS config partial (TinaCMS)
│   │   └── single.archetypes.json   # Generates archetypes JSON
│   └── _partials/admin/
│       ├── cms/                     # CMS-specific config generators
│       │   ├── decapcms/config.yml  # Decap CMS root config
│       │   ├── sveltiacms/config.yml
│       │   ├── cloudcannon/config.yml
│       │   ├── pagescms/config.yml
│       │   ├── staticcms/config.yml
│       │   ├── netlifycms/config.yml
│       │   └── tinacms/
│       ├── collections/             # Collection type definitions
│       ├── blocks/                  # Block type definitions
│       │   ├── types/               # One file per block type
│       │   └── fields/              # Block-specific field groups
│       ├── fields/                  # Reusable field definitions (200+ files)
│       ├── widgets/                 # Widget implementations (one .js per widget)
│       │   └── icon/                # The icon widget's helpers: catalog, known sets, script tags
│       ├── datas/                   # Data structure configs (nav, footer, SEO…)
│       ├── func/                    # Hugo template utility functions
│       └── archetypes/              # Archetype generation
├── assets/admin/widgets/icon/       # The icon widget's client JS and CSS, published with a fingerprint
├── i18n/                            # 20 language files (en.yml, fr.yml…)
├── static/admin/                    # CSS, logos, email templates
└── hugo.yaml                        # Module mounts + all default params
```

## Core architecture pattern

### Build flow
```
content/admin/config.md
  → layouts/admin/single.yml
    → _partials/admin/cms/{cms}/config.yml
      → _partials/admin/collections/index.yml
        → _partials/admin/fields/{field}.yml
          → _partials/admin/widgets/{widget}.js
```

### Field system
Each field is a `.yml` partial that calls a widget partial:

```
# layouts/_partials/admin/fields/body.yml
{{- $args := dict
  "label" (i18n "admin.fields.body.label")
  "name"  "body"
  -}}
{{ partial "admin/widgets/markdown.js" $args }}
```

### Widget system
Each widget `.js` partial handles all CMS variants via `if/else if` on `site.Params.admin.cms`:
- CloudCannon → JS object
- Pages CMS → JS object
- Tina CMS → JS object with `name` field
- Decap/Netlify/Static/Sveltia CMS → JS object

Example pattern from `widgets/string.js`:
```go
{{- $cms := site.Params.admin.cms }}
{{ if eq $cms "cloudcannon" }}
  ...CloudCannon syntax...
{{ else if eq $cms "pagescms" }}
  ...Pages CMS syntax...
{{ else if eq $cms "tinacms" }}
  ...Tina CMS syntax...
{{ else }}
  ...YAML for Decap/Netlify/Static/Sveltia...
{{ end }}
```

### i18n
All user-facing labels come from `i18n/` files. Keys follow the pattern:
- `admin.fields.{field}.label`
- `admin.fields.{field}.hint`
- `admin.blocks.{block}.label`
- `admin.collections.{collection}.label`

Write apostrophes as `’`, never `'`: templates print i18n strings inside single quotes (`label: '{{ $label }}'`), so a straight one ends the string. `func/CurlyApostrophes.html` curls them as a safety net (for a site overriding a key too) wherever generated text is parsed: `RemarshalYaml`, `ConvertJSObjectToJson` and the Tina config. Send any new YAML output through `RemarshalYaml` rather than `transform.Remarshal`.

## CMS supported

| CMS | Status | Config file |
|-----|--------|-------------|
| Decap CMS | Active | `cms/decapcms/config.yml` |
| Sveltia CMS | Active | `cms/sveltiacms/config.yml` |
| Pages CMS | Active | `cms/pagescms/config.yml` |
| CloudCannon | Beta | `cms/cloudcannon/config.yml` |
| Tina | Beta | `cms/tinacms/` |
| Netlify CMS | Deprecated | `cms/netlifycms/config.yml` |
| Static CMS | Deprecated | `cms/staticcms/config.yml` |

## Key configuration (`hugo.yaml` / `params.yaml`)

The active CMS is set in params:
```yaml
params:
  admin:
    cms: decapcms   # or sveltiacms, pagescms, cloudcannon, tinacms…
```

Other important params: `branch`, `git`, `repo`, `media.*`, `auth.*`, `blocks.enable`, `collections.*`, `fields.*`

## How to add things

### New field
1. Create `layouts/_partials/admin/fields/{field-name}.yml`
2. Build a `$args` dict with `label` (from i18n) and `name`
3. Call the appropriate widget partial
4. Add i18n keys in `i18n/en.yml` (and other languages)

### New widget
1. Create `layouts/_partials/admin/widgets/{widget-name}.js`
2. Add a branch for each CMS in the `if/else if` chain
3. Document accepted params in a comment at the top (see `string.js` for reference)

### New custom widget
A widget the CMS doesn't ship, written in JS for Decap and Sveltia CMS (`icon`), or for one of them when the other has a native option (`select_toggle`, Decap CMS only: Sveltia CMS turns its `toggle` into the `condition` of the sibling fields, in `cms/sveltiacms/collection/conditions.html`, and CloudCannon into their `hidden_if`, in `cms/cloudcannon/fields/conditions.html`). Its files all carry its name, so nothing new appears at the top of `_partials/admin/`:
1. The config: `widgets/{name}.js`, or a branch of an existing widget (`select.js` writes `select_toggle` when a field has `toggle`). Other CMS get a built-in widget instead, so the front matter keeps one shape
2. One component per CMS: `cms/{cms}/widgets/{name}.js`, listed in `cms/{cms}/widgets.js`
3. Only when the widget needs more (`icon` does, `select_toggle` doesn't):
   - build-side helpers in `widgets/{name}/` (`icon`: `catalog.html`, `sets.html`)
   - client code the CMS share, and styles, as plain JS and CSS in `assets/admin/widgets/{name}/`, published with a fingerprint under `/admin/widgets/{name}/`
   - their tags in `widgets/{name}/scripts.html`, included by `cms/{cms}/custom.html` before the widgets, which read them

### New block type
1. Create `layouts/_partials/admin/blocks/types/{block-name}.yml`
2. Optionally add block-specific fields in `blocks/fields/`
3. Add the block to `hugo.yaml` under `params.admin.blocks.enable`
4. Add i18n keys: `admin.blocks.{block}.label`

### New collection
1. Create `layouts/_partials/admin/collections/{collection-name}.yml`
2. Register it in the collections index
3. Add i18n keys: `admin.collections.{collection}.label`

### New CMS support
1. Create `layouts/_partials/admin/cms/{cms-name}/config.yml`
2. Add branches in all widget `.js` files
3. Register the CMS name as a valid value for `params.admin.cms`

## Development notes

- This module is imported by Hugo sites — it is **not run standalone**
- Test changes by using the module in a full Hugo site (`hugo server`)
- Templates use `.yml` extension but are Go templates processed by Hugo
- Widget partials use the `.js` extension: they produce text, not actual JS files. The real JS and CSS files are under `assets/admin/`
- `transform.Remarshal "yaml"` is used to clean/normalize YAML output
- The `func/` partials handle cross-cutting concerns like `GetFields`, `GetOptions`, `GetTinaName`, `GetCloudcannonInputsAndStructures`
- A collection option has one name for every CMS (`create`, `sortable_fields`, `summary_fields`…). `collections/config/{option}.yml` hands it to `cms/{cms}/collection/config/{option}.yml`, which writes it the way that CMS reads it, or not at all when it has no equivalent. `func/GetViewFields.html` normalises the list options, and Pages CMS gathers them under `view` in its own `view.yml`
- CloudCannon output goes through `func/ConvertJSObjectToJson.html`, a regex converter to JSON, wherever a field or a file is read back (the *config* collection, the structures). Write what both YAML and that converter read: quoted keys (`'paragraph-list': {`, a bare key stops at a hyphen) and list items in braces (`[{ key: title }]`, as `[key: title]` is a map only in YAML)
- A CloudCannon list or object points at a structure named after the field and a hash of its sub-fields (`func/GetCloudcannonStructureName.html`), so two fields of one name with different sub-fields (the `ui` of each block, the `links` of a menu and their sublinks) get one each, and fields alike share one. `fields/_range.yml` notes in `hugo.Store` the structure each input points at, and `cms/cloudcannon/fields/arrays-and-objects.js` writes the fields of the collections and the blocks first, then, pass after pass, the ones still missing: those of the data files (*config*, *menus*) and of the nested fields (carousel › params)
- A per-collection partial is called with `partial`, or `partialCached` with the collection as variant key: the context is not part of the cache key, so without one every collection gets the output of the first
- The root config of a CMS keeps its languages and its media in `cms/{cms}/i18n.yml` and `cms/{cms}/media.yml`; Netlify and Static CMS read those of Decap. The languages come from `func/GetLocales.html`, which reads `admin.i18n.locales` as a string (`"[en,fr]"`) or a list, and keeps `default_locale` only when it is listed
- Pages CMS (v3) rejects any key it does not know on a content entry, a field or a block type; only `options` takes free keys. Its output drops what the shared definitions write for Decap: `label_singular`, and the `type` and `required` of a block type, a variant of its block field rather than a field (`cms/pagescms/collection/`: `convert.yml`, `entry.html`, `fields.html`). A collection of data files (*config*, *menus*) becomes a group
- Pages CMS writes each block type once, under the root `components`, and every block field refers to it (`{ name: hero, component: hero }`): `collection/component.html` names it after the block type, reuses it for the same definition (hash of its JSON) and numbers a differing one (`hero-2`); `cms/pagescms/components.yml` writes them after the collections. Copied into each collection, the `blocks` field made the config 0.9 MB for 8 collections, 5 MB for 30, and hosted Pages CMS stores the parsed config in one Cloudflare D1 row of 2 MB at most
- Sveltia CMS writes each list of variable types (the block types) once, under the root `fieldsets`, and every field offering it includes it (`types: [{ include: blocks }]`), which needs Sveltia CMS 5.11 or later: `cms/sveltiacms/collection/fields.html` names the fieldset after its field and numbers a differing list (`blocks-2`), `cms/sveltiacms/fieldsets.yml` writes them after the collections. Copied into each collection and index file, the block types made over 90 % of the config: 3.4 MB for 10 collections, 8.1 MB for 19, down to 0.4 and 0.66 MB. The hero, the same object in every collection and index file, keeps its own options and includes its subfields the same way (`fields: [{ include: hero }]`), only at the first level of an entry (`$shared` in `fields.html`, the `entries`/`entry` flags): 40 % of what the collections still held, the config of lawyerify-template went from 408 to 332 KB. Components and fieldsets get their names from the same `func/ShareDefinition.html`. Sveltia CMS checks a fieldset's items as fields, so each block type logs a warning about its `description`, which it still shows in the Add menu
- `fields/seo.yml` writes an Object field everywhere; `cms/sveltiacms/collection/fields.html` finds it by its name and `seo.html` rebuilds it as a SEO field, same front matter. Sveltia CMS reads an item without `widget` in it as one of its properties, so the title and the description lose theirs (and get a `length`), while the image keeps it as an ordinary field. The group loses `required: false`: Sveltia CMS would hide it behind an Add checkbox, and with it the length bars
- The fields of each entry (a folder collection, its index file, a file) are split into groups, which Sveltia CMS shows as tabs, its `field_groups` (5.12 or later). The groups are the same for every CMS: `admin.field_groups` lists them, `admin.collections.{collection}.field_groups` replaces the list for one collection (`false`: none there), `func/GetFieldGroups.html` splits the fields of an entry after it, and the converter of a CMS that has groups writes them its way, today only `cms/sveltiacms/collection/fields.html`. That converter gets the key of the collection from `func/RemarshalCollections.html`, since the name written in the config can differ (`posts_categories` is written as `categories`). A group takes fields by their front matter key (`noIndex`, not `no_index`), with `taxonomies: true` every field that fills a taxonomy (`isset site.Taxonomies`, the test of `func/GetFieldsCollection.html`), so the relations of a module need no name, and with `others: true` every field the other groups leave; without `others`, the first group takes them. A group holding fewer fields than its `min_fields` gives them to the group taking the others, in their place: a tab is not worth a click for one or two fields. Default: Content (`others`: id, draft, date, then the title down to the blocks, and `weight`), Relations (`taxonomies: true`, `min_fields: 3`), SEO (`seo`, `slug`, `noIndex`); a group without fields, such as Relations for a page, is left out. Sveltia CMS saves the fields group after group, a group in the order of the list of fields of the entry, and the default groups follow that order: only the taxonomies written before a content field, and an `id` or a `weight` written before the content, move, once per entry, at its first save (`body` is not a front matter key); Hugo reads the keys in any order. A group left without fields is left out, and an entry left with a single group keeps its plain `fields`, as the data files do. Labels come from `admin.field_groups.{name}.label`. `field_groups: false` gives the config of before, for a site pinning a Sveltia CMS older than 5.12, which refuses a collection without `fields`. Pages CMS has no groups (hunvreus/pagescms#175, closed on 2026-12-01: its maintainer would rather have collapsible groups or vertical tabs); if it gets them, call `GetFieldGroups.html` from `cms/pagescms/` and write its syntax there
- The fields of each block type, and of the items of a List field within one (pushes), are split the same way after `admin.blocks.field_groups` (`GetFieldGroups.html` with `block: true`), which Sveltia CMS takes from 5.24 on (older releases refuse a fieldset type without `fields`; `false` turns them off). Default: Content (`others`), then the `ui` object alone, so a list without `ui` keeps its plain fields and the keys keep their order. Object fields within a block (heading, ui, author…) are never split: the `types`/`block` flags of `cms/sveltiacms/collection/fields.html` tell a variable type and a list within one from the rest. A folded field shows unfolded (`collapsed: false`, Sveltia CMS only) in a tab holding it alone as an object (`ui`, the heading of title and search) or in a tab of its own name (the seo field in the SEO tab of an entry), both in `cms/sveltiacms/collection/field_groups.html`, which the groups of entries, blocks and the hero all go through. A type with groups still goes to the fieldset: Sveltia CMS turns the groups of an included type back into its `fields` before checking it. The hero, built like a block, is split after `admin.fields.hero.field_groups` (`GetFieldGroups.html` with `field: hero`, next to `admin.fields.hero.fields` that `GetFields.html` reads), same default, each group including a fieldset of its own (`hero` for the content, `hero-ui` for the `ui`): `field_groups: [{ name: content, fields: [{ include: hero }] }, { name: ui, fields: [{ include: hero-ui }] }]`; without groups it keeps `fields: [{ include: hero }]`
- `view_filters` items take `label`, `field` and `pattern` (whose type is kept: `pattern: false` matches a boolean, so test it with `isset`, not `with`). Sveltia CMS (5.22+) also takes a `field` alone, the editor then picking among the values the entries have, label optional; Decap, Netlify and Static CMS need a label and a pattern, so their partials leave such a filter out. `func/GetViewFilters.html` gives the list of a collection: `admin.collections.{collection}.view_filters`, else the default `admin.view_filters` (`false`: none). Its default item `taxonomies: true` is written as is by the Sveltia partial and turned by `cms/sveltiacms/collection/fields.html`, which knows the fields, into a field filter on each field filling a taxonomy (`isset site.Taxonomies`), only for the types Sveltia CMS can filter (relation, select, string, boolean, list without subfields), skipping a field the list already filters without a pattern; a collection left without filters loses the option. Sveltia CMS 5.21 and older refuse a filter without a label: a site pinning one sets `view_filters: false`
- Pages CMS rich-text fields set `options.preserve: [hugo-shortcodes]`, so its visual editor keeps the shortcodes as written (`widgets/markdown.js`). The shortcodes a field offers (`editor_components`, as Decap reads it) become its `options.snippets`, inserted under `/` (`cms/pagescms/snippets.html`): same list, labels and fields as the Decap editor components, arguments left empty, on one line as Decap's `toBlock` writes them. A newline in a generated value comes out as a literal `\n` after the final remarshal, so keep generated values on one line
- Sveltia CMS groups the items of the rich text toolbar into menus (`toolbar_menus`, 5.13 or later): `cms/sveltiacms/toolbar_menus.yml` writes `admin.shortcodes.menus` once, under the root `field_defaults.richtext`, so every RichText and Markdown field gets them. Default: *Media* (`figure` and the embeds) and *Formatting* (the shortcodes that set off a passage); `blank_link` and `button` stay under Insert, and the built-in `image` is not offered (next note). Sveltia CMS logs a warning for every RichText field of the config when a menu names a component that is not registered, so a menu keeps only the built-in items and the shortcodes of `func/GetShortcodes.html`, the list `cms/decapcms/shortcodes.js` registers; a name that is neither gets a build warning, and a menu left with fewer than 2 items is not written, its items staying under Insert. Menus that come from the field defaults do not warn in a field offering none of their items, which hides them. Labels come from `admin.shortcodes.menus.{name}.label`. Sveltia CMS 5.12 ignores the option, with a warning in the browser console
- `editor_components: true`, the default of `body`, writes `code-block` and the enabled shortcodes (`func/GetShortcodes.html`) for a CMS that registers them (`cms/{cms}/shortcodes.js`), sorted by label, the order Decap CMS gives its menu when the option is left out. The CMS's own `image` is left out: the `figure` shortcode inserts images, with a legend and a credit, and Sveltia CMS saves a captioned image as a one-line HTML `<figure>`, which Hugo drops unless `markup.goldmark.renderer.unsafe` is set. Pages CMS and Tina CMS already have no image in their editor (`media: false`). Without the component, a Markdown image already in a body shows in Sveltia CMS as a `!` followed by a link, and is written back unchanged when the field is edited. A site lists the components, `image` among them, to get it back
- `func/RemarshalCollections.html` writes the collections of every YAML config, one remarshal per collection, and names no CMS: each config passes its options (`key`, `dividers`, `groups`, `store`), and a CMS that does not take a collection as Decap writes it (Pages CMS, Sveltia CMS) converts each collection in `cms/{cms}/collection/convert.yml`, which receives the flow text (`item`) and the `store`, a Scratch for what the collections share
- `func/GetCollectionPath.html` gives the `path` and `slug` templates of a collection, as Decap reads them: its params, else the defaults of the collections whose module declares none (*events*, *jobs*, *projects*, *casestudies*, *services*), else `{{slug}}/_index` and `{{slug}}`. Every CMS converts them from there. Call the `collections/config/` partials with the collection name, never with a template: given a template, they could not read the params of the collection, so a site could not override them
- `func/GetCollections.html` decides which collections a CMS config lists, and in which order (`params.admin.collection_groups`). Range over it rather than over `site.Params.admin.collections`, a map that Go templates always walk in alphabetical order. The `heading` of a group is read by CloudCannon, and by Sveltia CMS 5.25+ (`groups: true` of `RemarshalCollections.html`): a group with a heading goes under the root `collection_groups`, `{ name, label, collections }`, its collections indented under it, the name made from the heading (`anchorize`, numbered when taken). Sveltia CMS lists the collections outside any group first, then the groups, so a group without heading joins the section before it after a divider, at the top before the first heading. Sveltia CMS 5.24 and older ignore `collection_groups`, and with it the collections it holds: the relations to them are config errors, so a site pinning one leaves out the headings. Without headings, the default, the config is the same as before
- The look a block starts with is **not** configured here: it lives in the theme, under `params.blocks.{block}.ui`, resolved by `func/GetBlockUI.html` of `hugolify-theme`. This module deliberately writes no `default` for those fields — a CMS default is saved to the front matter of every entry, a theme default is not
