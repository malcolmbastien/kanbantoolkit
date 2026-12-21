# Design

- `public/favicon.svg` is already served by the app, the site and the Node entry and cached as
  `/favicon.svg`. Keeping its three-column artwork as the one source means every surface can point
  at the same stable URL instead of maintaining separate vector copies.
- The app wraps an `<img src="/favicon.svg">` in `BrandMark` so the wide bar, phone bar and
  InstanceGate door all render the same asset at their own size.
- The site header uses the same asset as a plain `<img>` and drops the old coloured square CSS so
  the mark's own rounded slate ground is what appears.
