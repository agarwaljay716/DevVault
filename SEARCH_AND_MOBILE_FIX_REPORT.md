# Search, Encoding, and Mobile Fix Report

## Root causes

- Search result rows lacked `min-width: 0`, allowing long titles and descriptions to push flex content horizontally.
- The modal did not explicitly constrain its width, height, safe-area padding, or horizontal overflow on narrow screens.
- Several source strings contained literal mojibake such as `â€”`, `â€¢`, and `â€™` from incorrect prior decoding.

## Changes

- Added mobile-safe modal sizing, safe-area padding, internal vertical scrolling, and horizontal overflow prevention.
- Added shrink/wrap constraints to the search input, roadmap results, resource rows, and action controls.
- Preserved graphite contrast for modal, roadmap, and resource result surfaces in both themes.
- Repaired corrupted punctuation in source content and corrected the document title punctuation.

## Responsive targets

The layout rules cover narrow widths from 267px through 430px, plus tablet and desktop widths. The modal remains within the viewport, keeps the scrollbar inside its result area, and preserves search, close, bookmark, and external-link actions.

## Verification

- `npm run build` passed.
- `npm test` passed: 16/16.
- `git diff --check` passed.
