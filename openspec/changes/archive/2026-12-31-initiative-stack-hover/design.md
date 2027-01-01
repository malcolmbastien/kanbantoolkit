# Design

A wide initiative's card and stack share a `group`. On hover the back sheet translates down 2px
(`group-hover:translate-y-0.5`) with a 150ms transform transition, takes `group-hover:shadow-md`
and deepens its border from the pale stack tone; the top card keeps the standard `hover:shadow-md`
and status-aware hover border. Both layers therefore read as one lifted stack. Transform does not
affect layout, and reduced-motion suppresses the transition. Locked and inert cards omit the hover
classes. Compact's stack cue deepens on `group-hover`.
