A stand-in for what `npm run build:admin` writes into `backend/public/`.

The shapes matter more than the contents: a route is `<name>.html` plus a
`<name>.txt` payload beside it and a `<name>/` directory of `__next.*` files,
which is what a Next static export emits with `trailingSlash: false`.
