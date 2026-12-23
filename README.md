# Hugolify Admin

> This module is allowing the build of the config file for different Headless CMS for Hugo.

<img width="1280" height="640" alt="share-hugolify-admin" src="https://github.com/user-attachments/assets/2ca87df4-3fc9-47fd-870a-35bd7ce995e6" />

## CMS available

- CloudCannon: <https://cloudcannon.com/> `beta`
- Decap CMS: <https://decapcms.org/>
- Netlify CMS `deprecated`
- Pages CMS: <https://pagescms.org/>
- Static CMS: <https://staticjscms.netlify.app/> `deprecated`
- Sveltia CMS: <https://github.com/sveltia/sveltia-cms>
- Tina: <https://tina.io/> `beta`

## Install

Edit `config/_default/module.yaml` to install the `hugolify-admin` module. The `/v2` suffix is required, and it runs with `hugolify-theme/v2`:

```yml
imports:
  - path: github.com/hugolify/hugolify-admin/v2
```

E.g: Hugolify setting for a [blog](https://www.hugolify.io/tutorials/how-to-create-a-blog-with-hugo-and-decap-cms-using-hugolify/)

```yml
imports:
  - path: github.com/hugolify/hugolify-theme-posts-categories/v2
  - path: github.com/hugolify/hugolify-theme-posts/v2
  - path: github.com/hugolify/hugolify-theme/v2
  - path: github.com/hugolify/hugolify-theme-design-system
  - path: github.com/hugolify/hugolify-admin/v2
```

## Build Pages CMS and Cloudcannon config files

The scripts ship with this module, in the Hugo module cache: a Hugo module cannot add npm scripts, so add these to the project's `package.json`, they ask Hugo where the module is and run the script from there:

```json
"build:config:cloudcannon": "node \"$(hugo config mounts | grep -o '\"dir\": *\"[^\"]*hugolify-admin[^\"]*\"' | head -1 | cut -d'\"' -f4)/scripts/build-config-cloudcannon.js\"",
"build:config:pagescms": "node \"$(hugo config mounts | grep -o '\"dir\": *\"[^\"]*hugolify-admin[^\"]*\"' | head -1 | cut -d'\"' -f4)/scripts/build-config-pagescms.js\""
```

Then run the corresponding command, from the project root:

```bash
yarn build:config:cloudcannon
```

or

```bash
yarn build:config:pagescms
```

Each one builds the site, then copies `public/admin/config.yml` to `cloudcannon.config.yml` (and writes the archetypes) or to `.pages.yml`.

## Params

Edit `config/_default/params.yaml` to customize this module:

```yml
params:
  admin:
    cms: decapcms # All CMS available https://www.hugolify.io/docs/cms/admin/cms/
    config:
      id: false # set true to use ID for dir/name files and relation
    
    # Config
    branch: main # Branch to update 
    git: git-gateway # or gitlab, gitea…
    repo: # Repository like owner-name/repo-name (optional)

    i18n:
      default_locale: en # master lang for an i18n website
      locales: false # "[en,fr]" for an i18n website
      initial_locales: # Sveltia CMS: "default", "all" or "[en,fr]", locales a new entry starts with
      omit_default_locale_from_file_path: false # Sveltia and Pages CMS: true when the default language has no code, _index.md next to _index.fr.md

    # Media config
    media:
      media_folder: '/assets/images/uploads'
      public_folder: '/images/uploads'
      audio_max_file_size: 1000000 # 1Mo
      max_file_size: 700000 # 700ko
      pdf_max_file_size: 5000000 # 5Mo
      specific_filter: false # set true to add a selected filter by image
      video_max_file_size: 5000000 # 5Mo

      # Cloud asset config (optional), one service or a list of them
      cloud:
        name: # cloudinary or uploadcare, or a bucket: aws_s3, cloudflare_r2 (Sveltia CMS and Pages CMS)
        cloud_name: # for cloudinary
        api_key: # for cloudinary
        public_key: # for uploadcare
        tabs: # for uploadcare
        # A bucket takes the keys of Sveltia CMS (access_key_id, bucket, region or account_id,
        # public_url, prefix, default…) and `storage`, the Pages CMS connection ID
      providers: # for sveltia-cms

      # Conversion on upload (Sveltia CMS): HEIC photos from phones become WebP.
      # Add raster_image to convert every image, or set false to turn it off
      transformations:
        heic:
          width: 2560
          height: 2560

    nested:
      depth: 1 # 1 (default) keeps collections flat, 2 and up shows them as a folder tree

    # Auth
    auth:
      app_id: # The Client ID provided by Gitea/GitLab
      auth_type: # pkce for GitLab with app_id (Decap and Sveltia CMS)
      api_root: # API URL of your Gitea/GitLab instance
      auth_endpoint: # Auth endpoint of your Gitea/GitLab instance
      base_url: # Root URL of your Gitea/GitLab instance
      netlify_identity: true # Add Netlify identity

    preview: false
    publish_mode: simple # simple or editorial_workflow, preview or an object with Sveltia CMS
    skip_ci: true # for sveltia-cms: prefix commits with [skip ci], set false to deploy on each save

    # Blocks
    blocks:
      # All blocks available https://www.hugolify.io/docs/blocks/
      enable:
        - alert
        - cta
        - editorial
        - faq
        - figure
        - form
        - informations
        - images
        - latest
        - paragraph
        - quote
        - selected
        - title

    # Collections
    collections:
      # Collections (except config, indexes, menus and pages) are automatically added based on Hugo modules config, but you can hide a collection if needed.
      config:
        enable: true
        files: [banner, footer, credit, organization, schema, seo, llms, llms-full] # default, admin/datas/{name}.yml in this order
      indexes:
        enable: true
      menus:
        enable: true
        files: [nav-header-primary, nav-header-secondary, nav-footer-primary, nav-footer-secondary, nav-legal, nav-social] # default, admin/datas/{name}.yml in this order
      pages:
        enable: true

        # Override fields of collection fields
        fields:
          - is_page
          - draft
          - title_page
          - description
          - body

      posts:
        # Sort menu, and the field the list opens sorted by
        sortable_fields:
          - field: date
            default_sort: desc # asc (or true) or desc
          - title
        # Columns of the table view (Sveltia CMS, Static CMS, Pages CMS)
        summary_fields: [summary, date, draft]
        # Edit many entries at once in a table (Sveltia CMS): on by default, off under
        # editorial_workflow or preview. false, or the fields to show
        bulk_edit: [title, draft]

    # Collections order, by group (Sveltia CMS draws a divider between two groups)
    # Default: pages and indexes, then the other collections, then menus and config
    collection_groups:
      - heading: Content # read by CloudCannon only
        collections: [pages, indexes]
      - heading: Other
        collections: ['*'] # every enabled collection that no group names
      - heading: Settings
        collections: [menus, config]

    # Fields
    fields:
      # Override fields of hugolify fields
      hero:
        fields:
          - title
          - text_markdown
```

The look a block starts with is not configured here: it belongs to the theme,
under `params.blocks.{block}.ui`, so it stays out of the content and a change
to it reaches the blocks already written.

## Documentation

<https://www.hugolify.io/docs/cms/admin/>

## Sponsors

Hugolify is free and open source. If it saves you time or runs your sites, you can support its development on [GitHub Sponsors](https://github.com/sponsors/sebousan).

## Licensing

Hugolify is free for personal or commercial services (MIT license)
