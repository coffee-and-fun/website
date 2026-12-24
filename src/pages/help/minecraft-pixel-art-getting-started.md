---
new: true
submit: false
layout: templates/help-doc.liquid
title: "Turn any image into Minecraft pixel art"
description: "Upload a picture, pick a grid size, and get a Minecraft pixel art plan you can build. Free, runs in your browser, nothing gets uploaded to a server."
keywords: minecraft pixel art generator, image to minecraft pixel art, minecraft pixel art maker, minecraft image converter, picture to minecraft blocks, Coffee and Fun
url: help/minecraft-pixel-art-getting-started/
isHelp: true
product: minecraft-pixel-art
app: Minecraft Pixel Art Generator
category: Getting started
img: /assets/images/social/help/minecraft-pixel-art-getting-started.png
date: 2026-08-10T12:00:00.000Z
updated: 2026-12-23T18:00:00.000Z
time: 3 min read
related:
  - title: "Grid overlay & the numbered build guide"
    url: /help/minecraft-pixel-art-grid-and-build-guide/
  - title: "Block list, block counts & stacks"
    url: /help/minecraft-pixel-art-block-list/
tags:
  - help
  - minecraft-pixel-art
---

## Step 1: Open the generator

Go to the [Minecraft Pixel Art Generator](/minecraft-pixel-art/). There's nothing to install and no account to make.

The conversion happens in your browser. Your image stays on your device.

## Step 2: Add your image

Select **Choose image**, drop a file onto the page or paste a picture from your clipboard. PNG, JPG and WebP work. Use **Swap image** to pick another photo without leaving the editor.

Portraits, logos, and anything with big flat areas of colour convert best. Photos with a lot of fine detail will lose that detail, because a 48 block wide build only has 48 pixels of horizontal resolution to work with.

> **No image handy?** Select **Try sample** to build the fox from the example.

## Step 3: Pick a grid size

**Width (blocks)** sets how many blocks go in each row. The height is worked out automatically from your image's aspect ratio, so a wide photo stays wide.

Start with a preset or type a whole number from 1 to 128. Tall pictures have a lower maximum width to keep the guide within 160 rows. Crop a tall picture first if you need a wider build.

| Grid width | Roughly what you get | Good for |
|---|---|---|
| 16 | A tiny icon, a few hundred blocks | Signs, banners over a door |
| 32 | Recognisable shapes, chunky | A wall in a small base |
| 48 | The default, detail without the sprawl | Most builds |
| 64 | Faces and text start reading properly | A feature wall |
| 96 | Serious detail | Big survival projects |
| 128 | Maximum detail, tens of thousands of blocks | Creative mode, mostly |

Double the grid width and you roughly quadruple the block count. A 128 wide build off a square image is over sixteen thousand blocks. Check the block total before you decide you're doing it in survival.

**Palette** starts with all 94 blocks. If you have a chest full of wool, choose **Wool** to use only those colours. **Concrete** and **Terracotta** work the same way.

**Skip transparent areas** appears when your image has transparent pixels. The generator leaves squares less than half opaque empty. Clear the checkbox to fill the background with white before matching colours.

## Step 4: Turn dithering on or off

**Dithering** mixes two block colours in a speckled pattern to fake a colour the palette doesn't have. It's off by default.

- **Off**: cleaner, flatter areas of solid colour. Easier to build, easier to read from a distance.
- **On**: smoother gradients and more accurate skin tones, at the cost of a noisier, speckled look up close.

Try both. Skies, sunsets, and photos of people usually look better dithered. Logos and cartoons usually don't.

## Step 5: Save what you need

Look under **Downloads** for three files.

**Pixel art PNG** saves your picture in block colours. Turn on **Show grid** for lines and coordinates. **Block shading** adds a little texture to the colours. It approximates the look of a wall. Turn it off to save flat colours.

**Build guide PNG** numbers the blocks and includes a key. Choose **All blocks** in the guide before saving if you had a single block highlighted.

**Block list TXT** gives you the shopping list with totals and stacks.

The numbers in the build guide match the numbers in the block list, so `#1` on the guide is the first block on the list.

## What the tool does not do

The guide is for placing blocks by hand. It does not export a world, schematic, map or Litematica file.

## Still stuck?

If the preview stays blank after you add an image, the file may not be a format your browser can decode. Re-save it as a standard PNG or JPG and try again.
