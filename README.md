# VS Code, with a side bar that hides itself and opens over the editor

<!-- modjolt:generated start -->
<img src="images/modjolt-mark.png" alt="ModJolt" width="160">

**Official [ModJolt](https://github.com/modjolt/modjolt) mod.** ModJolt: you describe the feature you want in an app, Claude Code builds it, and ModJolt keeps it working when the app updates. Not endorsed by Microsoft or the VS Code project.

![VS Code with the sidebar-autohide mod, twice: with the side bar hidden, the editor takes the full width; with the pointer on the activity bar, the Explorer opens over the editor and the code underneath stays in place](images/sidebar-autohide.png)

A primary side bar that hides itself in [VS Code](https://github.com/microsoft/vscode) **1.151.0**. Rest the pointer on the activity bar and the side bar opens **over** the editor: your code does not move or rewrap. Move away or click in the editor and it hides again.

```json
"workbench.sideBar.autoHide": true
```

[599 people asked for this](https://github.com/microsoft/vscode/issues/3742), and the request has been open since March 2016 (counted on 2026-12-19).

**Get it.** Code - OSS 1.151.0 with this mod, next to your VS Code (your settings and extensions are not touched). On Linux x64:

```bash
curl -fsSL https://github.com/modjolt/vscode-sidebar-autohide/releases/download/v1/code-oss-sidebar-autohide-linux-x64.tar.gz | tar xz && ./VSCode-linux-x64/code-oss
```

[All downloads](https://github.com/modjolt/vscode-sidebar-autohide/releases/latest): Linux x64, macOS (Intel; on Apple silicon it runs through Rosetta 2) and Windows x64. It is Code - OSS, not Microsoft's build: no Microsoft branding, telemetry or extension marketplace.

**Asked for in** [vscode #3742](https://github.com/microsoft/vscode/issues/3742).

## Install

**Runs on macOS.** Its checks need a browser, so they do not run on a Mac: ModJolt adds the mod and marks it NOT CHECKED ON THIS MAC. Not tried on Linux yet.

**1.** Once, in Claude Code:

```text
/plugin install modjolt --marketplace modjolt/modjolt
```

**2.** Paste:

```text
Give me microsoft/vscode with this exact mod: https://github.com/modjolt/vscode-sidebar-autohide/tree/22ff4d3361ae4584636d3aa31215db0ac8561cf4/sidebar-autohide and nothing else. Use ModJolt from its Claude Code plugin; if ModJolt is not installed, stop and ask me to run /plugin install modjolt --marketplace modjolt/modjolt first. Use a fresh copy of the VS Code version the mod names. VS Code needs Node.js 24.22.3 and pnpm (corepack enable) on PATH before the install. After the install and before the import, run pnpm run build-fast once in that copy: it builds plain VS Code with VS Code's own command, outside ModJolt's isolation, and without it the import fails, because a first build writes files the isolation refuses. Then set the build command with modjolt config build 'mkdir -p .build/bin && corepack enable --install-directory .build/bin pnpm && PATH="$PWD/.build/bin:$PATH" node build/next/build-fast.ts'. Ask me to approve in a terminal where node -v prints v24.22.3. If the approval says the build folder could not be brought up to date, run pnpm run build-fast once more, with that Node.js, before the import. Show me what the mod changes and stop for my own approval before any third-party code runs. Then open the working app.
```

Nothing from the mod runs until you approve it in your own terminal. The link is pinned to commit `22ff4d3361ae4584636d3aa31215db0ac8561cf4`.

## What it does and does not do

**Opens** when the pointer rests on the activity bar for a moment, when you click a view's icon, or with a key that shows a view, such as `Ctrl+Shift+E` (`Cmd+Shift+E` on a Mac) for the Explorer or `Ctrl+B` to toggle it. It opens at the width the side bar last had, over the editor, with a shadow. The editor keeps its place and width.

**Hides** when the pointer leaves it for the editor, when you click outside it, or when the focus moves outside it (opening a file from the Explorer with the keyboard, for example). It stays open while it has the keyboard focus.

**Setting.** `workbench.sideBar.autoHide`, off by default. Off, the side bar works as before. Turned on, the side bar hides at once. Turned off while it is open, it goes back beside the editor. It works with the side bar on the left or on the right.

**Limits.** Only the primary side bar, not the secondary side bar or the panel. You can't drag the overlay's edge to resize it: turn the setting off, resize, and turn it on again. With the activity bar moved to the top or hidden, the side bar opens with a view's key or `Ctrl+B` only, as there is nowhere to rest the pointer. It is a change to the source, so it works in a VS Code you build yourself (Code - OSS), not in the one downloaded from Microsoft. Code - OSS does not come set up for Microsoft's extension marketplace.

**Without ModJolt.** It is an ordinary patch. With Node.js 24.22.3 and pnpm:

```bash
git clone --depth 1 -b 1.151.0 https://github.com/microsoft/vscode.git vscode-sidebar-autohide-app
cd vscode-sidebar-autohide-app
curl -fsSL https://raw.githubusercontent.com/modjolt/vscode-sidebar-autohide/main/sidebar-autohide/patch.diff | git apply
pnpm install --frozen-lockfile
pnpm run build-fast
./scripts/code.sh
```

**Until now** there were extensions such as [Auto Hide](https://marketplace.visualstudio.com/items?itemName=sirmspencer.vscode-autohide) by sirmspencer, which close the side bar when you click in the editor. An extension can only show and hide the side bar beside the editor, so the code moves each time; showing it over the editor takes a change to VS Code itself.

**Tests.** The checks start VS Code's own server, open it in Chrome and use real pointer and key events. With the setting on: the side bar starts hidden and the editor starts at the activity bar; resting the pointer on the activity bar opens it over the editor (the editor's position and width are measured, and do not change), the Explorer lists the folder, the side bar stays while the pointer is over it and hides when the pointer moves to the editor. `Cmd/Ctrl+Shift+E` opens it with the focus in the Explorer; it stays open while focused; a click in the editor hides it and gives the editor the focus. A guard checks that without the setting the side bar stays beside the editor. VS Code's type check and its linter (oxlint) pass, and the four other VS Code mods' checks still pass with this one.

**Create.** Ask Claude to extend this mod and keep these checks. That stays on your machine until you share it.

**Share.** A mod you publish is a community mod under your name. It is not an official ModJolt mod.

## Checks and the tested code

| | Application runtime | Check record |
|---|---|---|
| macOS | Native. Installed, built and the feature tried on a Mac, 2026-12-19, with ModJolt 0.4.0-rc.6. | Its checks need a browser and do not run on a Mac when you add the mod. They passed on the maintainers' Mac when the mod was saved, 2026-12-19. Code: VS Code 1.151.0, mod tree `22ff4d3361ae4584636d3aa31215db0ac8561cf4`. Evidence: `sidebar-autohide/images/sidebar-autohide.png` in that tree. Checks: `hover`, `keys` and `stock-unchanged`. |
| Linux | The app can run on Linux. | Not recorded. |

Checked with Node.js 24. Node.js 24.22.3 and pnpm. VS Code is large: about 5 GB on disk, and about 5 minutes to install and build on the Mac it was tested on. The download at the top needs neither Node.js nor ModJolt.

## Licence

Independent mod, not endorsed by Microsoft or the VS Code project; the code change follows VS Code's MIT licence ([UPSTREAM-LICENSE](sidebar-autohide/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

Made with [ModJolt](https://github.com/modjolt/modjolt). Make the feature. Keep the change. Share the feature, not the fork.
<!-- modjolt:generated end -->
