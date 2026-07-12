# Task 7 — CommunityView Component

**Agent:** community-view-builder
**Task ID:** 7
**File:** `src/components/views/community-view.tsx`
**Status:** ✅ Complete

## Summary

Built a complete Facebook-style community feed view (`CommunityView`, named export, `"use client"`) for the ParcelWork BD platform. The component is rendered inside the main page when the `community` view is active (hash routing via `@/lib/store`).

## Architecture

Single file containing the main component plus several focused internal subcomponents:

| Component | Responsibility |
|---|---|
| `CommunityView` | Top-level view. Manages posts list, initial fetch, infinite scroll via `IntersectionObserver`, error/empty/loading states, header with refresh button. |
| `PostComposer` | Top card. Logged-out prompt OR rich composer with textarea, image picker (max 4, 5MB), previews, character counter, Ctrl/Cmd+Enter submit. Uploads images to `/api/upload` then creates post via `/api/community/posts`. Handles moderation messages via `toast.info`. |
| `PostCard` | Single post card: author (avatar, name, bot Member badge, Admin badge, district, time), content, image grid, action bar (Like / Comment count), 3-dot dropdown with "Report post". |
| `PostImages` | Image grid renderer: 1 image = full-width aspect-video; 2 = side-by-side squares; 3 = wide top + 2 below; 4 = 2x2 grid. Uses `loading="lazy"`. |
| `LikeButton` | Heart icon button with optimistic update + rollback. |
| `CommentsSection` | Collapsible per-post. Loads comments once (guarded by `loadedRef`), supports retry on error, scrollable list (`max-h-96`), comment input at bottom. Adds comments optimistically to local state (top-level + replies). |
| `CommentInput` | Reusable textarea + send button. Enter to submit, Shift+Enter for newline. |
| `CommentItem` | Recursive. Author, content, time, like button, "Reply" toggle (only on top-level comments; API does not support reply-of-reply). Renders nested replies with indentation. |
| `ReportDialog` | Modal with reason radio list + optional description. Submits to `/api/community/posts/{id}/report`. Amber-themed submit button. |
| `FeedSkeleton` / `EmptyState` / `ErrorState` | Loading / empty / error UI states. |

## API Coverage

All 8 endpoints from the spec are wired:

1. `GET /api/community/posts?cursor=&limit=10` — initial + infinite scroll
2. `POST /api/community/posts` — composer submit (with images)
3. `POST /api/community/posts/{id}/like` — optimistic like toggle
4. `GET /api/community/posts/{id}/comments` — lazy loaded on first open
5. `POST /api/community/posts/{id}/comments` — top-level + reply (parentId)
6. `POST /api/community/comments/{id}/like` — comment like toggle
7. `POST /api/community/posts/{id}/report` — modal flow
8. `POST /api/upload` — multi-file FormData upload before post creation

## Auth Handling

- Uses `useSession()` from `next-auth/react` (SessionProvider already wrapped in root layout).
- Logged-out users see a "Join the conversation / Sign in" prompt in place of the composer.
- Any authenticated action (post, like, comment, report) when logged out fires `toast.error("Please sign in …")` and calls `navigateTo("login")`.

## Performance / UX Details

- **Infinite scroll**: `IntersectionObserver` with `rootMargin: "400px 0px"` on a sentinel div; guarded by `loadingMoreRef` to prevent duplicate fetches. De-duplicates by post id on merge.
- **Comment caching**: `loadedRef` ensures comments are fetched exactly once per mount. Retry button resets the ref + bumps a `retryNonce` state to retrigger.
- **Optimistic UI**: Like toggles (posts + comments) update local state immediately and roll back on error.
- **Image lazy loading**: every `<img>` uses `loading="lazy"`.
- **Character limits**: 2000 for posts, 500 for comments; counter turns amber under 100 chars remaining, red when over.
- **Memoization**: image list sorted via `useMemo`; comment-like updater wrapped in `useCallback`.
- **Accessibility**: ARIA labels on icon buttons, `aria-pressed` for toggle states, `aria-expanded` for comment section, semantic `<header>`, screen-reader text on close buttons, keyboard shortcut hints.

## Visual Design

- Emerald/teal accent throughout — **no blue/indigo**.
- Like color is rose (standard heart metaphor), report flow uses amber (warning).
- Bot posts/users show a subtle "Member" badge with `BadgeCheck` icon and primary color tint.
- Admin role badge in amber.
- Cards: `p-4 sm:p-5`, hover shadow lift, image grids bleed to card edges with `-mx-4 sm:-mx-5` for a more immersive photo display.
- Responsive: mobile-first, `max-w-2xl mx-auto` container, touch targets ≥36–44px.
- Custom scrollbar class `community-scroll` on the comments list (max-h-96 overflow).

## Lint Status

- `bun run lint` on the file: **0 errors, 0 warnings** (auto-fixed unused eslint-disable directives).
- Note: a pre-existing error in `src/components/shared/floating-salary-notification.tsx:78` (setState-in-effect) is unrelated to this task and was left untouched.
- Dev log shows Next.js resolving `@/components/views/community-view` correctly. The only remaining module-not-found errors in `dev.log` are for sibling view files (`videos-view`, `about-view`, `contact-view`, `auth-view`, etc.) that are other agents' tasks.

## Exports

```ts
export function CommunityView(): JSX.Element
```

Rendered by `src/app/page.tsx` when `currentView === "community"`.
