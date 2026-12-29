{{- range partial "admin/func/GetShortcodes.html" "decapcms" -}}
  {{ partial (print "admin/cms/decapcms/shortcodes/" . ".js") . }}
{{- end -}}
