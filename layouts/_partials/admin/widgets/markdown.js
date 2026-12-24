{{/* 
  Partial to generate a markdown widget
  
  - default (string)
  - editorComponents (array)
  - hidden (boolean)
  - hint (string)
  - i18n (boolean or string)
  - label (string) required
  - minimal (boolean)
  - modes (array)
  - name (string) required
  - nameOverride (string)
  - pattern (object)
  - required (boolean)
*/}}

{{- $cms := site.Params.admin.cms }}

{{- $buttons := .buttons | default false }}
{{- $default := .default | default "" }}
{{- $editorComponents := .editor_components }}
{{- if findRE `\btwitter\b` (printf "%v" $editorComponents) }}
  {{- warnf "hugolify-admin: editor_components lists `twitter`, renamed `x` in v2" }}
{{- end }}
{{- $hidden := .hidden | default false }}
{{- $hint := .hint | default false }}
{{- $i18n := .i18n | default true }}
{{- $label := .label | default "nolabel" }}
{{- $minimal := .minimal | default true }}
{{- $modes := .modes | default "['rich_text']" }}
{{- $name := .name | default "noname" }}
{{- $nameOverride := .nameOverride | default false }}
{{- $pattern := .pattern | default false }}
{{- $required := .required | default false }}

{{/* CloudCannon */}}
{{ if eq $cms "cloudcannon" }}

'{{ $name }}': {
  label: '{{ $label }}',
  {{ with $hint }}
  comment: '{{ . }}',
  {{ end }}
  type: 'markdown',
  options: {
    {{ with $pattern }}
    pattern: "{{ replace .regex "\\" "\\\\" }}",
    pattern_message: "{{ .message }}",
    {{ end }}
    {{ with $minimal }}
      allow_resize: true,
      initial_height: 150,
    {{ end }}
    required: {{ $required }}
  }
}

{{/* Pages CMS: the visual editor keeps the Hugo shortcodes as they are
     written, arguments and line breaks included (`preserve`), and offers those
     of `editor_components` as snippets, under `/` (cms/pagescms/snippets.html) */}}
{{ else if eq $cms "pagescms" }}

{
  label: '{{ $label }}',
  {{ with $hint }}
  description: '{{ . }}',
  {{ end }}
  name: '{{ $name }}',
  type: 'rich-text',
  {{ if ne $default "" }}
  default: {{ $default }},
  {{ end }}
  options: {
    media: false,
    preserve: ['hugo-shortcodes']
    {{- with partial "admin/cms/pagescms/snippets.html" $editorComponents }},
    snippets: {{ jsonify (dict "noHTMLEscape" true) . }}
    {{- end }}
  },
  {{ with $pattern }}
  pattern: {
    regex: '{{ .regex }}',
    message: '{{ .message }}'
  },
  {{ end }}
  required: {{ $required }}
}

{{/* Tina CMS */}}
{{ else if eq $cms "tinacms" }}

{
  label: '{{ $label }}',
  {{- with $hint }}
  description: '{{ . }}',
  {{- end }}
  {{ partial "admin/func/GetTinaName.html" (dict "name" $name "nameOverride" .nameOverride) }},
  type: 'rich-text',
  {{- if eq $name "body" }}
  isBody: true,
  {{- end }}
  {{- if ne $default "" }}
  default: {{ $default }},
  {{- end }}
  options: {
    media: false
  },
  {{- with $pattern }}
  pattern: {
    regex: '{{ replace .regex "\\" "\\\\" }}',
    message: '{{ .message }}'
  },
  {{- end }}
  required: {{ $required }}
}

{{/* Decap, Netlify, Static, Sveltia CMS */}}
{{ else }}

{
  label: '{{ $label }}',
  {{ with $hint }}
  hint: '{{ . }}',
  {{ end }}
  name: '{{ $name }}',
  widget: 'markdown',
  {{ if ne $default "" }}
  default: {{ $default }},
  {{ end }}
  {{ with $buttons }}
  buttons: {{ $buttons }},
  {{ end }}
  minimal: {{ $minimal }},
  {{ with $modes }}
  modes: {{ . }},
  {{ end }}
  {{- /* `true` lists the code block and the enabled shortcodes, leaving out
       the CMS's own image: the `figure` shortcode inserts images, with their
       legend and credit, and Sveltia CMS saves a captioned image as HTML,
       which Hugo drops unless the site allows raw HTML. Sorted by label, the
       order Decap CMS gives its menu when the option is left out */}}
  {{- if templates.Exists (print "_partials/admin/cms/" $cms "/shortcodes.js") }}
    {{- if eq $editorComponents true }}
      {{- $items := slice (dict "name" "code-block" "label" "Code Block") }}
      {{- range partial "admin/func/GetShortcodes.html" "decapcms" }}
        {{- $label := i18n (printf "admin.shortcodes.%s.label" (replace . "-" "_")) | default . }}
        {{- $items = $items | append (dict "name" . "label" $label) }}
      {{- end }}
      {{- $components := slice }}
      {{- range sort $items "label" }}
        {{- $components = $components | append .name }}
      {{- end }}
  editor_components: {{ jsonify $components }},
    {{- else }}
  editor_components: {{ if not $editorComponents }}[]{{ else }}{{ $editorComponents }}{{ end }},
    {{- end }}
  {{- end }}
  required: {{ $required }},
  {{ with $pattern }}
  pattern: [
    '{{ replace .regex "\\" "\\\\" }}',
    '{{ .message }}'
  ],
  {{ end }}
  i18n: {{ if or (eq $i18n true) (eq $i18n false) }}{{ $i18n }}{{ else }}'{{ $i18n }}'{{ end }}
}

{{ end }}
