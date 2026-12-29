{{/* Structure keys written so far: `_structures` is a map, and several blocks
     ask for the same structure (the same ui fields, say). The key is the one
     the input points at, see func/GetCloudcannonStructureName.html: fields
     alike share it, so the first one wins. `blocks` is written by blocks.js. */}}
{{ $keys := slice "blocks" }}

{{/* The first pass writes the structures of the fields of the collections and
     of the blocks, see func/GetCloudcannonInputsAndStructures.html. Every
     input notes the structure it points at, see admin/fields/_range.yml: each next
     pass writes the ones still missing, those of the data files (config, menus)
     and of the nested fields (carousel › params), whose own inputs may note
     more, until none is left. */}}
{{ $pending := . }}
{{ range seq 10 }}
  {{ range $pending }}

    {{ $spec := . }}
    {{ $f := partial "admin/func/GetFieldNameValues.html" . }}

    {{/* Get field file */}}
    {{ $file := print "admin/fields/" $f.field ".yml" }}
    {{ if templates.Exists (printf "_partials/%s" $file) }}
      {{/* A field without values gets its own name, like in _range.yml */}}
      {{ $file = partial $file (cond (not $f.values) $f.field $f.values) }}
    {{ end }}

    {{/* Get datas from file */}}
    {{ $datas := partial "func/ConvertJSObjectToJson.html" (htmlUnescape $file) }}

    {{ range $datas }}

      {{ $nameField := partial "admin/func/GetRealFieldName.html" $spec }}
      {{ with .options }}{{ with .structures }}
        {{ $nameField = strings.TrimPrefix "_structures." . }}
      {{ end }}{{ end }}
      {{- if in $keys $nameField -}}{{- continue -}}{{- end -}}
      {{ $keys = $keys | append $nameField }}

      {{/* Get fields of this object or array */}}
      {{ $fields := .fields | default false -}}

      {{/* Display structure field */}}
      {{ $nameField }}: {
        {{ with .key }}
        key: '{{ . }}',
        {{ end }}
        remove_empty_inputs: true,
        reorder_inputs: false,
        values: [
          {
            {{ with $fields }}
            value: {
              {{ range . }}
                {{/* A field written as a map carries its own arguments, like in _range.yml */}}
                {{- $sub := partial "admin/func/GetFieldNameValues.html" . }}
                {{- $file := print "admin/fields/" $sub.field ".yml" }}
                {{- if templates.Exists ( printf "_partials/%s" $file ) }}
                  {{- $r := partial $file (cond (not $sub.values) $sub.field $sub.values) }}
                  {{ $datas := partial "func/ConvertJSObjectToJson.html" (htmlUnescape $r) }}
                  {{- range $k, $v := $datas }}
                    "{{ $k }}": null,
                  {{- end }}
                {{- end }}
              {{ end }}
            },
            {{ partial "admin/cms/cloudcannon/inputs.js" . }}
            {{ end }}
          }
        ]
      },

    {{ end }}
  {{ end }}

  {{/* The structures noted while writing these, and not written yet */}}
  {{ $pending = slice }}
  {{ range $name, $noted := hugo.Store.Get "hugolify-admin-cloudcannon-structures" | default (dict) }}
    {{ if not (in $keys $name) }}
      {{ $pending = $pending | append $noted }}
    {{ end }}
  {{ end }}
  {{ if not $pending }}{{ break }}{{ end }}
{{ end }}
{{ with $pending }}
  {{ warnf "hugolify-admin: %d CloudCannon structures still missing after 10 passes" (len .) }}
{{ end }}
