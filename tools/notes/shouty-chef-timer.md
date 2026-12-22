# Shouty Chef Timer: build prompt and notes

The page is [src/pages/shouty-chef-timer.liquid](../../src/pages/shouty-chef-timer.liquid).
Paste the prompt below into a coding agent to rebuild it, or to make a big change.
For small edits, skip to [Maintaining it](#maintaining-it).

## The prompt

> Build **Shouty Chef Timer** at `/shouty-chef-timer/` on the Coffee & Fun site.
> Read `AGENTS.md` and `readme.md` first and follow them.
>
> **The idea.** A Pomodoro-style timer with a temper. You choose an interval: 15, 30, 45
> or 60 minutes, or your own. Each time it runs out, a furious chef bursts out of the
> flames and shouts a random insult to send you back to work.
>
> **The loop.** This is the heart of it.
> 1. Start the clock. The flames climb as time runs out.
> 2. At zero he erupts. He keeps shouting, with a new line each time, until you press
>    **Yes, Chef!** Nothing else shuts him up, and he never gives up by himself.
> 3. Pressing it slaps a sticker on the kitchen wall and starts the next round.
> 4. Repeat until you press **I'm finished**. Then the fire goes out and you get one
>    grudging compliment.
>
> **The chef.** Chef Scoville is an original character: a red chilli pepper with a tall
> scorched hat, a huge curled moustache, oven mitts and a ladle. Draw him from scratch as
> inline SVG. Don't use or imitate a real person, a TV show or an existing cartoon in his
> name, face, voice, catchphrases or shape.
>
> **The look.** Die-cut stickers stuck on a tiled kitchen wall.
> - Hot-rod flames in red, orange and yellow with a dark outline, a thick white sticker
>   border and a soft shadow. Draw your own flame shapes.
> - Everything looks cut from coloured paper and moves like stop motion. Use `steps()`
>   timing and swap hand-cut frames. Never glide.
> - Entirely custom, page-scoped CSS. No daisyUI and no Tailwind on this page.
> - No shared header or footer. The page brings its own: a small home link, the title, a
>   lights switch, and three links at the bottom.
> - Teal tiles behind the red and orange, so the fire jumps out. The wall turns
>   hot while he is shouting.
>
> **The writing.** Original lines only, about the work and never about who someone is.
> Kitchen metaphors, short enough to shout. Three heats: Mild (dry), Hot (loud) and
> Inferno (loud, with bleeps). If you type in a task, he demands it by name. Don't repeat
> a line until every line in that heat has been used.
>
> **The sound.** Make every effect in the browser with the Web Audio API, so there are no
> audio files: a flame whoosh, a pan clang, an order bell, a sizzle, a censor bleep. Read
> the lines aloud with a speech voice installed on the device. If there isn't one, mumble
> furiously instead. Voice and kitchen noise each have their own switch.
>
> **Details that matter.**
> - Work from clock times, not a count of ticks. Keep time when the tab is in the background.
> - Respect reduced motion: hold the pose, keep the words. Never flash more than three
>   times a second.
> - Announce the first shout to screen readers and stay quiet for the repeats. Don't move
>   focus.
> - Save settings in this browser. Send nothing anywhere.
> - Works at 320px wide, by keyboard, and in light and dark mode.
>
> **Keep looping until done.** After each pass, build, run every check below, look at the
> screenshots, fix what is wrong and go again. Stop only when all of this is true:
> - [ ] The structure, accessibility, daisyUI and sitemap checks report nothing for the page.
> - [ ] All tests pass, including the ones for this timer.
> - [ ] Lighthouse SEO scores 100.
> - [ ] In a real browser with the clock moved forward: he starts shouting at zero, says at
>       least three different lines without being touched, stops at **Yes, Chef!**, starts
>       the next round alone, and goes quiet at **I'm finished**.
> - [ ] The page logs no errors, and you have looked at every state on desktop and phone,
>       in light and dark.
>
> If the same check fails three times, stop and say what is blocking it. Commit to `main`.
> Don't push.

## Maintaining it

- **Add or change a line** in `LINES` in
  [shouty-chef-timer.js](../../src/assets/js/pages/shouty-chef-timer.js). `{task}` becomes
  what the person typed, `{mins}` becomes the interval ("15 minutes"), and `[bleep]`
  plays the censor tone. Lines with `{task}` are skipped when the task is empty.
- **Change the chef or the flames** in
  [shouty-chef-art.liquid](../../src/_includes/shouty-chef-art.liquid). Poses come from
  `data-state` on `#shouty-chef`, so they still work with motion turned off.
- **Page chrome.** `data-standalone` on `<body>` tells the structure audit that this page
  has its own header and footer. The audit still checks the skip link, title, H1, canonical
  link and structured data. Remove the attribute if the shared header ever comes back.
- **Check it** with `node --test tools/tests/shouty-chef-timer.test.cjs`, then the
  [site checks](../../readme.md#checks).
