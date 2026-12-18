# Coffee and Fun

This is a repository for the Coffee and Fun project.

## Social previews

Include `social-preview.liquid` once in the page head with a short `previewTitle`. Blog posts use their `title` by default. Set `socialTitle` in the post’s front matter to give a long headline a shorter version for the artwork. The visible article heading and search title stay independent.

Each 1200 × 630 preview uses the homepage lettering, Coffee & Fun logo, and margin sketches. Product pages and their guides use the app icon from the page. Tools use their SVG mark. A new post uses its original artwork until its preview is generated.

After adding a page or changing a title or drawing, run these commands from the repository root.

```sh
npm run build
npm run social
npm run build
```

The first build supplies the page titles and paths. The second copies the new previews into the local site. Commit the images under `src/assets/images/social/` so deployments can serve them without rendering graphics. The generator keeps the article artwork, podcast feed cover and episode images separate.
