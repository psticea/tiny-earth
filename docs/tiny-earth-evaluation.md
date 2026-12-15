# Tiny Earth — independent evaluation review

**15 December 2026 · Age 7 · Live build `52068e2` · GPT-6.3 Astra (high reasoning effort)**

## Executive summary

**Overall: 5.5/10 on a general children's-game rubric.** Tiny Earth works best as a calm, self-directed exploration toy. Keep that premise and make the first minute easier to understand.

Tiny Earth is most convincing when it lets the player make a small geographical prediction and discover whether it was right. Choosing a green area on the globe and finding a markedly different landscape beneath the mouse was the strongest moment of my two excursions. The absence of reading, points, deadlines and compulsory tasks is a strength for this particular audience and purpose.

The principal weakness is the distance between **seeing something interesting and understanding how to investigate it**. I began exploring without instructions, but initially confused turning with travelling and did not confidently identify what my first encounter tap had accomplished. The distinction between moving through the world, looking around it and making something react deserves more attention than additional content.

**Evidence limits:** These provisional grades come from two touch-controlled excursions on one emulated phone, not from a child or a physical device. I inspected colour maps and brightness data rather than conventional full-colour screenshots. Treat the visual grade and the first encounter finding with particular caution. I did not hear the audio.

### Grades at a glance

| Criterion | Grade | Main reason |
|---|---:|---|
| Clarity | **5/10** | The invitation to explore is immediately understandable; the distinction between tapping, travelling and looking is less self-explanatory. |
| Fun and exploration | **6/10** | Crossing a shoreline and deliberately choosing a different landscape were worthwhile discoveries. The first journey was less satisfying while I was deciphering movement. |
| Visual craft and readability | **6/10** | The curved world, warm terrain and contrasting water create a recognizable setting. Fine visual craftsmanship and response readability remain less certain. |
| Skill actually practised | **5/10** | Genuine but relatively light practice in spatial orientation, choosing destinations and relating a globe to a local view. |
| Technical reliability | **7/10** | Both excursions completed on the deployed build. The implementation contains useful protections for input and movement, but hardware performance and several important paths remain unverified. |
| **Overall** | **5.5/10** | Mean of the four experiential criteria. The technical floor does not reduce this result. |

**Rubric benchmark of 8/10: not met.** None of the five criteria reached that benchmark. No confirmed child-safety hard limit or criterion at 4 or below was identified.

**The most important recommendation:** make a first-time player's intended movement and successful encounter unmistakable without introducing instructions, compulsory objectives or additional permanent controls.

