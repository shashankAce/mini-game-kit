# When an update changes a function

Read this when a game worked before and, after `git pull` or on the build server, says that a function or setting is
missing or wrong.

We keep every function and setting of the kit and the engine working, so an update should not break a game. When a change
cannot be avoided, it is in the table below.

1. In the kit's folder run `git pull`, then `npm run setup`.
2. Run `npm run check -- <game>`. It names what is missing and where.
3. Find the old name in the table, and change it in the game's own files: `projects/<name>/src/` and `game.json`.
4. Run the check again, then `npm run build -- <game>`.

Not in the table? Do not guess the new name. Look it up in `parts/`, `adshell/` or
`node_modules/<enginePackage>/AI_GUIDE.md`. If it is not there either, tell the user, and send the person who gave them
their key the file `kit-errors.log`.

| Date | Old | New |
|---|---|---|
| | Nothing has changed yet | |
