# Contributing

Bug reports and small, focused pull requests are welcome. This is a starter
template, so the aim is to stay small: please open an issue to discuss a new
feature or dependency before writing it.

## Set up

```sh
npm install
npm run dev
```

## Before opening a pull request

```sh
npm run lint
npm run format:check
npm run build
npm test
```

`npm run format` fixes formatting problems. CI runs the four checks above.

## Guidelines

- No UI framework and no runtime dependencies.
- Keep touch targets at least 44 by 44 CSS pixels.
- Keep the app usable with a keyboard and a screen reader, in both themes.
- Put logic that can be tested without a browser behind a small interface, and
  add a test for it. See `tests/` for examples.
- If you change the service worker or anything install-related, check it with
  `npm run build && npm run preview`, and say in the pull request which devices
  and browsers you tried.
- Use British English in documentation and interface text.
