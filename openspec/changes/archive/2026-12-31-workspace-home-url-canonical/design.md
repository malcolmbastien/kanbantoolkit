# Design

`urlQuery` skips the `board` parameter for `boards`, `today`, `files` and `admin`, and also omits the
`view` parameter for the default `boards` place so its plain reading is empty. The URL writer passes
`location.pathname + query` to `replaceState`/`pushState`, because an empty query resolves to the
current URL and would otherwise keep a stale `?view=boards`. Home tab/filter parameters keep their
existing names in the query.
