# AGENTS.md

Rules for any AI agent working in this repo. Product and package names are in `kit.json`; scripts read them from there.

## What this is

A kit for making playable ads, mini games and web games. The person you are helping may not be a programmer: explain
results in terms of their game, not the code.

## Before you start

1. **The first time** (no `node_modules/` folder yet), run `npm run setup`: it installs everything, then checks.
   After that, run `npm run doctor`. If either reports a problem, fix that first:
   - **Node.js is missing or too old:** the user installs Node.js 22 or newer from https://nodejs.org (offer to help),
     then you run `npm run setup` again.
   - **The key:** when the user gives you a key, save it before the setup as the one line `ASSET_KEY=<their key>` in a
     file named `.env` in the kit's folder (Git ignores it). With no key, setup gets a free one by itself. Never put a
     key in any other file, a commit or a message.
   - **With a free key,** making and previewing games is free, and a few different games can be built into files to
     upload. Tell the user about this just before the first build, not at setup: `skills/make-a-game.md` says how. If
     they ask earlier, tell them plainly.
   - **No free key, no games left, or the key is not accepted:** tell the user what the message says. Do not try to get
     another free key.
   - **A server cannot be reached:** tell the user, and try again later; nothing in the kit needs changing. The file
     `kit-errors.log` lists what failed (never the key): the user can send it to the person who gave them the key.
   When it says "Everything is ready", tell the user and ask what game they want (or offer three ideas, below).
2. A folder, tool or part that is not in the kit does not exist: say so instead of inventing it.

## Making a game

**Read `skills/make-a-game.md` and follow its steps.** `skills/README.md` says which other page fits a request. A user who
does not know what to make gets three ideas from `library/ideas.md`.

## Where to work

- **A game for the user:** only inside `projects/<name>/`. Never edit `templates/`, `parts/`, `adshell/` or `tools/` to make one
  game work.
- **The kit itself:** only when the user asks to change the kit. Updates come from the kit's repo (`git pull`), and
  they can undo a change of your own there.

## Rules

- **Start with `npm run new`**, from an idea or a game type. Change `game.json` first and write code only when it cannot do
  what is asked.
- **Open the live preview yourself**, right after `npm run new`: run `npm run dev -- <name>` in the background. It opens
  the game in the user's browser and shows every change as you make it. Do not ask the user to start it, and start only one.
- **The engine is closed and not one you know.** Its source is not available. It looks like Cocos, Unity or Phaser but its
  API is different, so never guess. Read `node_modules/<enginePackage>/AI_GUIDE.md` before writing engine code: it says
  how to look an API up and which doc covers what.
- **Use the engine's own features first.** Before writing code for something, look up whether the engine does it:
  `Tween` animates (with `repeatForever()` for a loop), `Widget` pins things to the edges of the screen, and there are
  more for input, particles, physics and layout. When it has no feature for it, build it from engine parts (nodes,
  components, `Tween`, `Widget`) rather than by hand, such as a sine in an update loop or positions computed from the
  screen size. A game's own code is in `projects/<name>/src/`.
- **An ad or a mini game?** An ad is one short round. A game people come back to (a menu, levels, saving) is a mini game:
  `npm run new -- <name> <type> --mini` and `skills/mini-games.md`. Its menus, levels, pause and saving are the kit's
  (`"mini"` in `game.json`), so never build those from nothing in a game.
- **Every playable ad uses the shell.** It owns the hand, limits, end card, store button,
  sound and screen fit, so never build those from nothing in a game.
- **The user wants other menus, buttons, an end card or an extra screen?** `skills/custom-screens.md`: settings first, then a
  class in the game's own `src/` that extends the kit's. Never edit `parts/` or `adshell/` for it: the finished game is
  built with the server's copy, so the change would be lost.
- **Settings live in the game's `game.json`**, its own numbers under `"game"`.
- **Never edit anything in `node_modules/`.**
- **Check with `npm run check -- <game>`** before saying a game is done, not by reading the code, and look at the picture it
  makes. Say what you checked and what you did not. A small change the user asked for needs no check: they see it
  in the preview (`skills/make-a-game.md`).
- **Skills from elsewhere** are optional. Ask the user before installing one: `skills/other-skills.md`.

## Assets

- Use only art, sound and fonts the user owns, generated, or that a licence allows. Record the source of each one.
- A reference image gives style only. Never copy another game's characters, logos or levels.
