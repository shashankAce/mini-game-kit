# Mini Game Kit

Make playable ads, mini games and web games with your own AI.

You clone this repo, open it in your AI coding tool (VS Code with Claude Code, Codex, Cursor and similar) and describe the
game you want. Everything runs on your own computer, with your own AI subscription. It works the same on Windows and Mac.

> **Early access.** The kit needs a key you get from us. With it, setup downloads Mini Game Engine, pictures and 3D
> models come from our asset server, and the files you upload to ad networks are made on our build server.

## Setup

1. Install [Node.js](https://nodejs.org) 20.19+ or 22.12+, and [Git](https://git-scm.com).
2. Clone this repo and open its folder in your AI coding tool.
3. Make a file named `.env` in the kit's folder, with the key you were given:

   ```
   ASSET_KEY=<your key>
   ```

4. Run:

   ```
   npm run setup     # downloads and installs the engine, then checks everything
   npm run doctor    # checks only: says what is missing and how to fix it
   ```

Keep `.env` to yourself: the key is yours. Git ignores the file.

## Make a game

Not sure what to make? Look through [library/ideas.md](library/ideas.md): every game there is finished, and grouped by the
kind of brand it suits. Then tell your AI, for example:

> Make me coffee-rush for my bakery. Our colour is orange and the button should say "Order now".

Or do it yourself:

```
npm run new -- my-game coffee-rush    # a new game in projects/my-game, from an idea or a game type
npm run dev -- my-game                # play it in a browser
npm run check -- my-game              # plays it by itself, saves pictures of every screen and makes the upload files
npm run build -- my-game google       # only makes the file to upload: google, meta, applovin, unity, web or all
```

The engine on your computer runs games only on your own computer (the live preview). The files you upload to ad networks
or a website come from `npm run build`.

## Update

```
git pull
npm run setup
```

Your games are in `projects/`, which Git ignores, so an update never touches them.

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

Not chosen yet, so no rights are granted for now. The kit and Mini Game Engine will have separate licences.
