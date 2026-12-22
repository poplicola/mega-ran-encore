# Encore playtest • December 21, 2026

## Fourfold 59 • Back to Lunar Giant

We started with Lunar Giant’s September 24, 2012 commit, `f71a4a23abe498fcbef5f1c689b94122700d1b8f`. We rebuilt Encore from a fresh checkout of that commit.

The original MegaBase file is byte-identical. All 21 tile layers across the five original maps match the 2012 source. Fourfold’s extra routes still load at runtime. The two campaigns matched build 58’s collision counts, and the offline gold run cleared the four bosses with zero deaths.

The title and credits use Fourfold’s interface. We removed the alternate hub module, the black bitmap font and the two replacement JavaScript libraries from the build. Respawning checks each entity for a reset method. The ceiling enemy uses Encore’s warning and drop logic. Troy’s work is credited in its own right.

## Fourfold 58 • Gold records and playable beats

On this build, a keyboard run collected all four gold records, cleared all four bosses and saved four ghosts with zero deaths. It used one fresh offline profile, starting each zone from Stage Select and reopening Chrome between zones. The run followed scripted inputs at 60 Hz. It measures whether the routes work. It doesn’t measure a new player’s difficulty or speed.

I reopened that same profile for Homecoming. It finished with all four samples, 44,580 points, 142 shots on beat and eight parries. The best score survived the trip through Credits and a reload. The 45,505 movie below came from a different run.

### How the stages changed

I compared the game’s collision grid after loading each level with the grid in its level file. Classic had zero changed cells in the five maps. Both modes left the source data intact. Classic still uses the current engine, controls and fixes. This comparison is against the Impact maps, with no claims about the geometry in Troy’s separate Godot release.

| Encore map | Added solid cells | Removed solid cells |
| --- | ---: | ---: |
| MegaBase | 0 | 0 |
| Smoke | 505 | 0 |
| Mirror | 502 | 0 |
| Laser | 857 | 13 |
| Shadow | 744 | 3 |
| Total | 2,608 | 16 |

### What we could reproduce

- The Smoke lift used to travel one pixel after two deaths. Repeating the same route moved it from 1,632 to 672, back down, then back up after Continue. A separate early dash test checks the orange ring.
- On both Chrome and WebKit, repeated taps on arrival kept the player in Laser Zone. A deliberate hold returned to MegaBase. We ran this on the single file and the private site.
- A lethal hit during a boss transition triggered an attack after Mega Ran disappeared. Tests now force that death in all four arenas and check the respawn.
- The offline practice test answered 24 of 24 phrases on each browser. Another test moved the first kick. Each boss changed its first three attacks from kick, hat, rim to hat, kick, rim. The editor kept its cursor and undo history.
- The seven-point Mirror Man challenge tied at seven when the player stood still and hit all six counters. A second run added movement and won 8–7. Using the same movement without firing scored two. The EP includes the winning reply. These were timed keyboard tests.
- Both browsers loaded the four EP tracks offline, played the audio and opened the matching fights. An exported challenge and the reply had identical sound data. The receiving browser kept its original save. Three malformed files were rejected.
- The old recovery test held Right in Shadow until the player ran out of lives. That still worked on Classic. In Encore the lower route catches the fall. The updated test checks the safe landing and invokes the death routine to reach Game Over. It then uses the menu to open Studio, close it, retry and walk.

These results come from scripted play. We haven’t tested with a group of human players or checked every controller and phone.

## Second set

The **All Access** file came from Studio's Export button after a series of automated play sessions. The harness used keyboard and touch input. It carried the same browser profile across builds. It collected and read six books, cleared all four campaign stages with zero deaths, then played the extra modes. In the campaign it advanced the game clock at 60 steps per simulated second. It played Homecoming against the live song clock.

| What’s on the pass | Result |
| --- | --- |
| Smoke / Mirror / Laser / Shadow | 95.43 / 62.70 / 59.37 / 33.93 seconds |
| After Hours | 12 records, all three Express lines, best time 45.83 seconds |
| Boss Rush / Duet | 56.83 / 43.23 seconds |
| Mixtape / Night Shift | S, 28,900 / A, 38,350 |
| First Press → Rhyme Lab | 2012 kit, 12 answers, 3,400 |
| Homecoming | 45,505 points, 143 shots on beat, 7 parries |

