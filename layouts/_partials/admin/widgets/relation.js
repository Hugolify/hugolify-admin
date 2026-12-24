{{/* 
  Partial to generate a relation widget
  
  - collection (string)
  - display_fields (array)
  - filters (array)
  - hidden (boolean)
  - hint (string)
  - i18n (boolean or string)
  - label (string) required
  - label_singular (string)
  - name (string) required
  - nameOverride (string)
  - multiple (boolean)
  - required (boolean)
  - search_fields (array)
  - value_field (array) required
*/}}

{{- $cms := site.Params.admin.cms }}

{{- $collection := .collection | default false }}
{{- $display_fields := .display_fields | default false }}
{{- $dropdown_threshold := .dropdown_threshold | default 1 }}
{{- $filters := .filters | default false }}
{{- $hidden := .hidden | default false }}
{{- $hint := .hint | default false }}
{{- $i18n := .i18n | default true }}
{{- $label := .label | default "nolabel" }}
{{- $label_singular := .label_singular | default false }}
{{- $multiple := .multiple | default true }}
{{- $name := .name | default "noname" }}
{{- $nameOverride := .nameOverride | default false }}
{{- $required := .required | default false }}
{{- $search_fields := .search_fields | default false }}
{{- $value_field := .value_field | default false }}

{{/* CloudCannon */}}
{{ if eq $cms "cloudcannon" }}

'{{ $name }}': {
  label: '{{ $label }}',
  type: '{{ cond $multiple "multiselect" "select" }}',
  options: {
    {{ with $value_field }}
    {{ $value_key := replace (substr $value_field 2 -2) `slug` `filename_without_ext` }}
    value_key: [{{ $value_key }}],
    {{ end }}
    values: 'collections.{{ $collection }}'
  }
}

{{/* Pages CMS
  `{slug}` reads a field of that name in Pages CMS, missing from the entries,
  and an option without a value is dropped. The slug the other CMS store is
  `{basename}` there (Pages CMS 3.8.0): the file name without its extension
  and language suffix, or the folder of an `_index.md`, the `view.node` of
  the collection (collection/config/view.yml).
  A nested collection stores `{path}` instead, the file in the repository,
  which Hugo's GetPage resolves whatever the language suffix: `{basename}`
  keeps the last folder alone, and the pages collection spans the whole
  content folder, Pages CMS having no `isPage` filter, so a page can share
  its name with a post. GetPage fails the build on such an ambiguous name
  (blocks/templates/selected/GetItemPage.html in the theme). Only the items
  and parent of the selected blocks get there: the other relations of a
  nested collection, and those of a taxonomy, store `{{title}}`
  (fields/relation.yml). */}}
{{ else if eq $cms "pagescms" }}

{{- $value := substr $value_field 1 -1 }}
{{- if eq $value "{slug}" }}
  {{- $value = cond (gt (partial "admin/func/GetNestedDepth.html" $collection) 1) "{path}" "{basename}" }}
{{- end }}
{
  label: '{{ $label }}',
  {{ with $hint }}
  description: '{{ . }}',
  {{ end }}
  name: '{{ $name }}',
  type: 'reference',
  options: {
    collection: {{ $collection }},
    {{ with $display_fields }}
      {{ $labels := slice }}
      {{ range . }}
        {{ $labels = $labels | append (replace (printf `{%s}` .) `"` ``) }}
      {{ end }}
    label: "{{ delimit $labels `,` }}",
    {{ end }}
    image: "{image.src}",
    {{ with $multiple }}
    multiple: true,
    {{ end }}
    {{ with $search_fields }}
    search: {{ delimit . "," }},
    {{ end }}
    value: '{{ $value }}'
  },
  required: {{ $required }}
}

{{/* Tina CMS */}}
{{ else if eq $cms "tinacms" }}

{
  label: '{{ $label }}',
  {{- with $hint }}
  description: '{{ . }}',
  {{- end }}
  name: 'items_{{ $name }}',
  nameOverride: '{{ $name }}',
  {{/* List support https://github.com/tinacms/tinacms/issues/4641 */}}
  {{- if $multiple }}
  type: 'object',
  list: true,
  ui: {
    itemProps: (item) => {
      return { label: item?.item }
    }
  },
  fields: [
    {
      name: 'item',
      label: '{{ $label_singular | default "Item" }}',
      type: 'reference',
      collections: ['{{ $collection }}'],
      required: {{ $required }}
    }
  ],
  {{- else }}
  type: 'reference',
  collections: ['{{ $collection }}'],
  required: {{ $required }}
  {{- end }}
}

{{/* Decap, Netlify, Static, Sveltia CMS */}}
{{ else }}

{
  label: '{{ $label }}',
  {{ with $label_singular }}
  label_singular: '{{ . }}',
  {{ end }}
  {{ with $hint }}
  hint: '{{ . }}',
  {{ end }}
  name: '{{ $name }}',
  widget: 'relation',
  collection: '{{ $collection }}',
  {{- with $display_fields }}
  display_fields: {{ . }},
  {{- end }}
  {{- with $search_fields }}
  search_fields: {{ . }},
  {{- end }}
  {{- with $value_field }}
  value_field: '{{ . }}',
  {{- end }}
  {{- with $filters }}
  filters: {{ . }},
  {{- end }}
  {{ with $multiple }}
  multiple: true,
  {{ end }}
  dropdown_threshold: {{ $dropdown_threshold }},
  required: {{ $required }},
  i18n: {{ if or (eq $i18n true) (eq $i18n false) }}{{ $i18n }}{{ else }}'{{ $i18n }}'{{ end }}
}

{{ end }}
