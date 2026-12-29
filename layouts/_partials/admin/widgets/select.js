{{/* 
  Partial to generate a select widget
  
  - default (string)
  - hidden (boolean)
  - hint (string)
  - i18n (boolean or string)
  - label (string) required
  - label_options (string or map) the i18n prefix of the option labels, or
    the labels themselves, keyed by option (dashes turned into underscores)
  - multiple (boolean)
  - name (string) required
  - nameOverride (string)
  - options (array or object) required
  - required (boolean)
  - toggle (map) Decap, Sveltia CMS and CloudCannon only: option value →
    names of the sibling fields shown for it, the others listed being hidden.
    The empty key ('') applies while the field has no value and no default.
    Ignored with `multiple`. Decap CMS hides them with its select_toggle
    widget (cms/decapcms/widgets/select_toggle.js), which keeps their values;
    Sveltia CMS gets a plain select and the native `condition` of each
    sibling (cms/sveltiacms/collection/conditions.html), which leaves a
    hidden field out of the file on save; CloudCannon gets the `hidden_if`
    expression of each sibling (cms/cloudcannon/fields/conditions.html),
    which keeps their values.
*/}}

{{- $cms := site.Params.admin.cms }}

{{- $default := .default | default "" }}
{{- $dropdown_threshold := .dropdown_threshold | default 1 }}
{{- $hidden := .hidden | default false }}
{{- $hint := .hint | default false }}
{{- $i18n := .i18n | default true }}
{{- $label := .label | default "nolabel" }}
{{- $label_options := .label_options | default false }}
{{- $multiple := .multiple | default false }}
{{- $name := .name | default "noname" }}
{{- $nameOverride := .nameOverride | default false }}
{{- $options := .options | default false }}
{{- $required := .required | default false }}
{{- $toggle := and (in (slice "cloudcannon" "decapcms" "sveltiacms") $cms) (not $multiple) (.toggle | default false) }}

{{/* CloudCannon */}}
{{ if eq $cms "cloudcannon" }}

{{- /* Its inputs take no default, so the empty key gets the fields the default
  shows, as an empty select stands for it */}}
{{- if and $toggle (ne $default "") }}
  {{- $toggle = merge $toggle (dict "" (index $toggle (string $default) | default slice)) }}
{{- end }}

'{{ $name }}': {
  label: '{{ $label }}',
  {{ with $hint }}
  comment: '{{ . }}',
  {{ end }}
  type: '{{ cond $multiple "multiselect" "select" }}',
  {{- with $toggle }}
  toggle: {{ . | jsonify }},
  {{- end }}
  options: {
    {{ with $options }}
    values: [
    {{- range $k, $v := . }}
      {{- $option_name := $k -}}
      {{- if eq (printf "%T" $k) "int" }}
        {{- $option_name = $v }}
      {{- end }}
      {{- $option_name = replace $option_name "-" "_" }}
      {{- $label_option := i18n (print "admin.fields." $name ".options." $option_name) }}
      {{- with $label_options }}
        {{- if reflect.IsMap . }}{{ $label_option = index . $option_name }}{{ else }}{{ $label_option = i18n (print . "." $option_name) }}{{ end }}
      {{- end }}
      {{- $value := cond (eq (printf "%T" $v) "string") (print "'" . "'") . }}
      { 
        name: '{{ $label_option | default (humanize $option_name) }}', 
        value: {{ $value }} 
      },
      {{- end }}
    ],
    value_key: 'value',
    {{ end }}
    required: {{ $required }}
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
  type: 'select',
  options: {
    {{ with $multiple }}
    multiple: true,
    {{ end }}
    {{ with $options }}
    values: [
    {{- range $k, $v := . }}
      {{- $option_name := $k -}}
      {{- if eq (printf "%T" $k) "int" }}
        {{- $option_name = $v }}
      {{- end }}
      {{- $option_name = replace $option_name "-" "_" }}
      {{- $label_option := i18n (print "admin.fields." $name ".options." $option_name) }}
      {{- with $label_options }}
        {{- if reflect.IsMap . }}{{ $label_option = index . $option_name }}{{ else }}{{ $label_option = i18n (print . "." $option_name) }}{{ end }}
      {{- end }}
      {{- $value := cond (eq (printf "%T" $v) "string") (print "'" . "'") . }}
      { 
        label: '{{ $label_option | default (humanize $option_name) }}', 
        value: {{ $value }} 
      },
      {{- end }}
    ]
    {{ end }}
  },
  {{ if ne $default "" }}
  default: '{{ $default }}',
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
  type: 'string',
  component: 'select',
  {{- with $options }}
  options: [
  {{- range $k, $v := . }}
    {{- $option_name := $k -}}
    {{- if eq (printf "%T" $k) "int" }}
      {{- $option_name = $v }}
    {{- end }}
    {{- $option_name = replace $option_name "-" "_" }}
    {{- $label_option := i18n (print "admin.fields." $name ".options." $option_name) }}
    {{- with $label_options }}
      {{- if reflect.IsMap . }}{{ $label_option = index . $option_name }}{{ else }}{{ $label_option = i18n (print . "." $option_name) }}{{ end }}
    {{- end }}
    {{- $value := cond (eq (printf "%T" $v) "string") (print "'" . "'") . }}
    { 
      label: '{{ $label_option | default (humanize $option_name) }}', 
      value: {{ $value }} 
    },
  {{- end }}
  ],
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
  widget: '{{ if $toggle }}select_toggle{{ else }}select{{ end }}',
  {{ with $options }}
  options: [
  {{- range $k, $v := . }}
    {{- $option_name := $k -}}
    {{- if eq (printf "%T" $k) "int" }}
      {{- $option_name = $v }}
    {{- end }}
    {{- $option_name = replace $option_name "-" "_" }}
    {{- $label_option := i18n (print "admin.fields." $name ".options." $option_name) }}
    {{- with $label_options }}
      {{- if reflect.IsMap . }}{{ $label_option = index . $option_name }}{{ else }}{{ $label_option = i18n (print . "." $option_name) }}{{ end }}
    {{- end }}
    {{- $value := cond (eq (printf "%T" $v) "string") (print "'" . "'") . }}
    { 
      label: '{{ $label_option | default (humanize $option_name) }}', 
      value: {{ $value }} 
    },
  {{ end }}
  ],
  {{ end }}
  {{- with $toggle }}
  toggle: {{ . | jsonify }},
  {{- end }}
  {{ with $multiple }}
  multiple: true,
  {{ end }}
  {{ if ne $default "" }}
  default: '{{ $default }}',
  {{ end }}
  dropdown_threshold: {{ $dropdown_threshold }},
  required: {{ $required }},
  i18n: {{ if or (eq $i18n true) (eq $i18n false) }}{{ $i18n }}{{ else }}'{{ $i18n }}'{{ end }}
}

{{ end }}
