{{/* 
  Partial to generate a object widget
  
  - collapsed (boolean)
  - description (string) Sveltia CMS only, for a block type: shown in the menu of the Add button
  - fields (array) required
  - hidden (boolean)
  - hint (string)
  - i18n (boolean or string)
  - label (string) required
  - label_singular (string)
  - name (string) required
  - nameOverride (string)
  - required (boolean)
  - summary (string)
*/}}

{{- $cms := site.Params.admin.cms }}

{{- $collapsed := .collapsed | default true }}
{{- $description := .description | default false }}
{{- $fields := .fields | default slice -}}
{{- $hidden := .hidden | default false }}
{{- $hint := .hint | default false }}
{{- $i18n := .i18n | default true }}
{{- $label := .label | default "nolabel" }}
{{- $label_singular := .label_singular | default false }}
{{- $name := .name | default "noname" }}
{{- $nameOverride := .nameOverride | default false }}
{{- $required := .required | default false }}
{{- $summary := .summary | default false }}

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
  type: 'object',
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
    required: {{ $required }},
    subtype: 'object'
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
      { key: 'text' }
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
  required: {{ $required }},
  {{ partial "admin/fields/_fields.yml" $fields }}
}

{{/* Decap, Netlify, Static, Sveltia CMS */}}
{{ else }}

{{- /* Decap CMS rejects a string i18n on an object: true leaves each subfield
  to its own setting, so duplicate and translate become true, none false.
  Netlify and Static CMS, from the same code, get the boolean too. Sveltia CMS
  keeps the string */ -}}
{{- if and (ne $cms "sveltiacms") (not (or (eq $i18n true) (eq $i18n false))) }}
  {{- $i18n = ne $i18n "none" }}
{{- end }}

{
  label: '{{ $label }}',
  {{ with $label_singular }}
  label_singular: '{{ . }}',
  {{ end }}
  {{ if and $description (eq $cms "sveltiacms") }}
  description: {{ $description | jsonify }},
  {{ end }}
  {{ with $hint }}
  hint: '{{ . }}',
  {{ end }}
  name: '{{ $name }}',
  widget: 'object',
  required: {{ $required }},
  collapsed: {{ $collapsed }},
  i18n: {{ if or (eq $i18n true) (eq $i18n false) }}{{ $i18n }}{{ else }}'{{ $i18n }}'{{ end }},
  {{ with $summary }}
  summary: '{{ . }}',
  {{ end }}
  {{ partial "admin/fields/_fields.yml" $fields }}
}

{{ end }}