**Five Ghosts** holds a separate set of recorded runs. It gives you a rival without replacing your campaign. Some recordings predate the tighter ceiling collision in Shadow. The standalone Homecoming movie follows the complete performance behind the score. It holds the last frame for two more seconds. Night Shift cuts between several builds, game art and the team's archive.

## Smoke Zone in 2012 and Encore

[Watch the two recordings](https://fourfold.co/mega-ran/smoke-zone-2012-encore.mp4). Both start at the same spot. We used the same five seconds of running, jumping and firing, then replayed the footage at half speed.

We loaded the original Smoke Zone from the 2012 commit with the Impact engine. The original ceiling enemy calls a missing visibility check, so the recording setup supplied that check at runtime. The game and level files stayed unchanged. The other recording came from the live Fourfold game.

## Continuous playtest

The runs.csv file lists 85 paced runs across 32 builds, starting at the title with a clean profile. Of these, 44 ran on Chrome and 41 on Playwright WebKit. Forty had reduced motion on. The harness sent keyboard inputs and advanced the simulation at 60 steps per second, paced against elapsed time. The stage scripts covered 359,880 frames. The 85 runs include development builds.

**83 cleared, 82 cleared without errors.** The three exceptions use the zero-based row IDs in runs.csv.

- Run 1, build 14. The Mirror route died. We revised health recovery at boss gates and replayed the stage.
- Run 13, build 20. Mirror cleared. A reload during publication mixed two revisions and threw an EntityBossBurst error. The local preview now loads scripts by build and switches the entry page atomically.
- Run 71, build 42. The Shadow route stalled after the collision fix stopped an above-ceiling shortcut. The script now jumps the step. Both engines cleared the updated route.

## Checking build 46

The local preview and offline file use the same game code. The preview serves a pinned version of each script. The offline copy embeds the engine, music, art and fonts. Browser profiles for automated checks are isolated. Touch and gamepad checks use emulation.

- The main script checks 17 routes and transitions, input, beat healing, platform geometry, sound, Boss Rush and four independent stage clears. It reloads to play a ghost in each stage.
- The long suite exercises the library, controls, First Bell, Needle Drop, samples, Studio, books, Beat Check, Sound Room, Rhyme Lab, train routes, both Side B tracks and Duet.
- The recovery script plays in two tabs and checks that an older one cannot erase a newer book and ability. It also loses all lives in Shadow and moves after Game Over → Studio → Retry.
- The portable suite disconnects networking. Its isolated arena checks place the player in each boss room. Its concert check starts with an unlocked profile. It also plays First Bell, exports a beat, completes a custom Rhyme Lab run and plays Duet.
- The campaign script uses a separate offline profile. It launches Chrome four times with that same profile and checks the earned samples, stage clears, ghosts, death count and Homecoming unlock. It enters each stage from Stage Select and uses a stepped game clock to speed up play.
- In separate Chrome and WebKit checks, the Studio export matched the delivered save byte for byte. The two browsers rejected invalid input, imported the earned profile, displayed the pass, opened Homecoming, undid the import and accepted the five guest ghosts.

---

## First set • build 14

The notes below describe the earlier release. Its movies and standalone game belong to the first delivery.


Each run started at the title with a fresh browser profile. The player used keyboard events at 60 simulation steps per second. Times come from the game’s clear screen. These are separate runs.

| Stage | Seconds | HP left | Deaths |
| --- | ---: | ---: | ---: |
| Smoke | 103.43 | 30 | 0 |
| Mirror | 67.67 | 30 | 0 |
| Laser | 65.78 | 50 | 0 |
| Shadow | 40.30 | 60 | 0 |

All four ghosts loaded after a refresh. Boss Rush took 50.56 seconds and left the campaign save intact. Side B ended with 25,950 points, 34 kills and 10 HP left. Four shots on the beat raised health from 70 to 75.

All 17 route checks passed. A separate first-time player agent got stuck in the original lift interaction. After the change it used a single tap, followed the directions to the terminal, enabled the Smoke pad and reached the stage.

Chrome and Playwright WebKit opened the offline file with networking disabled. In a separate offline Chrome test, the harness placed the player in each boss room. All four fights cleared, the bonus played and the unlock survived a reload. Touch and gamepad checks used emulation.