[Play findings](#3-blind-play-findings) · [Grade rationale](#6-detailed-general-grades) · [Fit to the brief](#8-purpose-specific-evaluation) · [Ranked recommendations](#11-recommended-improvements-ranked) · [Sources and limitations](#13-assumptions-uncertainties-and-sources)

---

## 1. What this review is judging

The stated purpose is a cozy, continuous, walkable model of Earth for a seven-year-old. The child should be able to notice a silhouette, approach it, bring it to life and move on, or pull back and choose another destination on the planet.

That is a different product from a geography quiz, a platformer or a progression-based adventure.

A successful session might simply be:

> “I went over there because it looked interesting, found something I didn't expect, and decided where to go next.”

Accordingly, the important questions are:

- Does the world invite a child to investigate it independently?
- Can the child make the mouse go where she intends?
- Does the child understand when something has responded to her?
- Does changing location produce a meaningful change in experience?
- Can she stop, return or change direction without penalty or pressure?

I have **not** deducted points for the deliberate absence of scores, missions, unlocks, achievements, timers, failure states or a conventional ending. The general rubric does, however, reward sustained practice and deeper decisions. A toy can fulfil its intended purpose better than its general game score suggests.

## 2. Tested build, method and confidence

| Item | Details |
|---|---|
| Tested site | [Tiny Earth on GitHub Pages](https://psticea.github.io/tiny-earth/) |
| Repository | [psticea/tiny-earth](https://github.com/psticea/tiny-earth) |
| Revision | [`52068e27ab7692f8af4adfeb7d2b3a07d90ac665`](https://github.com/psticea/tiny-earth/commit/52068e27ab7692f8af4adfeb7d2b3a07d90ac665) |
| Deployment verification | GitHub Pages deployment `8560312166`, successful at 07:31:14 UTC on 15 December 2026. The deployment SHA matched local HEAD before and after play. |
| Published entry assets | `index-DbjMhnCw.js` and `index-DQF5tlyK.css` |
| Browser | Headless Chromium 160.0.8195.19, mobile emulation through Playwright |
| Viewport | 393 × 852 CSS pixels, touch enabled, device scale factor 3 |
| Captures | 1179 × 2556 physical pixels |
| Play | Two self-directed excursions in one fresh session |
| Audience | Seven-year-old, explicitly specified |
| Review mode | Mode B: played-build heuristic evaluation, not a target-age playtest |

The production site was available, so no local replacement build was used.

### Evidence boundaries

**Observed in play** means the outcome was evident from the changing browser captures during touch interaction. I used real browser touch events, not game handlers, debug parameters, internal state, simulated time jumps or scripted solutions.

**Code-supported** means the implementation or existing automated checks support a particular interpretation. I inspected these only after recording the first impressions, loop and practised skill. They do not earn additional experiential points.

**Unverified** means the review did not demonstrate that behaviour.

A technical limitation is particularly relevant here: the screenshot inspection route available in this session exposed colour-classified pixel maps, luminance crops and native-resolution image data, rather than a normal photographic display. I could evaluate broad composition, relative positions, prominent colours and changes between frames. I could not reliably assess the finest texture work, subtle animation quality or every small visual cue. The early misidentification of a landmark below illustrates why that distinction matters.

The review therefore carries **moderate confidence for the broad navigation loop, lower confidence for detailed art and encounter presentation, and no listening-based confidence for audio**.

## 3. Blind play findings

### Cold start

The initial captured frame, approximately 3.4 seconds after navigation began, showed the sky and a pale ground-like background with a corner control. By the next captured frame at approximately 7.2 seconds, the populated scene was visible.

Before touching anything, my interpretation was:

> Explore the landscape around the central figure. Try the tall orange-brown silhouette on the right, then cross the visible blue water toward the golden terrain. Success should be apparent from approaching the object and seeing the landscape change.

The **broad goal was understood within 30 seconds**, without consulting instructions or requirements.

My first exploratory tap occurred at about **14 seconds** after navigation. The first unmistakable manipulation of the view followed a drag initiated at approximately **25 seconds**. Clear, deliberate forward progress took considerably longer: I recognized a reliable way of producing it after tapping near the central figure at approximately **109 seconds**.

Those are evaluator-session timestamps, not estimates of how quickly a real child will learn. They include the overhead of interpreting and requesting captures. The sequence of mistakes is more informative than the elapsed time.

### What went wrong before the controls made sense

1. **I interpreted the opening silhouette incorrectly.** I initially described it as a long-necked animal. Reviewing the source afterwards established that the starting feature was the Eiffel Tower. The inspection limitation is a significant confound here; this is not evidence that a normally sighted child will mistake the tower for an animal.

2. **I expected a tap toward the feature to produce an obvious approach or response.** The scene remained broadly similar. I could not confidently identify the outcome from the captured frames.

3. **Dragging changed my view rather than reliably moving me forward.** Reversing the horizontal drag repositioned the prominent silhouette, eventually making the camera behaviour more understandable.

4. **Tapping nearer the centre advanced the journey.** Repeating that action produced a recognizable sequence from green terrain through blue water and onto warm, sandy terrain.

5. **The globe was substantially easier to understand.** The corner icon opened a recognizable planetary view. Selecting a green area produced a corresponding location change without requiring an explanation.

An important distinction: the source subsequently showed that what I thought was “tap the character to move” was actually a ground-selection mechanism. I had found a working action but had not yet formed an accurate mental model of it.

### Play ledger

| Excursion | Intention → action → visible result | Outcome | Key captures |
|---|---|---|---|
| **R1 — Follow the silhouette and cross the water** | Investigate the tall feature, turn around it, then reach the golden landscape → tapped the feature, experimented with horizontal and forward drags, then repeated central taps → the view turned, the feature passed beside and behind the player, water moved beneath the player, and golden terrain filled the foreground. | **Travel goal completed.** The encounter response was not confidently recognized. | F1–2 opening, F3–4 first tap, F5–13 orientation, F14–17 approach, F18 crossing, F19 destination |
| **R2 — Can the globe provide a deliberate alternative route?** | Choose a visibly different green region without retracing the first route → tapped the globe, then selected the green belt south of the broad desert → the globe closed and a dark-green landscape beside blue water appeared. | **Completed.** The predicted terrain change was apparent. | F20 globe, F21 arrival |

The second excursion answered a specific question raised by the first: could a player who found local movement difficult still choose and reach another interesting environment independently? In this session, yes.

The browser was closed after the second excursion. No additional test rounds or alternative viewports were used.

## 4. The actual play loop

### Theme-free description

> I repeatedly choose a visible feature or destination; I control my orientation, movement or viewing scale; that changes what surrounds me and what I can investigate next.

The strongest aspect of this loop is that the player can alternate between **local curiosity** and **global choice**. The globe is not merely a pause screen. It changes how the player thinks about the next move.

### Decision test: 4 out of 5

| Decision property | Finding |
|---|---|
| Several workable options | **Yes.** Continue across the visible landscape, look around, or change scale and choose elsewhere. |
| A genuine trade-off | **Yes, although light.** Travelling through a region reveals the intervening landscape; jumping reaches a chosen environment immediately but bypasses the journey. |
| Something unknown before choosing | **Yes.** The detailed appearance of the next location is not fully revealed by its globe colour or distant silhouette. |
| Consequences that carry forward | **Yes.** The chosen position changes the next view and the available nearby discoveries. |
| Legible cause and effect | **Partial; not counted.** Globe selection was legible. Local camera and movement behaviour took experimentation to distinguish. |

This is an exploration decision rather than a tactical puzzle. The player is choosing what to see and how to reach it, not optimizing a score or managing scarce resources.

### The skill actually practised

The narrowest defensible description is:

> **The player practises spatial orientation and destination selection by relating a visible landscape to movement and by matching a region on a globe to the local environment that appears after choosing it.**

I saw this most clearly in the second excursion, when I deliberately chose a green region after arriving in a warm, sandy one and checked whether the local landscape matched my expectation.

The first excursion also exercised directional correction, though some of that effort came from learning the interface rather than learning geography.

**Comparison with the stated purpose:** exercised in part. The game offers real opportunities to connect location, terrain and direction. It does not establish that a child learns place names, remembers continents, understands geographic distances or improves school performance. Those would require different evidence.

No lazy-versus-deliberate play comparison was performed. Random tapping may also reveal interesting places; whether deliberate navigation is substantially more rewarding remains untested.

## 5. Problems identified before scoring

| Priority | Finding | Evidence and interpretation |
|---|---|---|
| **1** | The local movement model is not immediately obvious. | R1: several drags and direct taps changed orientation or produced little apparent movement before forward travel became predictable. The source confirms that different starting areas and gestures invoke different actions. |
| **2** | The first encounter did not provide a confidently understood payoff in this review. | R1: the first tap on the prominent silhouette did not produce a response I could clearly describe from the available frames. Source confirms a real reaction exists; presentation remains uncertain. |
| **3** | The strongest geographical connection happens at the scale change, but the player receives limited help relating the two views. | R2: colour and shape supported a successful destination prediction. The precise relationship between the previous position, chosen target and new viewpoint was less evident. |
| **4** | The opening has a brief partly populated state. | Capture F1 showed a background and control before the populated scene in F2. This is a limited observation, not a measured loading benchmark. |
| **5** | Deeper repeated practice is optional and lightly supported. | Both excursions permitted purposeful choices, but neither required a more sophisticated navigation technique or demonstrated a more demanding use of spatial knowledge. |
| **6** | Some important accessibility and mobile-readiness claims remain unverified. | The sound, reduced-motion, installed, offline and real-device paths were not experienced in this review. This is an evidence gap, not proof of failure. |

The first two findings merit the earliest practical investigation. They concern the central promise of the game: **I noticed something, went toward it and made it react.**

---

## 6. Detailed general grades

### 6.1 Clarity — 5/10

**What worked**

- I understood the broad invitation to explore without a tutorial or reading.
- The player remained an identifiable central reference while the landscape changed.
- The globe icon and the effect of selecting a different region were understandable.

**What held it back**

The difference between turning, selecting nearby terrain and activating a feature was not sufficiently predictable in my first excursion. I could produce forward travel before I understood why that particular gesture worked.

The focused source review explains this behaviour. A gesture beginning on a joystick is movement. A drag on the stationary scene is a look gesture. A short tap may activate a nearby encounter or select the underlying terrain. These are individually sensible actions, but a young player must discover their boundaries.

**Applicable cap:** the precise result of some early taps was explainable only after inspecting the implementation. I have therefore held Clarity at 5. The 30-second goal-understanding cap of 4 does not apply: the general invitation was understood promptly.

**Strongest case for 3/10:** if elementary movement requires prolonged trial and error, the game may be practically inaccessible to a first-time child.

**Why 5 is defensible:** the general purpose was apparent, the first journey was completed without instructions, and the globe worked on the first deliberate selection. The evidence shows friction, not inability to play.

**Why not 6:** I could not reliably distinguish the expected effects of neighbouring touch actions during the first journey.

**Fix first:** make the existing movement affordances and successful terrain selection more conspicuous during the opening seconds.

### 6.2 Fun and exploration — 6/10

**What worked**

The first journey had a small but genuine payoff: an initially distant golden landscape became reachable across the water. The second had a stronger moment of discovery: pulling back from the ground to a recognizable planet and intentionally choosing another environment.

I wanted the second excursion specifically because I wanted to know whether the globe would let me make that choice. The changed strategy produced something different.

**What held it back**

Much of the first excursion's effort went into understanding movement, rather than following curiosity. I did not experience a clearly identifiable encounter reaction that made me want to repeat it, compare it or seek out another one.

This is not a complaint that the game lacks competitive tension. The appropriate equivalent here is anticipation: *What will happen when I get there?*

**Applicable cap:** Fun cannot exceed Clarity + 1, so the maximum supported by the current score is 6.

The no-decision, no-replay and unchanged-second-round caps do not apply. There were different ways to travel, and a new strategy produced a rewarding change. No random-play equivalence was established.

**Strongest case for 4/10:** movement without understood encounters could become little more than watching scenery scroll.

**Why 6 is defensible:** I actively chose two contrasting routes, completed them and obtained a meaningful difference from changing strategy. The globe created real curiosity rather than merely furnishing a second button to press.

**Why not 7:** the clarity cap applies, and the first excursion lacked a confidently recognizable encounter payoff.

**Fix first:** ensure the nearest interesting feature provides an unmistakable, repeatable response worth investigating again.

### 6.3 Visual craft and readability — 6/10, provisional

**Art-direction test**

> A warm, curved miniature world of green terrain, turquoise shallows and golden land, with a central orange-beige and blue figure beneath a pale, expansive sky, which can become a complete blue-and-green globe.

That description is considerably more specific than a generic collection of colourful cards, icons or geometric targets.

**What worked**

- The curved horizon and the ability to reveal the whole sphere support the same visual idea.
- The initial feature stood apart from the central figure in the opening composition.
- The blue crossing, sandy region and dark-green destination were distinguishable as different environments.
- The two upper controls remained separate from the principal area of exploration.

**What held it back**

In the colour-classified views, some warm parts of the character became less distinct against the sandy terrain. The luminance crop still showed value separation, so I would not diagnose a confirmed low-contrast failure from that alone.

I could not confidently judge the fine modelling, fabric detail, sharpness of every visual element, small target outlines or the quality of subtle effects using the available image representation. Those uncertainties prevent a high craft score.

**Applicable caps:** no confirmed generic-art, clipping, overlapping-text, obstructive-UI or blur cap. This is not a certificate that every target passes visual inspection.

**Strongest case for 4/10:** if important details blend into the terrain or a child cannot identify landmarks, the attractive overall palette is insufficient.

**Why 6 is defensible:** the overall composition and the transition from a navigable landscape to a recognizable planet were observable, purposeful and distinctive. Water and terrain changes were readable enough to support a chosen journey.

**Why not 7:** the available evidence does not establish equally strong readability at the level of small encounters, motion and fine details.

**Fix first:** validate the opening silhouette and mouse against varied backgrounds at the actual physical display size. Strengthen local separation only where necessary.

### 6.4 Skill actually practised — 5/10

**What worked**

Spatial orientation is built into the interaction rather than attached as an unrelated quiz. The player can choose a region based on visible evidence and compare the resulting environment with the prediction.

There is also an opportunity to learn the distinction between changing direction and changing location.

**What held it back**

The demonstrated practice was relatively thin. I completed the second excursion with a broad colour-based choice. I did not need to remember a route, recognize a prior landmark from another direction or coordinate multiple spatial relationships.

A child can reasonably enjoy the game without concentrating on these relationships. That is appropriate for a free-exploration toy, but it limits the strength of a general educational-practice claim.

**Applicable cap:** thin or incidental practice is capped at 5. The pure-reflex and unrelated-quiz caps do not apply.

**Strongest case for 3/10:** broad destination selection might be so undemanding that it is little more than choosing an attractive colour.

**Why 5 is defensible:** a deliberate geographic prediction was made and checked through the resulting environment. The changed location carried forward into the next view, and the first journey involved genuine orientation corrections.

**Why not 6:** the observed experience did not demonstrate sustained or progressively finer spatial reasoning.

**Fix first:** strengthen the visual connection between a chosen patch on the globe and the corresponding ground-level location. Make revisiting and comparing places rewarding without turning them into assignments.

### 6.5 Technical reliability — 7/10

**Observed**

- The live production build loaded and became playable.
- Touch gestures produced view changes and travel.
- The globe opened, accepted a destination and returned to local exploration.
- Neither excursion ended in a crash or soft lock.
- The browser remained responsive enough to complete the intended journeys.

**Supported by source**

- Pointer capture and explicit gesture states distinguish joystick, look, overview rotation, pinch and tap interactions.
- Input is guarded during view transitions.
- Pointer cancellation, focus loss, visibility changes and resize invoke stopping behaviour.
- Travel is broken into short simulation steps, reducing the risk that a slow frame causes a large movement error.
- Obstacle handling and route planning support safe movement.
- Rendering quality can be reduced when sampled performance falls below a threshold.
- The sound system provides mute persistence and background suspension.
- Existing browser and simulation tests exercise a substantial portion of these behaviours.

These measures support the reliability grade; they do not retroactively prove that unplayed paths work perfectly.

**Applicable caps:** no demonstrated crash, soft lock or dead primary input. No confirmed missing input mode, visible blur, sustained stutter or console-error condition was established. A clean console was not independently verified, and screenshot timing does not constitute a frame-rate measurement.

**Strongest case for 5/10:** a completed browser journey is weak evidence of mobile readiness when actual hardware, performance, installation and offline behaviour remain unknown.

**Why 7 is defensible:** two different navigation modes worked on the published version, and the relevant source contains explicit protections rather than relying on ideal input and frame timing.

**Why not 8:** the evidence does not establish sustained smoothness in representative busy scenes or the reliability of interruption, installation and device-specific paths through actual play.

**Fix first:** verify sustained movement and encounter feedback on physical phones, especially while local assets are still loading and after a background interruption.

---

## 7. Overall calculation and caps

The general rubric averages the four experiential criteria. Technical quality can lower the result but cannot compensate for weaknesses in the experience.

| Calculation | Result |
|---|---:|
| Clarity + Fun + Looks + Skill | 5 + 6 + 6 + 5 = 22 |
| Experiential mean | 22 ÷ 4 = **5.5** |
| Lowest of all five criteria | **5** |
| Lowest-score-plus-one ceiling | **6.0** |
| Confirmed child-safety ceiling | None |
| **Final overall** | **5.5/10** |

The 6.0 ceiling does not reduce the mean. Unclear outcomes limited Clarity to 5, which in turn limited Fun to 6. The relatively light spatial practice limited Skill to 5.

**No claim of best-in-class standing is supported.** The experience would need stronger evidence of independent understanding and sustained discovery to justify an 8 alongside established children's exploration games from studios such as Toca Boca or Sago Mini. A larger content inventory alone would not establish that.

## 8. Purpose-specific evaluation

These judgments answer a different question from the general game score: **how well does the experience serve this particular brief?** They are not averaged into a second overall score.

| Purpose-specific criterion | Judgment | Basis |
|---|---|---|
| Freedom and calm | **Strong** | Both journeys allowed self-directed investigation without deadlines, compulsory objectives or penalties. |
| Sense of discovery | **Promising** | Crossing the water and choosing a different biome produced meaningful changes. The local encounter payoff was less certain. |
| Age fit and independence | **Mixed** | The reading-free invitation is appropriate. The separation between movement, looking and interacting needs observation with a real seven-year-old. |
| Local navigation and input | **Needs refinement** | The first journey exposed uncertainty about which gestures move the player and which turn the view. |
| Globe navigation | **Strong in the tested path** | The world-scale control was recognizable and direct point selection produced the expected broad environment. |
| World cohesion | **Strong in the sampled journey** | The local landscape, intervening water, sandy terrain and global view formed a coherent spatial sequence. |
| Geography | **Promising, partially verified** | The globe presented recognizable large-scale land and water relationships. Real geographic accuracy and all seven continents were not independently checked. |
| Encounter feedback | **Inconclusive; high-priority validation** | The opening response was not confidently recognized. A designed reaction and forgiving hit detection exist in source. |
| Character and environmental life | **Insufficient direct evidence** | The central figure and changing terrain were evident. Subtle gestures, animal attention, weather reactions and secondary animation could not be fairly graded. |
| Accessibility and audio | **Thoughtful implementation; unverified experience** | Non-reading play, visible audio control and source-level support for reduced motion are positive. Actual listening and accessibility use were not tested. |
| Mobile and offline readiness | **Encouraging but not certified** | The tested portrait browser session worked. Hardware, network interruption, installation and offline relaunch were not exercised. |

### 8.1 Freedom and calm

This is one of the clearest successes.

Nothing in the two excursions demanded that I complete a task, return tomorrow, protect a resource or hurry to catch a temporary reward. The second excursion required no preparation, permission or achievement.

For the stated audience, this matters more than a conventional difficulty curve. The game should remain enjoyable if a child spends several minutes visiting the same place or repeatedly crossing a small stretch of water.

The appropriate next step is to make **individual discoveries richer**, not to add pressure to discover more of them.

### 8.2 Navigation and the child's mental model

The control design attempts to offer substantial freedom with very little permanent interface:

| Intended action | Implemented behaviour |
|---|---|
| Drag either corner joystick | Move relative to the screen. |
| Swipe the stationary landscape | Turn the view and the mouse without travelling. |
| Tap nearby terrain | Walk, wade or swim toward the selected point. |
| Tap a nearby encounter | Trigger its reaction instead of selecting the ground behind it. |
| Tap the globe | Change to planetary overview. |
| Tap the visible globe | Travel directly to the chosen position. |

That is a coherent interaction design on paper. The question is whether the child can infer these distinctions from the screen.

The implementation deliberately makes the resting joysticks subtle: the CSS gives them 0.49 opacity, with stronger emphasis when engaged. The calculated joystick diameter at the tested viewport is roughly 86 CSS pixels, which is generous geometrically. The two upper buttons are 46 CSS pixels square.

The difficulty I experienced was not proven to be a target-size problem. It was a **discoverability problem in the available visual representation**. A child cannot benefit from a large joystick she does not recognize as a control.

The most useful next test is whether a child can intentionally move towards a nearby feature without an adult demonstrating the gesture.

### 8.3 Geography and world cohesion

The most promising educational characteristic is the relationship between two views of the same place.

Many children's geography activities ask the child to recognize a name or select a correct answer. Here, the player can instead make a visual hypothesis:

- Which direction leads into the sand?
- What is on the other side of the water?
- What will that dark-green area look like up close?

The second excursion demonstrated the last of those questions successfully.

The source places landmarks and animals using geographic coordinates and defines a continuous spherical surface. The opening position is approximately 51.7° north, 8° east, facing almost south, with the tower model anchored near its real Paris coordinates. A toy-scale world necessarily compresses distances and relocates some features for legibility.

This supports a meaningful distinction:

- **Appropriate claim:** the experience invites exploration of relative location, terrain and continental shape.
- **Unsupported claim:** the child is learning accurate distances, national geography, place names or durable map knowledge.

The absence of labels is intentional. I would preserve it unless the purpose changes.

### 8.4 Encounters and feedback

The requirement calls for a specific sequence: notice, approach, tap, see a distinctive reaction, then continue immediately.

I demonstrated the noticing, movement and continuation parts. I cannot claim a clearly understood reaction from the sampled encounter.

The source contains meaningful safeguards:

- A nearby visible encounter takes priority over terrain.
- Direct model hits are supplemented with a padded region around thin or small features.
- A short feedback ring accompanies an active response.
- The tower has a staged light effect and a sparkle near the end.
- Animal response variants are tracked individually.
- The mouse is directed to look toward a responding site.

These are good design intentions and useful technical evidence. They are not equivalent to demonstrating that the response is visible, delightful or legible to a child.

The key validation question is:

> After the child taps a landmark, can she tell or show what she made happen, and does she voluntarily try it again?

That question is more important than whether an internal animation flag changed.

### 8.5 Accessibility, sound and mobile readiness

The implementation supports a number of sensible choices for a young audience:

- Interaction without required reading.
- A dedicated mute control with an accessible label and state.
- Local persistence of the mute preference.
- Audio activation associated with user gestures.
- Quieting and suspension when hidden.
- Reduced-motion handling in camera transitions and various animated systems.
- Browser safe-area positioning and dynamic viewport sizing.
- A production service-worker registration path after asset loading.

There are also limitations worth keeping distinct from confirmed defects.

The main game surface is a canvas. A general accessible description is provided, but individual encounters are not represented as independently navigable semantic controls in the inspected entry markup. The joysticks are marked as hidden from assistive technology. This is relevant to access beyond the predominantly visual, touch-based audience. No screen-reader session was performed.

The existence of a sound engine does not establish that it sounds gentle. The existence of a reduced-motion branch does not establish that all movement-sensitive children will be comfortable. The existing installation test does not establish that a specific iPhone will maintain offline availability.

Those claims need separate evidence.

## 9. Focused technical and design review

### Input, movement and transitions

The source provides a useful explanation of the blind play experience.

`src/input.ts` tracks the type of gesture from its starting point. A movement threshold separates a tap from a drag. The controller suppresses accidental taps at the end of drags and pinch gestures, and it rejects ordinary interactions during transitions.

A stationary scene drag affects horizontal look direction. Vertical dragging outside the joysticks is not a forward-travel command. This directly explains one of my unsuccessful experiments.

`src/main.ts` resolves taps against the underlying terrain. In overview it can choose a suitable approach near a model or jump to terrain. In follow view it plans a walking route.

`src/travel.ts` supports replacement and cancellation of destinations, checks obstacle clearance and subdivides movement into short steps. This is a stronger foundation than a simple interpolation that could pass through landmarks on slower frames.

**Code-supported additional cases, not played:**

- Manual steering cancels tap travel.
- A replacement destination supersedes the old one.
- Pointer cancellation and lost capture can stop active input.
- Blur, resizing and visibility changes stop movement.
- Overview rotation and pinch have distinct gesture handling.
- Non-interactive sky taps can be ignored.
- Keyboard arrows provide an alternative desktop input path.
- Returning from overview without choosing a destination has a dedicated transition path.

There is no ordinary restart or win-screen flow to evaluate. That is appropriate for an open-ended toy.

### Discovery, randomness and dominant strategies

The world is geographically authored rather than a sequence of randomized challenges. Encounters have different responses, but there is no scoring economy to exploit.

A useful design risk is that direct globe travel may become the easiest way to see interesting terrain. That is not inherently wrong: the globe is an intended exploration tool. It becomes a problem only if local travel offers so little feedback that the player always prefers to bypass it.

The first excursion showed that the journey itself can matter. Crossing the visible water gave the eventual colour change more meaning than an instantaneous jump alone.

There is no evidence here that random inputs perform within any particular percentage of deliberate play. No numerical dominant-strategy claim is justified.

### Existing tests and what they establish

The repository includes targeted checks for movement, terrain, scale, portrait layouts, desktop controls, individual encounters and offline installation.

Particularly useful examples include:

- Testing directional limits, collision clearance and route replacement.
- Testing that a long movement frame does not pass through the tower.
- Checking landscape depth and the difference between shallow water and swimming.
- Testing the five specified portrait sizes and the two corner controls.
- Exercising individual encounter responses and repeated variants.
- Checking service-worker control and offline reload in a production preview.

Several existing browser tests use development-only state, controlled clocks or direct setup at a particular location. That is entirely reasonable for automated correctness checks. It does **not** answer whether an unassisted seven-year-old notices the target, understands the gesture or enjoys the reaction.

The tests were inspected, not rerun. This report should not be interpreted as a new passing build or acceptance-test certificate.

### Child-respect and safety gate

No advertisements, purchases, account requirements, return-pressure mechanics, shaming, penalized absence or frightening consequences were observed during the two excursions.

The inspected audio code stores a local mute preference. This is distinct from scoring a child's behaviour or maintaining a remote profile.

No confirmed hard-limit condition was identified. This was not a comprehensive investigation of hosting-provider logging, network privacy practices or every possible piece of content.

## 10. Supplementary design assessment

The following applies the design-review framework separately from the five general grades. It is a **Mode B heuristic judgment**, not a claim of measured enjoyment.

### Design gates

| Gate | Result | Reason |
|---|---|---|
| G1 — Coherent repeated loop | Pass | Choose a visible destination, travel or change scale, discover what is there and choose again. |
| G2 — Meaningful decision | Pass, light | Walk through intervening terrain or jump to a new region; the choice affects the next experience. |
| G3 — No proven dominant strategy | Pass within scope | Globe travel is faster, but it omits the intermediate discoveries. No universally superior strategy was established. |
| G4 — Complete working session | Pass | Both intended outings completed on the deployed build. |
| G5 — Respect for the child | Pass within scope | No confirmed pressure mechanics or child-safety hard limit. |

### Design criteria

These scores use a separate **0–4 scale**. They are not converted into or averaged with the general grade.

| Criterion | Grade | Evidence |
|---|---:|---|
| Time to meaningful play | **2/4** | The opening invited exploration quickly, but predictable travel took experimentation. |
| The decision | **3/4** | Local travel versus globe selection mattered; early local consequences were less legible. |
| Depth and skill ceiling | **2/4** | Real orientation and prediction were present; more advanced practice was not demonstrated. |
| Challenge and escalation | **2/4** | A self-selected crossing created a journey and payoff. More demanding exploration remained optional and unobserved. |
| Control and feel | **2/4** | Both modes were usable, but some intended movements instead produced view changes. Exact response latency was not measured. |
| Feedback and legibility | **2/4** | Large changes were apparent; the first encounter response was not confidently understood. |
| Fairness and failure | **4/4** | No punitive outcome was encountered. Changing direction or destination carried no visible penalty. |
| Replay pull | **3/4** | The globe prompted a second outing using a different approach and producing a new environment. |
| Craft and presentation | **2/4** | The visual identity was evident, but detailed motion, sound and accessibility quality were insufficiently verified. |
| Educational value | **2/4** | Spatial prediction was genuinely exercised but only lightly required. |

**Design verdict: REVISE.**

The core idea does not need rethinking. The principal issues are how readily the player discovers its controls and how clearly the world responds to the child's curiosity.

The relatively modest challenge grade should not be read as a request for difficulty spikes. The appropriate escalation for this product is for a child to become more ambitious in her own journeys: finding a coast again, predicting where ice will be, or recognizing a landscape after changing the viewing direction.

---

## 11. Recommended improvements, ranked

### 1. Make deliberate movement discoverable in the first few seconds

**Addresses:** Clarity, Fun, age fit, navigation.
**Likely effort:** Small to medium.
**Relevant areas:** `src/style.css`, `src/input.ts`, destination presentation in `src/main.ts`.

Preserve the quiet interface, but make the existing joystick affordances easier to notice before the first successful movement. Consider a subtle one-time demonstration within the existing controls, stronger initial separation from varied terrain, or a short visual acknowledgment of a selected walkable destination.

Avoid a modal tutorial, explanatory paragraph or permanent arrow pointing to a mandatory destination.

**Observable success criterion:** an unassisted seven-year-old deliberately moves toward a feature within the first 30 seconds after the populated scene appears, stops, then intentionally chooses a different direction. She does not repeatedly swipe the scenery while expecting forward movement.

### 2. Make the first successful encounter unmistakable

**Addresses:** Fun, Clarity, interaction feedback.
**Likely effort:** Small to medium.
**Relevant areas:** `src/props.ts`, landmark and animal reaction implementations.

First determine whether the existing opening response is clear on real hardware with a normal image display. If necessary, strengthen the earliest visual acknowledgment and the distinctive peak of the reaction. Make sure it remains readable when the finger covers part of the target.

The answer is not necessarily more particles. A deliberate change in the object itself is more informative than a large unrelated visual effect.

**Observable success criterion:** immediately after an unprompted encounter tap, the child can point to or describe what changed. She can repeat the interaction, and movement remains available throughout.

### 3. Strengthen the connection between globe selection and local arrival

**Addresses:** Skill practice, geography, world cohesion.
**Likely effort:** Medium.
**Relevant areas:** overview camera interpolation, position marker and destination selection in `src/main.ts`.

Preserve a clear visual relationship between the chosen patch of Earth and the landscape that appears beneath the mouse. Consider whether the selected point, surrounding coastline and arrival orientation remain easy to follow throughout the transition.

Keep reduced-motion users in mind. A shorter, quieter confirmation can communicate the same relationship without extended camera movement.

**Observable success criterion:** after choosing a visibly different region, the child can anticipate whether she will arrive near water, greenery, sand or ice and can subsequently find a previously visited region again without an adult explaining the controls.

### 4. Validate focal readability across the most difficult backgrounds

**Addresses:** Visual craft, accessibility, encounter discovery.
**Likely effort:** Small for validation; medium if materials or positioning need adjustment.
**Relevant areas:** mouse and landmark materials, camera composition, `src/style.css`.

Inspect the opening tower, the mouse against sand and snow, and small animals against forest or water on actual phone displays. Check both colour and greyscale separation at normal viewing distance.

Do not solve every readability issue with permanent outlines, labels or markers that undermine the storybook setting.

**Observable success criterion:** the player can point to the mouse and the most interesting nearby feature without searching through a busy field of similar colours. The controls remain identifiable without covering the main action.

### 5. Establish practical mobile-readiness evidence

**Addresses:** Technical reliability, accessibility, comfort.
**Likely effort:** Medium, with access to physical devices.
**Relevant areas:** `src/main.ts`, `src/sound.ts`, production installation and existing browser tests.

Measure the actual initial download and sustained travel performance on representative midrange and capable phones. Observe the game while local content loads, after interruption, with reduced motion, with sound muted and after a completed offline installation.

The existing acceptance criteria already provide useful targets. The missing piece in this review is direct evidence from the intended hardware and circumstances.

**Observable success criterion:** the main route remains responsive at the stated performance targets, the child can continue after backgrounding without unintended movement, muted play remains understandable, and a fully installed copy successfully relaunches offline.

### What not to add

I would explicitly avoid spending the next iteration on:

- Missions or achievement lists to manufacture a reason to move.
- A countdown or reward for finding places quickly.
- A compulsory introduction before the child can play.
- An inventory of collected animals.
- Additional permanent controls for every discovery type.
- More landmarks before validating that the existing ones are independently discoverable.

The game already has an intelligible reason to exist. The highest-leverage improvement is to make its current interactions more rewarding and easier to understand.

## 12. What would raise the grade?

| Criterion | Current | Evidence needed for a substantially higher grade |
|---|---:|---|
| Clarity | 5 | A first-time player independently distinguishes walking, turning, interacting and choosing a globe destination. |
| Fun | 6 | Two self-directed journeys produce specific, memorable encounter payoffs and a voluntary desire to try a different approach. |
| Visual craft | 6 | Full-colour inspection confirms distinctive, consistently readable art and expressive motion during busy phone play. |
| Skill | 5 | The player uses a learned spatial relationship to relocate a place, predict a route or make a more precise second choice. |
| Technical | 7 | Sustained device performance, interruption behaviour, input transitions, installation and accessibility paths are demonstrated under representative conditions. |

The most valuable next evidence would be a **single unassisted session with an actual seven-year-old**.

Set up the game, hand over the phone and resist explaining the controls. Observe the first thing she tries, the moment she intentionally moves, whether she understands an encounter response, and whether she independently chooses another destination.

That will answer questions this review cannot settle. In particular, it may show that some apparent control or visual issues arose from the restricted inspection method rather than the game's presentation on a normal phone.

## 13. Assumptions, uncertainties and sources

### Assumptions

- The intended player is seven years old, as stated in the brief.
- Independent discovery and short, pressure-free visits are the desired outcomes.
- A completed self-chosen journey is an appropriate substitute for a conventional round.
- The two excursions represent a first-use sample, not long-term mastery.

### Uncertain or untested areas

- No actual child participated.
- No physical iPhone or Android phone was used.
- No desktop, additional viewport, orientation or rotation pass was performed.
- Audio was not heard or graded for quality.
- Fine texture, real-time animation, subtle gesture quality and full visual sharpness were not reliably assessed through a conventional image viewer.
- The brief first-screen interval was not a controlled loading benchmark.
- Sustained frame rate, touch latency, memory use and transfer size were not measured.
- Offline installation, update recovery, reduced motion, mute persistence and background restoration were inspected in source or existing tests, not demonstrated through this session.
- The individual animals, all landmark effects, all regions, crowded encounters, global seams and geographic accuracy were not exhaustively checked.
- There was no comparative random-play experiment.
- No claim of complete acceptance-test compliance or comprehensive privacy certification is made.

### Source references

All code references below correspond to the tested revision. They support the interpretation and technical findings, not additional experiential points.

| Source | Relevance |
|---|---|
| [Requirements: purpose, scale and character](https://github.com/psticea/tiny-earth/blob/52068e27ab7692f8af4adfeb7d2b3a07d90ac665/requirements/tiny-earth.md#L1-L32) | Intended age, calm exploration, opening composition and character behaviour. |
| [Requirements: controls and encounters](https://github.com/psticea/tiny-earth/blob/52068e27ab7692f8af4adfeb7d2b3a07d90ac665/requirements/tiny-earth.md#L33-L96) | Local travel, overview, input distinctions and intended interaction outcomes. |
| [Requirements: environment and acceptance](https://github.com/psticea/tiny-earth/blob/52068e27ab7692f8af4adfeb7d2b3a07d90ac665/requirements/tiny-earth.md#L97-L154) | Geography, comfort, sound, performance and installation expectations. |
| [Entry markup](https://github.com/psticea/tiny-earth/blob/52068e27ab7692f8af4adfeb7d2b3a07d90ac665/index.html#L15-L40) | Canvas description, control semantics, joysticks and indicators. |
| [Control styling](https://github.com/psticea/tiny-earth/blob/52068e27ab7692f8af4adfeb7d2b3a07d90ac665/src/style.css#L23-L91) | Button dimensions, joystick size and opacity, safe areas and mobile layout. |
| [Input handling](https://github.com/psticea/tiny-earth/blob/52068e27ab7692f8af4adfeb7d2b3a07d90ac665/src/input.ts#L16-L151) | Gesture classification, keyboard input, cancellation and transitions. |
| [Camera and overview](https://github.com/psticea/tiny-earth/blob/52068e27ab7692f8af4adfeb7d2b3a07d90ac665/src/main.ts#L43-L100) | Globe transitions, position marker, rendering size and reduced motion. |
| [Selection and active loop](https://github.com/psticea/tiny-earth/blob/52068e27ab7692f8af4adfeb7d2b3a07d90ac665/src/main.ts#L172-L265) | Ground selection, encounter dispatch, camera turning, movement, frame handling and destination indicator. |
| [Progressive loading and offline registration](https://github.com/psticea/tiny-earth/blob/52068e27ab7692f8af4adfeb7d2b3a07d90ac665/src/main.ts#L288-L334) | Later model loading and production service-worker registration. |
| [World data](https://github.com/psticea/tiny-earth/blob/52068e27ab7692f8af4adfeb7d2b3a07d90ac665/src/world.ts#L1-L75) | Geographic placement, landmark and animal definitions, initial position and scale. |
| [Travel and route planning](https://github.com/psticea/tiny-earth/blob/52068e27ab7692f8af4adfeb7d2b3a07d90ac665/src/travel.ts#L103-L210) | Obstacle avoidance, route changes, cancellation and movement stepping. |
| [Opening tower reaction](https://github.com/psticea/tiny-earth/blob/52068e27ab7692f8af4adfeb7d2b3a07d90ac665/src/props.ts#L23-L57) | Designed light and sparkle sequence. |
| [Encounter detection and feedback](https://github.com/psticea/tiny-earth/blob/52068e27ab7692f8af4adfeb7d2b3a07d90ac665/src/props.ts#L196-L294) | Nearby target selection, padding, response ring, attention and variants. |
| [Sound control](https://github.com/psticea/tiny-earth/blob/52068e27ab7692f8af4adfeb7d2b3a07d90ac665/src/sound.ts#L174-L242) | Gesture activation, mute state, persistence and background suspension. |
| [Mobile browser tests](https://github.com/psticea/tiny-earth/blob/52068e27ab7692f8af4adfeb7d2b3a07d90ac665/tests/mobile.spec.mjs) | Existing portrait, joystick, overview and gesture checks. |
| [Encounter tests](https://github.com/psticea/tiny-earth/blob/52068e27ab7692f8af4adfeb7d2b3a07d90ac665/tests/encounters.spec.mjs) | Existing individual response and variant checks. |
| [Travel simulation tests](https://github.com/psticea/tiny-earth/blob/52068e27ab7692f8af4adfeb7d2b3a07d90ac665/tests/travel.test.mjs) | Existing movement and collision checks. |
| [Installation checks](https://github.com/psticea/tiny-earth/blob/52068e27ab7692f8af4adfeb7d2b3a07d90ac665/tests/installed.mjs) | Existing production-preview installability, offline, transfer and performance checks. |

**Play evidence:** R1 captures F1–19 and R2 captures F20–21. The key native PNGs opened for pixel inspection were F1, F2, F10, F18, F19, F20 and F21, with additional intermediate views and crops used to guide touch choices. Captures were held in memory and are not embedded or retained as external files.

**Evaluation frameworks:** `evaluate-kids-game` for the five grades, caps and overall calculation; `game-knowledge` and its review framework for the supplementary design assessment.

---

**Final judgment:** Tiny Earth has the right central idea for its intended audience. Its most valuable quality is the freedom to choose a destination simply because it looks interesting. Protect that freedom. Before expanding the world further, make the first few minutes of travelling through it and bringing it to life unmistakably rewarding.
