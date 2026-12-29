{{ partial "admin/cms/decapcms/shortcodes/_register.js" (dict
  "shortcode" "x"
  "label" (i18n "admin.shortcodes.x.label" | default "X (Twitter)")
  "preview" `<blockquote><a href="https://x.com/${obj.user || ''}/status/${obj.id || ''}">x.com/${obj.user || ''}/status/${obj.id || ''}</a></blockquote>`
) }}
