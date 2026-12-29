{{/*
  Generic DecapCMS shortcode registration partial.

  Context dict:
    - shortcode  (string)  required  — shortcode name (e.g. "alert")
    - label      (string)  required  — display label
    - preview    (string)  required  — JS template literal body (e.g. `<div>${obj.text}</div>`)
    - paired     (bool)    optional  — paired shortcode like {{< details >}}...{{< /details >}}
    - positional (bool)    optional  — positional arg like {{< twitch 123 >}}
    - selfClosing (bool)   optional  — self-closed like {{< qr text="..." />}}, required by
                                       shortcodes that use .Inner (e.g. Hugo's built-in qr)
    - inline     (bool)    optional  — shortcode used within a sentence: its pattern stays on one
                                       line, without the [\s\S] that makes Sveltia handle it as
                                       a block in a paragraph of its own. Named args only. One
                                       with an argument that is not a field stays plain text, as
                                       saving it from the form would drop that argument.
    - mode       (string)  optional  — Sveltia editing mode: "block" (default), "dialog" (compact
                                       inline chip that opens a dialog when clicked) or "inline"
                                       (in-text control; requires exactly one field). Ignored
                                       by Decap CMS, which doesn't support these options.
    - summary    (string)  optional  — Sveltia placeholder template for the "dialog" mode chip,
                                       e.g. "{{text}}". Falls back to the first String/Text
                                       field value, then to the component label. Ignored by
                                       Decap CMS.

  Fields are auto-loaded from admin/shortcodes/fields/{shortcode}.html.
  Field names and widget types are auto-extracted via GetDecapFieldMeta.html.
*/}}

{{- $shortcode := .shortcode -}}
{{- $label := .label -}}
{{- $preview := .preview -}}
{{- $paired := .paired | default false -}}
{{- $positional := .positional | default false -}}
{{- $selfClosing := .selfClosing | default false -}}
{{- $inline := .inline | default false -}}
{{- $mode := .mode -}}
{{- $summary := .summary -}}

{{- /* Load the field key list from the shortcode's fields definition file. */ -}}
{{- $fieldKeys := partialCached (printf "admin/shortcodes/fields/%s.html" $shortcode) $shortcode $shortcode -}}

{{- /* Resolve each field key to its actual CMS name and widget type.
       e.g. "is_blank" → { name: "blank", widget: "boolean" }
       This is needed to generate correct fromBlock/toBlock JS code. */ -}}
{{- $fieldMetas := slice -}}
{{- range $fieldKeys -}}
  {{- $fieldMetas = $fieldMetas | append (partial "admin/func/GetDecapFieldMeta.html" .) -}}
{{- end -}}

{{- /* For paired shortcodes, "contents" is the inner captured text (match[2]).
       It must be excluded from named-arg loops in fromBlock/toBlock to avoid
       duplicate object keys (SyntaxError) and incorrect shortcode output. */ -}}
{{- $fieldMetasNamed := $fieldMetas -}}
{{- if $paired -}}
  {{- $fieldMetasNamed = slice -}}
  {{- range $fieldMetas -}}
    {{- if ne .name "contents" -}}
      {{- $fieldMetasNamed = $fieldMetasNamed | append . -}}
    {{- end -}}
  {{- end -}}
{{- end -}}

