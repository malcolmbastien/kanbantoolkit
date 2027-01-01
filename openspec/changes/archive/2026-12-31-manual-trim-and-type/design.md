# Design

`Manual` stores the selected page id directly rather than a history stack, so `goTo` sets the page
and the Back control disappears. Every `text-*` utility in the manual component moves one step on
the app's six-step scale (micro → meta → body → title → heading → display): micro labels become
meta, meta controls become body, body copy becomes title, body headings become title and heading
page titles become display.
