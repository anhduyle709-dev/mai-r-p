# VoxelCraft – Minecraft-inspired browser game

A GitHub Pages-ready 3D voxel sandbox built with Three.js.

## Run
Open `index.html` through a static web server, or publish the repository with GitHub Pages (Settings → Pages → Deploy from a branch → main / root).

## Controls
- WASD: move
- Mouse: look
- Left click: mine blocks / attack mobs
- Right click: place selected block
- Space: jump (creative: fly up)
- Shift: creative fly down
- E: inventory and crafting
- 1–9 or mouse wheel: hotbar
- Escape: pause / release mouse

## Features
- Creative and survival modes
- Procedurally generated voxel terrain, trees, ores and water
- Pixel-art block textures generated locally in the browser; the four supplied textures are embedded in `game.js`
- White block selection outline
- Hotbar, inventory, crafting recipes
- Zombies, cows and pigs
- Day/night lighting, shadows, fog, animated water shader
- Local save button for the current world snapshot

## Notes
This is an expanding Minecraft-inspired prototype, not a complete clone of every official Minecraft feature. It currently has no online multiplayer, full crafting-table progression, portals, redstone, bosses, or complete survival food/armor systems. Three.js is loaded from jsDelivr and Google Fonts are optional; internet access is required for the 3D library.


## Troubleshooting
The HTML includes an import map for the `three` bare module specifier used internally by `PointerLockControls`, and an inline favicon so the browser does not request `/favicon.ico`.
