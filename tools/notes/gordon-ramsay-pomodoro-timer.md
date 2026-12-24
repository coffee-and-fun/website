# Gordon Ramsay Pomodoro Timer: build prompt and notes

The page is [src/pages/gordon-ramsay-pomodoro-timer.liquid](../../src/pages/gordon-ramsay-pomodoro-timer.liquid).
Paste the prompt below into a coding agent to rebuild it, or to make a big change.
For small edits, skip to [Maintaining it](#maintaining-it).

## The prompt

> Build **Gordon Ramsay Pomodoro Timer** at `/gordon-ramsay-pomodoro-timer/` on the Coffee & Fun site.
> Read `AGENTS.md` and `readme.md` first and follow them.
>
> **The idea.** A Pomodoro-style timer with a temper. You choose an interval: 15, 30, 45
> or 60 minutes, or your own. Gordon interrupts during the round and calls for an answer
> when time runs out.
>
> **The loop.** This is the heart of it.
> 1. Start the clock. The flames climb as time runs out. Space one interruption on Mild,
>    two on Hot and four on Inferno evenly across each round. Skip missed clips after sleep.
> 2. At zero a clip plays. More clips follow until you press
>    **Yes, Chef!** Nothing else shuts him up, and he never gives up by himself.
> 3. Pressing it slaps a sticker on the kitchen wall and starts the next round.
> 4. Repeat until you press **I'm finished**. Show the total focus time.
>
> **The chef.** Keep the Gordon Ramsay cutout still. A click, tap, Enter or Space plays
> another line without changing the countdown. Include the visible fan credit in the
> footer and identify the generated portrait.
>
> **The look.** Die-cut stickers stuck on a tiled kitchen wall.
> - Hot-rod flames in red, orange and yellow with a dark outline, a thick white sticker
>   border and a soft shadow. Draw your own flame shapes.
> - The flames and stickers move like stop motion. Use `steps()`
>   timing and swap hand-cut frames. Never glide.
> - Entirely custom, page-scoped CSS. No daisyUI and no Tailwind on this page.
> - No shared header or footer. The page brings its own: a small home link, the title, a
>   lights switch, a Share button and three links at the bottom. Share only the public
>   URL and title. Keep the task and countdown private.
> - Teal tiles behind the red and orange, so the fire jumps out. The wall turns
>   hot while he is shouting.
>
> **The sound.** Shuffle the twelve local clips from Hell’s Kitchen and Kitchen Nightmares
> without repeating until the set runs out. Match the bubble to each clip, even when
> muted. Show the task separately on the ticket. Mild, Hot and Inferno control volume
> and the pause between clips. Keep the Web Audio kitchen effects on their own switch.
> Only Gordon’s clips and kitchen sounds can play. Keep browser alerts silent.
> Leave any recordings from earlier versions alone. Never open the microphone or play a saved recording.
>
> **Details that matter.**
> - Work from clock times, not a count of ticks. Keep time when the tab is in the background.
> - Respect reduced motion: keep the captions and hold the flames still. Never flash more than three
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

- **Clips.** Put each MP3 in [shouty-chef](../../src/assets/sounds/shouty-chef/) and
  match its filename and caption in `SHOUTS` in [the timer script](../../src/assets/js/pages/gordon-ramsay-pomodoro-timer.js).
  Keep the clip count in the template, tests and [announcement](../../src/pages/blog/gordon-ramsay-focus-timer.md) in sync. Check redistribution rights
  before publishing. The fan credit describes the project.
- **Audio sources.** Short excerpts from Myinstants, trimmed and levelled for the timer.
  [Lamb sauce](https://www.myinstants.com/en/instant/wheres-the-lamb-sauce-60694/),
  [raw](https://www.myinstants.com/en/instant/its-raw-87371/),
  [get out](https://www.myinstants.com/en/instant/gordon-ramsay-you-you-you-15464/),
  [rotten](https://www.myinstants.com/en/instant/gordon-ramsay-rotteeeeennnn-47393/),
  [donkey](https://www.myinstants.com/en/instant/gordon-you-donkey-90239/),
  [smell it](https://www.myinstants.com/en/instant/gordon-ramsay-smell-it-41896/),
  [making me mad](https://www.myinstants.com/en/instant/youre-making-me-mad-14335/),
  [teamwork](https://www.myinstants.com/en/instant/gordon-teamwork-65071/),
  [rubber](https://www.myinstants.com/en/instant/rubber-rubber-rubber-404/),
  [burnt duck and leave it](https://www.myinstants.com/en/instant/gordon-burnt-duck-55779/) and
  [look at this](https://www.myinstants.com/en/instant/look-at-this-gordon-ramsay-87174/).
- **Artwork.** The [still portrait](../../src/assets/images/apps/gordon-ramsay.webp)
  is AI-generated. The [flames and stickers](../../src/_includes/shouty-chef-art.liquid)
  use the page’s motion preferences. The [social preview workflow](../../readme.md#social-previews)
  renders the timer share card and 192px notification icon from the same still.
  Free web tools uses the [flame sticker](../../src/assets/images/apps/gordon-ramsay-sticker.webp).
  The announcement has its own [custom cover](../../src/assets/images/social/blog/gordon-ramsay-focus-timer.png).
- **Page chrome.** `data-standalone` on `<body>` tells the structure audit that this page
  has its own header and footer. The audit still checks the skip link, title, H1, canonical
  link and structured data. Remove the attribute if the shared header ever comes back.
- **Check it** with `node --test tools/tests/gordon-ramsay-pomodoro-timer.test.cjs`, then the
  [site checks](../../readme.md#checks).

### Portrait prompt

The built-in image generator produced the cutout with transparency enabled.
The site serves a WebP copy.

> A single static photo cutout of Gordon Ramsay for a playful unofficial fan-made kitchen timer. Waist up, leaning slightly toward the viewer in an unbranded white short-sleeve chef’s jacket, arms firmly crossed, trademark spiky blond hair, furrowed brow, giving the camera a comically impatient, stern stare. Photorealistic, crisp studio lighting, natural texture. Square framing, whole head and both elbows fully inside the image, tightly cropped at the waist. True transparent background, no border, props, text, logos or shadow.
