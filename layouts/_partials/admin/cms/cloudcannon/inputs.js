{{- /* The `_inputs` map of one level, from the fields admin/fields/_range.yml
  writes as "key": {…} pairs. Read back as a map, so the toggle of a select
  becomes the hidden_if of its siblings, see fields/conditions.html */}}
{{- with . }}
  {{- $inputs := partial "admin/fields/_range.yml" . | htmlUnescape | strings.TrimSpace }}
  {{- $inputs = printf "{%s}" (replaceRE `,$` "" $inputs) | transform.Unmarshal }}
  {{- $inputs = partial "admin/cms/cloudcannon/fields/conditions.html" $inputs }}
_inputs: {{ $inputs | jsonify }}
{{ end }}