CMS.registerEditorComponent({
  id: '{{ $shortcode }}',
  label: '{{ $label }}',
  {{ if $mode }}mode: '{{ $mode }}',{{ end }}
  {{ if $summary }}summary: '{{ $summary }}',{{ end }}
  {{/* Render each field widget definition for the CMS editor form. */}}
  fields: [
    {{- range $fieldKeys }}
    {{- partialCached (print "admin/fields/" . ".yml") . . | safeHTML }},
    {{- end }}
  ],

  {{/* Pattern to detect and parse the shortcode in the markdown editor.
         - Default:    captures all named args as a single group: {{< name (...) >}} or {{< name (...) />}}
         - Inline:     same as default, known fields only:       {{< name (...) >}}
         - Positional: captures a single word value:             {{< name (\S+) >}}
         - Paired:     captures named args + inner content:      {{< name (...) >}}...{{< /name >}} */}}
  {{- if $paired }}
  pattern: /{{ print "{{< " $shortcode "(?=[\\s>])([\\s\\S]*?)>}}([\\s\\S]*?){{< \\/" $shortcode " >}}" | safeHTML }}/,
  {{- else if $positional }}
  pattern: /{{ print "{{< " $shortcode " (\\S+) >}}" | safeHTML }}/,
  {{- else if $inline }}
  {{- $names := slice -}}
  {{- range $fieldMetas }}{{ $names = $names | append .name }}{{ end }}
  pattern: /{{ print "{{< " $shortcode "((?:\\s+(?:" (delimit $names "|") ")=(?:`[^`]*`|\"[^\"]*\"|[^\\s\"`>]+))*)\\s*\\/?>}}" | safeHTML }}/,
  {{- else }}
  pattern: /{{ print "{{< " $shortcode "(?=[\\s>])([\\s\\S]*?)\\/?>}}" | safeHTML }}/,
  {{- end }}

  {{/* Parse the shortcode string back into a field object for the editor.
         - Positional: directly maps match[1] to the single field.
         - Named args: parses key="value" pairs from the attribute string.
         - Boolean fields use strict equality to handle both JS true and "true" strings.
         - Paired shortcodes also capture inner content as match[2]. */}}
  fromBlock: function (match) {
    {{ if $positional -}}
    return {
      {{ (index $fieldMetas 0).name }}: match[1]
    };
    {{- else -}}
    const attrs = match[1] || '';
    {{ if $paired -}}
    const contents = match[2] || '';
    {{ end -}}
    const attrRe = /([^\s=]+)(?:=(?:`([^`]*)`|"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
    const parsed = {};
    let m;
    while ((m = attrRe.exec(attrs)) !== null) {
      parsed[m[1]] = (m[2] !== undefined) ? m[2] : (m[3] !== undefined) ? m[3] : (m[4] !== undefined) ? m[4] : (m[5] !== undefined) ? m[5] : true;
    }
    return {
      {{- range $fieldMetasNamed }}
      {{ .name }}: {{ if eq .widget "boolean" }}parsed.{{ .name }} === true || parsed.{{ .name }} === 'true'{{ else }}parsed.{{ .name }} || ''{{ end }},
      {{- end }}
      {{ if $paired }}contents: contents.trim(),{{ end }}
    };
    {{- end }}
  },

  {{/* Serialize the editor field object back into a Hugo shortcode string.
         - Positional: outputs the single value directly after the shortcode name.
         - Named args: appends each non-empty field as key="value".
         - Boolean fields are written unquoted (key=true) so Hugo reads them as booleans;
           calling .includes() on a JS boolean would throw and silently drop the save.
         - Paired shortcodes wrap the inner content between opening and closing tags.
         - Self-closing shortcodes end with />}} instead of >}}. */}}
  toBlock: function (obj) {
    const open = '{{`{{<` | safeHTML }}';
    const close = '{{ if $selfClosing }}{{`/>}}` | safeHTML }}{{ else }}{{`>}}` | safeHTML }}{{ end }}';
    {{ if $positional -}}
    return open + ' {{ $shortcode }} ' + (obj.{{ (index $fieldMetas 0).name }} || '') + ' ' + close;
    {{- else -}}
    let shortcode = open + ' {{ $shortcode }}';
    {{- range $fieldMetasNamed }}
    {{- if eq .widget "boolean" }}
    if (obj.{{ .name }}) { shortcode += ' {{ .name }}=true'; }
    {{- else }}
    if (obj.{{ .name }}) { const _v{{ .name }} = String(obj.{{ .name }}); shortcode += ' {{ .name }}=' + (_v{{ .name }}.includes('"') ? '`' + _v{{ .name }} + '`' : '"' + _v{{ .name }} + '"'); }
    {{- end }}
    {{- end }}
    shortcode += ' ' + close;
    {{ if $paired -}}
    shortcode += obj.contents;
    shortcode += '{{`{{<` | safeHTML }} /{{ $shortcode }} ' + close;
    {{ end -}}
    return shortcode;
    {{- end }}
  },

  {{/* Render a live HTML preview in the editor using the field values. */}}
  toPreview: function (obj) {
    return `{{ $preview | safeHTML }}`;
  }
});
