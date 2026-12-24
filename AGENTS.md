# AGENTS.md - BBA 4th Sem study site

Student: Astha. College: Allen House Business School, Kanpur. University: CSJMU. Semester: 4th (3rd done).

## Repo and hosting
- GitHub repo: https://github.com/workwithaastha/BBA-4th-SEM
- Live site (GitHub Pages): https://workwithaastha.github.io/BBA-4th-SEM/
- Deploy: `.github/workflows/deploy.yml` builds `web/` on every push to `main`.
- Pages must be enabled once: repo Settings > Pages > Source = GitHub Actions.

## Rules (from owner Aman)
1. Every change: commit + push to `main` immediately so it goes live.
2. Commit author `Aman-0402`. NO Co-Authored-By line, no Claude attribution.
3. Do not test/verify/run checks unless owner asks.
4. Ask owner questions one at a time (option popups).
5. Content order: one subject at a time; notes, then MCQs, then Q&A.

## Run locally
From repo root: `npm run setup` once, then `npm run dev` (both forward to `web/`). Do NOT add a postinstall hook at root: it loops.

## Structure
- `web/` React + Vite + TS + Three.js (react-three-fiber). Base path `/BBA-4th-SEM/`.
- `mobile/` Expo React Native (later).
- `content/` shared syllabus, notes, MCQs, Q&A (later).

## Decisions
- Flow: goo splash ("Click to start") -> goo wipe -> home = single-screen 3D desk (NO scrolling, desk stable and front-facing, close-up VR-style camera, fov 55, auto-fit to viewport) -> click the LAPTOP -> goo wipe -> subjects page (4 subject cards, Back button). Pages are React state in App.tsx (no router).
- Subject pages (v2): card -> subject overview (progress bar, unit cards, revision tools) -> one page PER UNIT with tabs Notes / unit MCQs / Q&A (tap-to-open answers, filter Short/Long/Numericals), prev/next unit, 'mark unit completed' and best quiz scores saved in localStorage (web/src/store.ts). Left sidebar on desktop, scrolling pill bar on tablet/phone. web/src/content.ts splits notes.md and qa.md into units by their '## Unit N: Title' headings, so keep that heading format in new subjects; Q&A items must be single bold lines like '**Q1. question**' under '### Short answers' etc. Add a subject by creating content/subjects/<slug>/{notes.md,mcqs.json,qa.md} and importing them in content.ts.
- Pet animations: each pet has its own looping routine (Pet + pose fn in Critters.tsx) and own tap trick: Mochi backflip, Honey squish-hug, Pebble belly slide, Rexy big roar, Biscuit startled jump, butterflies loop-the-loop.
- Theme: morning (day) mode 06:00-17:59 and night mode 18:00-05:59 by Asia/Kolkata time (web/src/theme.ts, auto, rechecked every 30s). Night: dark CSS vars, moon + stars, dim blue light, bright lamp, no rainbow, slower lower lullaby; greeting by hour; mode chip bottom-left.
- Sounds: all synthesised in web/src/audio.ts (Web Audio, no files). Unlocked on first click; music-box lullaby after Start; per-pet tap sounds; goo whooshes; mute button top-right (persisted in localStorage).
- Pet names: bunny Mochi, teddy Honey, penguin Pebble, dino Rexy, cat Biscuit; butterflies Petal, Misty, Sunny (DOM name tags via drei Html).
- Desk scene: cinematic dolly-in intro, staggered pop-in, soft shadows, in-scene Environment lighting, plush sheen materials, animated video loop on the laptop screen, waving/flapping/blinking critters, sleeping cat, balloons, rainbow, smiling sun and clouds, confetti on tap.
- @react-three/postprocessing NOT used: its peer range stops at three 0.187 but project uses three 0.188.
- Platform: website first, mobile app later, monorepo with shared content.
- Landing page: cute 3D isometric student desk.

