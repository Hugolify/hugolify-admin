{{/* 
  Partial to generate a list widget
  
  - collapsed (boolean)
  - field (string or map) Decap, Netlify, Static and Sveltia CMS, replaces fields: a single
    field, repeated, so the list stores its values rather than objects, e.g. "text_area" for
    an array of strings. The other CMS take it as the only item of fields
  - fields (array) required, unless field is given
  - hidden (boolean)
  - hint (string)
  - i18n (boolean or string)
  - label (string) required
  - label_singular (string)
  - max (number)
  - min (number)
  - minimize_collapsed (boolean) Decap, Netlify, Static and Sveltia CMS, true by default:
    Sveltia CMS then opens the whole list folded, rather than each of its items
  - name (string) required
  - nameOverride (string)
  - required (boolean)
  - summary (string) may nest a tag in default() for Sveltia CMS
  - thumbnail (string) Sveltia CMS only, Image subfield shown beside a folded item, e.g. 'src'
*/}}

{{- $cms := site.Params.admin.cms }}

{{- $collapsed := .collapsed | default true }}
{{- $field := .field | default false }}
{{- $fields := .fields | default slice }}
{{- if and $field (not $fields) }}
  {{- $fields = slice $field }}
{{- end }}
{{- $hidden := .hidden | default false }}
{{- $hint := .hint | default false }}
{{- $i18n := .i18n | default true }}
{{- $label := .label | default "nolabel" }}
{{- $label_singular := .label_singular | default false }}
{{- $name := .name | default "noname" }}
{{- $nameOverride := .nameOverride | default false }}
{{- $max := .max | default false }}
{{- $min := .min | default false }}
{{- /* default would turn a false into true */}}
{{- $minimize_collapsed := cond (isset . "minimize_collapsed") .minimize_collapsed true }}
{{- $required := .required | default false }}
{{- $summary := .summary | default false }}
{{- $thumbnail := .thumbnail | default false }}

{{/* Icon */}}
{{- $library := printf "site.Params.admin.%s.icon" $cms }}
{{- $widget_icon := index (index site.Params.admin.fields .).icon $library | default false }}

{{/* CloudCannon */}}
{{ if eq $cms "cloudcannon" }}

'{{ cond $nameOverride $nameOverride $name }}': {
  label: '{{ $label }}',
  {{ with $label_singular }}
  singular_name: '{{ . }}',
  {{ end }}
  {{ with $hint }}
  comment: '{{ . }}',
  {{ end }}
  type: 'array',
  fields: [
    {{ range $fields }}
      {{- if reflect.IsMap . }}
        {{/* If it's a map, output it as JSON object without quotes */}}
        {{ . | jsonify }},
      {{- else }}
        {{/* If it's a string, output it with quotes */}}
        '{{ . }}',
      {{- end }}
    {{ end }}
  ],
  options: {
    structures: '_structures.{{ partial "admin/func/GetCloudcannonStructureName.html" (dict "name" $name "fields" $fields) }}',
    {{ with $min }}
    min_items: {{ . }},
    {{ end }}
    {{ with $max }}
    max_items: {{ . }},
    {{ end }}
    required: {{ $required }}
  },
  preview: {
    {{ with $widget_icon }}
    icon: '{{ . }}',
    {{ end }}
    {{/* Entries in braces: `[key: title]` is a list of maps in YAML only, and the
      JSON conversion of the config collection rejects it. The summary becomes a
      CloudCannon template */}}
    text: [
      {{ with $summary }}
      { template: '{{ partial "admin/func/GetCloudcannonTemplate.html" . }}' }
      {{ else }}
      { key: 'title' },
      { key: 'name' },
      { key: 'text' },
      { key: 'icon' }
      {{ end }}
    ],
  }
}

{{/* Pages CMS */}}
{{ else if eq $cms "pagescms" }}

{
  label: '{{ $label }}',
  {{ with $hint }}
  description: '{{ . }}',
  {{ end }}
  name: '{{ $name }}',
  type: 'object',
  {{ if or $min $max }}
  list: {
    collapsible: {
      collapsed:{{ $collapsed }},
      {{ with $summary }}
      summary: "{{ replace (replace . "{{" "{") "}}" "}" }}",
      {{ end }}
    },
    {{ with $min }}
    min: {{ . }},
    {{ end }}
    {{ with $max }}
    max: {{ . }}
    {{ end }}
  },
  {{ else }}
  list: {
    collapsible: {
      collapsed:{{ $collapsed }},
      {{ with $summary }}
      summary: "{{ replace (replace . "{{" "{") "}}" "}" }}",
      {{ end }}
    }
  },
  {{ end }}
  required: {{ $required }},
  {{ partial "admin/fields/_fields.yml" $fields }}
}

{{/* Tina CMS */}}
{{ else if eq $cms "tinacms" }}

{
  label: '{{ $label }}',
  {{- with $hint }}
  description: '{{ . }}',
  {{- end }}
  {{ partial "admin/func/GetTinaName.html" (dict "name" $name "nameOverride" .nameOverride) }},
  type: 'object',
  list: true,
  {{- $has_title := in $fields "title" }}
  {{- if or $min $max $has_title }}
  ui: {
    {{- if $has_title }}
    itemProps: (item) => ({ label: item?.title || item?.icon || {{ $label_singular | default "Item" | jsonify }} }),
    {{- end }}
    {{- with $min }}
    min: {{ . }},
    {{- end }}
    {{- with $max }}
    max: {{ . }}
    {{- end }}
  },
  {{- end }}
  required: {{ $required }},
  {{ partial "admin/fields/_fields.yml" $fields }}
}

{{/* Decap, Netlify, Static, Sveltia CMS */}}
{{ else }}

{{- /* Decap CMS rejects a string i18n on a list: true leaves each subfield to
  its own setting, so duplicate and translate become true, none false. Netlify
  and Static CMS, from the same code, get the boolean too. Sveltia CMS keeps the
  string */ -}}
{{- if and (ne $cms "sveltiacms") (not (or (eq $i18n true) (eq $i18n false))) }}
  {{- $i18n = ne $i18n "none" }}
{{- end }}

{
  label: '{{ $label }}',
  {{ with $label_singular }}
  label_singular: '{{ . }}',
  {{ end }}
  {{ with $hint }}
  hint: '{{ . }}',
  {{ end }}
  name: '{{ $name }}',
  widget: 'list',
  {{ with $min }}
  min: {{ . }},
  {{ end }}
  {{ with $max }}
  max: {{ . }},
  {{ end }}
  {{ if $minimize_collapsed }}
  minimize_collapsed: true,
  {{ end }}
  required: {{ $required }},
  collapsed: {{ $collapsed }},
  i18n: {{ if or (eq $i18n true) (eq $i18n false) }}{{ $i18n }}{{ else }}'{{ $i18n }}'{{ end }},
  {{- /* Quoted as JSON, the quotes of a default('…') being kept */}}
  {{ with $summary }}
  summary: {{ . | jsonify }},
  {{ end }}
  {{ if and $thumbnail (eq $cms "sveltiacms") }}
  thumbnail: '{{ $thumbnail }}',
  {{ end }}
  {{ with $field }}
  {{ $f := partial "admin/func/GetFieldNameValues.html" . }}
  field: {{ partial (print "admin/fields/" $f.field ".yml") (cond (not $f.values) $f.field $f.values) }}
  {{ else }}
  {{ partial "admin/fields/_fields.yml" $fields }}
  {{ end }}
}

{{ end }}
