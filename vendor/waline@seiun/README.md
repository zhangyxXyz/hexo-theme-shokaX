# Seiun Waline client snapshot

- Repository: https://github.com/zhangyxXyz/waline (customizations on `dev`).
- The [v1.43.8-seiun release](https://github.com/zhangyxXyz/waline/releases/tag/v1.43.8-seiun) uses source [7cfee8b6](https://github.com/zhangyxXyz/waline/commit/7cfee8b61bb20f1984909735eb5df52e5f55f63b) and client `3.16.3-seiun`.
- Built locally on 2026-12-13 with Node.js 24.20.0 and pnpm 12.3.1. The verified SHA-256 of `waline-client.tar.gz` is `1dc9e029e31e74deaee33e00e38bc49b894cb542f99cd9f6fdcd629ea61b8605`.
- The client only previews new drafts and edits by their original author. UserList is omitted from the theme bundle. The client handles emoji readiness and preview rendering itself.
- After submission or deletion, visible pages reload their authoritative counts and levels. Deleting the active reply/edit target restores the root editor and preserves its draft; failed deletion keeps the current editor and reports an error.
- The SHA-256 of `waline.js` is `75ca059af012df9a5da43e41dd851ecae6d6ea7d50bc059f9a10fecd8b1795d3`.
- Edit/reply drafts and visibility choices are retained separately per comment in page memory. Successful submission clears that draft; account/page changes clear all operation drafts. Top-level public/private modes share one draft; only public mode persists it. hideAdminLevel optionally hides administrator level badges while preserving exclusive labels.
- Editing restores recognized `@waline/emojis` images to emoji tokens, ignoring package version and mirror origin. Unknown images and code examples remain untouched; submission still serializes emoji images for server rendering.
- Optional `levelColors` and `labelColors` accept light/dark text, background and border palettes. Client fields override server level/label colors; unset fields preserve server colors or default styling.
- The `notify(message)` callback routes plain-text editor notices to the theme's copy-style toast. Without a callback, the client retains its browser-alert fallback.
- Edit controls fetch directional visibility permissions and explain denied actions. Draft visibility is local until submission; the server revalidates the revision, audience, ownership and reply tree. Requires the matching server and `assets/migrations/002-visibility-edit.mysql.sql`; old servers disable visibility changes while retaining content editing.
- Administrators can create private top-level comments visible only to administrators, or privately reply to account-owned comments. Server authorization determines the audience; anonymous comments still cannot receive private replies.
- Upload controls follow the public `comment?type=image-upload` server policy. The client disables the upload button, paste and drop uploads until the policy allows them; private comments still cannot upload images.
- The client includes the signed-in user's top-level private-message control. Waline enforces visibility and submission rules.
- Existing client MIT notice is retained in LICENSE. The published release archive also contains a GPL-2.0 license, preserved separately in RELEASE-LICENSE; these are distinct upstream files. Bundled dependency notices are retained in the asset.

Enable with `waline.client: seiun` only against the matching fork server. The default remains `official`. The Seiun build uses the local script and both local stylesheets, fails if any are missing, and adapts only the relative date threshold. Its entry script and stylesheet URLs use the source commit for cache invalidation.

When upgrading, verify `waline-client.tar.gz` against the release's `SHA256SUMS` and check the source commit in `version.json`. Copy the three assets and version file together. Retain the release's license as `RELEASE-LICENSE`. Run `node toolbox/test-waline-snapshot.mjs`, `node toolbox/test-waline-time.mjs` and `node toolbox/test-comment-time.mjs` in the theme directory before rebuilding the blog.

This customized snapshot is intentionally excluded from the blog's `toolbox/resource-localization` downloader. Keep using this local client in normal theme builds; update it separately as part of the Waline customization workflow. Recorded release metadata remains in `version.json` for provenance.