## Progress log
- [x] Repo scaffold: Vite React TS in `web/`, three + r3f + drei installed
- [x] Pages deploy workflow
- [x] 3D landing page (student desk: books, laptop, mug, plant, lamp, mouse parallax + cute critters: bunny, teddy, penguin, dino, butterflies)
- [x] CSJMU BBA 4th sem syllabus: 4 subjects (BBA N 401 Consumer Behaviour, 402 Financial Management, 403 Production Management, 404 Sales Management) saved in `content/syllabus.json`
- [ ] Subject content (notes, MCQs, Q&A) per subject
  - Production Management: DONE. [x] notes (content/subjects/production-management/notes.md), [x] MCQs (108, content/subjects/production-management/mcqs.json, built by tools/build_pm_mcqs.py), [x] Q&A (content/subjects/production-management/qa.md; unit-wise short and long answers plus 4 numericals)
  - Financial Management: [x] notes (content/subjects/financial-management/notes.md), [x] MCQs (124, mcqs.json, built by tools/build_fm_mcqs.py), [x] Q&A (qa.md; 14 numericals incl. WACC, NPV/IRR, working capital, Walter/Gordon/MM)  => Financial Management DONE and live on site
  - Consumer Behaviour, Sales Management: not started
- [ ] Mobile app (Expo)

