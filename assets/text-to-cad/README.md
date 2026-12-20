# text-to-cad → VoxelCraft

This folder is the import bridge for models created with [earthtojake/text-to-cad](https://github.com/earthtojake/text-to-cad).

## Important: where generation runs

text-to-cad is an agent plugin plus a local CAD runtime (the `cad` command). It generates CAD models on a computer where that runtime is installed; it is not a hosted text-to-3D HTTP API that GitHub Pages can call directly. VoxelCraft therefore uses a local export-and-sync bridge. See the upstream installation guide: https://github.com/earthtojake/text-to-cad/blob/main/docs/install.md

## Windows setup

1. Install Codex app or Codex CLI if you want to use its text-to-cad plugin.
2. In PowerShell, install the upstream tool:

   ```powershell
   irm https://www.texttocad.dev/install.ps1 | iex
   ```

3. If the installer did not find Codex, install the plugin from Codex:
   - Open `/plugins`
   - Search for `text-to-cad`
   - Choose **Install Plugin**, then restart Codex if prompted.
4. Clone `anhduyle709-dev/mai-r-p` with GitHub Desktop and open its local folder.
5. Install Node.js 20 or newer, then run from the repository root:

   ```bash
   node tools/blockbench-sync.mjs
   ```

   Keep this terminal open. The watcher accepts both Blockbench and text-to-cad exports.

## Create and import a model

Ask your Codex agent for a model, for example:

> Create a Minecraft Java Edition classic zombie as a blocky six-part character: head, torso, two arms and two legs. Use cube proportions, a green pixel-art skin texture, separate pivot-friendly parts, center it at ground level, face +Z, and export a game-ready GLB named zombie.glb.

Export/download the result as **GLB (.glb)** into:

```text
assets/text-to-cad/inbox/
```

The watcher checks the GLB header, copies it to `assets/models/`, updates `assets/models/manifest.json`, then commits and pushes both files to GitHub. Wait for the terminal to confirm the push; GitHub Pages then serves the asset.

## Supported output and current game behavior

- Use **GLB** for the browser game. STEP/STL/3MF are useful CAD/manufacturing formats but are not loaded by the current Three.js game.
- The current `loadGeneratedModels()` loader places manifest models as display objects in the world. It does **not** yet replace zombie/mob gameplay rigs or automatically play walk/attack animations. That requires a separate runtime-character integration.
- Use unique filenames. Re-exporting the same filename replaces that model's manifest entry.
- Never put API keys, passwords, or private tokens in this folder or in Git.

## Troubleshooting

- If the watcher does not push, check GitHub Desktop sign-in and run `git push` manually in the repository.
- If a model is not loaded, confirm the file starts with the GLB magic header `glTF`, check `assets/models/manifest.json`, and wait for GitHub Pages deployment.
- Do not upload the whole text-to-cad source repository into VoxelCraft; install its runtime/plugin on the local agent machine instead.
