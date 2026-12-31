# Mini Game Kit

Make playable ads, mini games and web games with your own AI.

- **Playable ads:** one short round with a store button, ready for 11 ad networks.
- **Mini games:** a start menu, levels with stars, endless play, saved progress and pause, for your website.

You clone this repo, open it in your AI coding tool (VS Code with Claude Code, Codex, Cursor and similar) and describe the
game you want. Everything runs on your own computer, with your own AI subscription. It works the same on Windows and Mac.

> **Early access.** The kit is free to start with, and you do not need to ask for anything.
> Setup gets your computer a free key by itself. With it, setup downloads Mini Game Engine, pictures and 3D models come
> from our asset server, and the files you upload to ad networks are made on our build server.

## Start

**This kit is made to be used by your AI.** You talk; your AI reads the kit's rules (`AGENTS.md`) and skills, sets
everything up, makes the game, shows it to you live in your browser, plays it to check it and makes the upload files.

You need:

- [Node.js](https://nodejs.org) 22 or newer, and [Git](https://git-scm.com)
- [Google Chrome](https://www.google.com/chrome/) or Microsoft Edge: the kit plays your game in it to check it (Safari
  cannot be used)
- an AI coding tool: VS Code with Claude Code, Codex, Cursor or similar

Then:

1. **Clone this repo** (the green **Code** button above) and **open its folder** in your AI coding tool.
2. **Tell your AI:**

   > Set up this kit.

   It installs everything, gets your free key and checks that everything works. This takes a few minutes the first time.
3. **Tell it what you want**, for example:

   > Make me a quiz game about animals for kids.

   > Make me coffee-rush for my bakery. Our colour is orange and the button should say "Order now".

   > Make me a fruit matching game for my website, with levels and saving.

   Not sure what to make? Ask: *"Show me three game ideas."* All ideas are in [library/ideas.md](library/ideas.md).

### What is free

Making, previewing and checking games is free. The free key also builds your first 3 games into files to upload, and you
can build each of them again (up to 30 times) while you finish it. Each build tells you how many are left and how to get
full access. Your key and your games stay the same then.

To give one free key to each computer, setup sends our server a code made from your computer's id (a hash). It does not
hold your name, your files or the id itself.

### If you were given a key

Tell your AI: *"Set up this kit. My key is ..."*. The key is yours: keep it to yourself. Your AI saves it in a file named
`.env`, which Git ignores. If you would rather not paste it into the chat, make that file yourself in the kit's folder,
with the one line `ASSET_KEY=<your key>`.

## Doing it yourself

Everything your AI runs, you can run too:

```
npm run setup                         # installs everything, then checks (run it after an update too)
npm run doctor                        # checks only: says what is missing and how to fix it
npm run new -- my-game coffee-rush    # a new game in projects/my-game, from an idea or a game type
npm run new -- my-game fruit-match --mini   # the same as a mini game: a menu, levels, saving, pause
npm run dev -- my-game                # play it in a browser
npm run check -- my-game              # plays it by itself, saves pictures of every screen (full access: makes the upload files too)
npm run build -- my-game google       # only makes the file to upload: google, meta, applovin, unity, web or all
```

The engine on your computer runs games only on your own computer (the live preview). The files you upload to ad networks
or a website come from `npm run build`.

## Update

Update at least once a month: a copy of the kit stops working with the servers 30 days after a newer one
comes out, and then says it is too old.

```
git pull
npm run setup
```

Your games are in `projects/`, which Git ignores, so an update never touches them.

## If something fails

When a call to our servers fails, the kit notes it in `kit-errors.log` in the kit's folder (the time, the call and the
message, never your key). Send that file to us when you ask for help.

## What is where

| Folder | What it holds |
|---|---|
| `projects/` | Your games. Ignored by Git, so updating the kit never touches them |
| `templates/` | Empty: `npm run new` gets the game type it starts from from the build server |
| `adshell/` | The parts every playable ad shares: tutorial hint, end card, call to action |
| `parts/` | Pictures, colours, backgrounds, sounds and effects every game can use |
| `skills/` | Step-by-step instructions your AI reads |
| `tools/` | Setup, checks and building |
| `library/` | Game ideas, and pictures of everything in `parts/` |
| `engine/` | The engine setup downloaded |

## Licence

Free to use for making your own games, also paid ones; the games you make are yours. The kit and the engine may not
be shared, changed or resold. The kit: [LICENSE.md](LICENSE.md). Mini Game Engine:
[ENGINE-LICENCE.md](ENGINE-LICENCE.md).