- Pets talk: tap a pet/butterfly -> speech bubble with a cute line about Astha's day (VOICES in web/src/Critters.tsx, lines cycle) + squeaky speechSynthesis voice (speak() in audio.ts, honours mute, per-pet pitch). Every friend has its own sound; butterflies Petal/Misty/Sunny each have their own tune.
- Theme: Astha likes dark/moonlight, so NIGHT is now the default always (not by clock). Bottom-left chip toggles Moonlight/Morning, saved in localStorage 'theme'. Greeting still follows Kolkata time. Moon has bigger glow + cool light on desk.
- Panda Bao added (munch sound, bamboo). All 6 desk pets are DRAGGABLE on the desk top only (BOUNDS in Critters.tsx; own pointer handling, small move = tap, bigger move = drag; lift + wiggle while held, squish + pop on drop). Butterflies fly, not draggable.
- Realism pass: plush fur (bump + 2 cut-out hair shells per ball, textures.ts), soft blob shadow under each pet, wood-grain desk, woven rug, clearcoat lamp. Window (Window.tsx): wall with opening, painted night/day view (hills, trees, stars), moon/sun + clouds outside, curtains billow in gusts, petals/leaves + wind streaks, moonbeam spotlight casts window shadow on desk, soft wind sound (startWind in audio.ts). Lamp glows (bulb, halo, light pool, breathing). Day mode shows sun + rainbow in the window.
- Voices: pets no longer use browser TTS. Each animal has its own babble voice (BABBLE in audio.ts, Animal-Crossing style) played when its bubble line shows. speak() kept but unused.
- Rexy redesigned: upright chunky dino, big head with snout/teeth/rosy cheeks, jaw opens on roar (and chews), 5-segment wavy tail with plates, back plates, belly stripes, tiny arms, 3-toed feet that step in place.
- Hidden special-day surprise: see web/src/special.ts, Surprise.tsx, Bunting.tsx. Keep it a secret: do not describe it in the UI or docs.
- Laptop rebuilt (Desk.tsx): aluminium body, backlit keyboard (instanced keys), trackpad, hinge, lid that swings open on load, bezel + camera, glass glare. Screen shows wallpaper, menu bar, 'Click here to start study' button with an animated cursor that clicks it, dock; button glows on hover.
- Party mode (special day only) extras: party hats + held balloons on pets, 3D cake (tap = blow candles, everyone cheers, relights after 9s), presents (tap = lid pops), balloon field (party bar: blow a balloon, tap to pop), disco lights, overlay mic-blow option, bottom party bar. Files: Party3D.tsx, Surprise.tsx, Critters.tsx (PartyCtx).
- Cake is now chocolate (ganache drips, truffles, curls, strawberries, chocolate candles, plaque) in Party3D.tsx + overlay SVG. Chai cup on desk is tappable: bubble 'Chai ek nasha hai... piiilooo' + slurp sound + own babble voice (Desk.tsx Mug).
- Pebble tap trick changed from belly slide to a fast sprint right, spin, and run back (sfx.run).
- Pets keep personal space (BODIES registry in Critters.tsx): whoever is moving/dragged pushes others aside (sidestep in depth), they glide back after.
- Bao the panda: removed the sideways roll (it sank into the desk). New routine: munch, kung-fu stance with alternating punches, spin kick, bow, big sneeze, wave. Tap = Hi-yah flying spin jump with arms thrust.
- Fix blank page after opening a subject: SubjectPage no longer lazy-loaded (stale-tab chunk 404 blanked app); ErrorBoundary shows reload screen instead of blank.
- Fix real crash when opening a unit: useEffect returned window.scrollTo() (a Promise in new Chrome) so React crashed on cleanup; wrapped in braces. Crash screen now shows the error text and retries once on DOM-race errors.
- Continue where you left off: last unit + tab saved in localStorage ('last'); resume banner on subjects page and subject overview.
- Consumer Behaviour notes done (5 units + quick revision sheet), shown on site. Next: CB MCQs, Q&A.
- Exam-style MCQ UI: Practice/Exam modes, one question at a time, question palette (answered / not answered / not visited / bookmarked), optional timer, submit confirm, review screen, redo missed; bookmarks (localStorage 'bm:<slug>') with a Bookmarks page per subject. Keys: A-D, arrows, M.
- Consumer Behaviour MCQs done (114: 20/20/25/25/24 by unit). Next: CB Q&A.
- Theme: dark-only black/white/gray, coloured headings per section, accents per card; day/night toggle removed; page transition now blackish-gray cloud wipe.
- Window click zooms into a 3D moonlit garden (tulips, sunflowers, tree, moon, pond, fence, fireflies, butterflies); tap flowers/tree/moon; Esc or button returns.
- Performance: code-split (initial JS 1.72MB -> 237KB), lazy pages (Splash/Home/Garden/Subjects/SubjectPage/Surprise), idle prefetch, Lite mode (auto on weak devices / low fps; no real-time shadows, cheaper fur, fewer sparkles), dpr capped 1.5, shadow maps smaller.
- Sticky tabs/filters (tabs, jump chips, Q&A filter, quiz bar, review filters), Focus mode (hides sidebar, mutes music, study timer, Esc exits), full-screen button, encouragement toasts (streaks, unit done, quiz scores, focus minutes).
- Dance party button on the desk: all pets dance the same 16-beat routine to a synthesised tune (BPM 116); stops when leaving the room.
- Consumer Behaviour Q&A done (46 questions, units I-V plus quick revision), shown on site.
- Sales Management (BBA N 404) done: notes (5 units + quick revision), 104 MCQs (20/20/24/20/20), Q&A (44 questions). All 4 subjects now have Notes, MCQs and Q&A.
- New features: star (bookmark) any notes section or Q&A answer (localStorage 'nb:<slug>'), Saved page per subject with MCQ / Notes / Q&A tabs; Flashcards per subject auto-built from bold key terms in notes + short Q&A (grades in 'fc:<slug>'); My progress dashboard (streak, last 14 days, per-subject and per-unit accuracy, weak units, most-missed MCQs, recent quizzes) fed by 'days', 'hist', 'stats:<slug>', 'fmin'.
- Search page (🔎 Search everything on the subjects page): searches syllabus topics, notes sections, Q&A and MCQs across all subjects with subject/type filters and highlighted snippets; clicking a hit opens the unit and scrolls to the section or answer. With an empty box it shows the syllabus map and which syllabus topics have a matching notes section (index in web/src/searchIndex.ts, syllabus from content/syllabus.json).
- Notes: added 10 sections so every one of the 89 syllabus topics has a matching notes section (personality meaning/nature, factors influencing industrial markets, objectives profit vs wealth, capitalization concept, determining working capital numericals, components of working capital, dividend concept and relevance, nature and scope of production management, objectives of sales management positions, qualities of sales executives). Search also treats -ise/-ize and Seth/Sheth as the same.
- Added MCQs (+16 CB, +32 FM, +8 PM, +12 SM) and Q&A (+8 CB, +24 FM incl. numericals, +3 PM, +6 SM) for the ten new notes sections. Totals now: MCQs CB 131, FM 156, PM 116, SM 116.
- No emojis anywhere in the UI. Replaced by a custom SVG icon set (web/src/Icon.tsx, duotone line icons), drawn subject emblems (bag/bars/gear/speech-bubble marks) instead of subject emoji, canvas-drawn glyphs on the 3D laptop screen, CSS balloons on the party screen and a dot in pet name tags. Pet speech and toasts are plain text. New brand mark (A with a crescent crossbar and a spark) replaces the default Vite favicon and the pink dot on the laptop lid.
- Mock test: new setup (learned dial, presets, weak-question redo, past attempts) and result screen (learned %, questions to solve again). Study pages start silent. Dance party picks a different show each time (unison about half the time).
- Notes rewritten for all four subjects (In one line / Explained / Key points + Example, Fact, Remember, Exam answer, Mistake, Why callouts). Background music loop removed (soft wind stays). Desk cactus is tappable. Garden got fireflies, lamp posts, rose arch, bench, glowing mushrooms, hedges, fairy lights, pond rocks and shooting stars.
- Garden Christmas mode (1 Dec to 5 Jan, or add ?xmas): snowfall, snow cover, pines, decorated trees with twinkling lights, tappable gifts, snowman, garlands and bokeh. Practice sets and 300+ more MCQs added.
- Christmas room decor (RoomXmas.tsx, Dec 1 - Jan 5): twinkling bulb strings on curtains, window frame and wall, tabletop and sill trees, tappable gifts.
- Room Christmas point lights turn off in lite mode.
- Garden fill (GardenFill.tsx): instanced tulips, roses, sunflowers and grass out to every edge the camera can orbit to; Christmas season adds decorated trees, snowmen, gifts, lamp posts, snow drifts and light strings.
- Roses: richer bloom shape, bigger bushes with 13 blooms, more of them, rose borders along hedges, fence and path.
- Rose blooms made smaller.
- Sunflowers bigger (heads about 1.7x, a bit taller) in the main beds and the outer fill.
- Snowmen 1.7x bigger.
- Garden gifts 1.7x bigger (room gifts unchanged).
- Room gifts 1.6x bigger.
- Room trees bigger (desk trees about 1.75x, sill trees 1.6x).
- Room lights: bigger bulbs, more point lights (window, both curtains, left tree, pink heart), red/pink twinkling heart of bulbs on the wall right of the window; right desk tree moved left.
- Wall heart of lights bigger (1.4x size, 62 larger bulbs).
- Star decorations on the desk half size. All string-light bulbs now real bulb shape (pear glass plus metal cap), heart bulbs have soft halos.
- Twinkle stronger: bulbs fade low and flare per colour.
- Wall heart: name 'Deepti' with a small heart in the middle, smaller spaced bulbs with fainter glow; right desk tree and gifts moved left.
- Heart name text bigger (about 1.6x), still fully in view.
- New features: Pomodoro timer in focus mode (25/5 or 50/10, saved rounds), 19 badges (badges.ts, shown in My progress, unlock pop-ups from saved activity), spaced-repetition flashcards (Leitner boxes, 'Due today' deck, next-review hints, due counts in My progress).
- Notes reader: sections are numbered cards with Mark read ticks, reading progress bar, text size A-/A+, Mark all read, chips that follow the section and show ticks, Got it next button.
- Notes reading style panel: Dark/Sepia/Paper page, Clean/Book font, one-section-at-a-time view with arrow keys and previous/next buttons.
- Quiz screen: question card with number badge, clickable segmented progress (green right, red wrong), option icons with pop/shake, in-a-row pill, Enter for next in practice, sticky action bar on phones.
- Mock test result: grade badge, stat tiles with seconds per answer, tap-to-open question map, by-unit bars with weakest unit, confetti for 80%+, review opens on wrong answers first.
- Flashcards screen: due-today hero, mastery bar (new/learning/reviewing/mastered), forecast, unit progress, answer-first option, swipe to grade, undo (Z), live counters, finish tiles.
- Content: about 135 more MCQs across all four subjects; each unit now has a 'Detailed answers' group with two long structured answers (Finance also has 9 solved numericals).
- Q&A: every unit of all four subjects gained 'More short answers' (these also feed flashcards) and 'More long answers'; Finance also got 7 more solved numericals.
- Mock test: added about 150 more MCQs (now PM 243, SM 243, FM 288, CB 274), spread over all units; the mock draws from the full MCQ set.
- Flashcards: added about 275 curated term cards (flashcards.md per subject, one line per card: **front**: back), merged with the notes terms and short Q&A cards.
- Responsive: device.ts sets data-device/orient/input/short on <html>; root font size grows on big screens (rem layout, 4K scales up); tall narrow screens crop and slowly pan the desk; safe-area insets; bigger touch targets; sticky bars relax on short/small screens; auto lite mode also for iPad. Audited 360px to 3840px with no sideways scroll.
- Notes: 2 new sections in every unit (40 in all). Every note section has 'Did you understand?' (Got it / Not sure) and a revision reminder (tomorrow, 3 days, week, 2 weeks); each unit ends with a Unit check. Due reminders show as a Revision due panel on the subjects page plus a toast (keys und:<slug>, rem:<slug>).
- Notes round 2: 2 more new sections in every unit (40 more, 80 new in all), e.g. work study, MRP, inventory valuation, CFAT, NPV vs IRR, dividend dates, diffusion, decision rules.
- Animated explainers: a line `::anim <id>::` in notes.md shows a diagram with a Play button, English voice-over (browser speech, en-IN/en-GB first), captions, pause, back/next and a voice on/off switch. Code: web/src/Explainer.tsx (player), exkit.tsx (shapes), explainers.tsx (11 diagrams and their scripts). Doc.tsx swaps the marker; search and saved views strip it. If a device has no voice, scenes run on a timer with captions.
- More explainers (13 more, in web/src/explainers2.tsx; markers in notes.md): ABC analysis, control chart, product life cycle, selling process, WACC, leverage, capital structure theories, NPV, dividend dates, black box model, Pavlov model, perception, diffusion of innovations.
- Rooms: removed the glow lights; only a plain warm bulb light on the desk lamp remains.
- Checklist pass: npm audit 0 vulnerabilities; axe scan clean on splash, desk, subjects, subject, notes (with explainers), Q&A, MCQs, flashcards, mock test, quiz, search and progress, dark and light; Lighthouse mobile (simulated slow 4G, software GL): accessibility 100, best practices 100, SEO 100, performance 62. Fixes: meta description, badges load late (main bundle 998 KB to 253 KB), splash button shows before the 3D scene loads, heavy pages are warmed up after 5 s, nested button in Q&A summary moved out, progress bar role, heading levels, text size button names.
- Digital Marketing subject added (slug digital-marketing, code label 'DM Specialization'): 5 units on a standard digital marketing outline (CSJMU paper not found, so unit titles are generic; replace with the official ones when known), 44 note sections, 76 MCQs, 60 Q&A questions, flashcards and 5 explainers (explainers3.tsx). Files in content/subjects/digital-marketing/.
- Pet sounds: tapping a pet plays a short recording (web/public/sounds/*.mp3, found on Openverse as CC0, or made with the earshot tool; credits in web/public/sounds/CREDITS.md). The old synthesised sound plays if a file is not loaded yet.
