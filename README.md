# Mega Ran in Language Arts — Encore

A Fourfold remake by Jay Margalus, a member of the original Lunar Giant team, made with OpenAI Codex.

[Play Encore](https://fourfold.co/games/mega-ran) · [Original 2012 project](https://github.com/poplicola/Mega-Ran-in-Language-Arts--The-Game) · [Playtest notes](PLAYTEST.md)

## Make your first change

Fork this repository, clone your fork, then run the following from the project folder.

```sh
python3 -m http.server 8173 --bind 127.0.0.1
```

Open [the local game](http://127.0.0.1:8173/) and play First Bell. Try changing `jump:232` to `jump:260` in [megaran.js](lib/game/entities/megaran.js). Save, reload and try the same jump. Put it back at 232 to restore the original feel.

- [Levels](lib/game/levels/) include the base, four zones and After Hours.
- [Entities](lib/game/entities/) contain the player, enemies, doors and platforms.
- [Game entry point](lib/game/main.js) loads the game. [Playtests](tools/playtest/) exercise the routes and controls.

If you submit a change, include the level, what you changed and how to try it. Keep the original credits and check the rights notes at the bottom before distributing assets.

## Try a boss fight

**Start with a fight.** Open [Boss Cuts](https://fourfold.co/mega-ran/boss-cuts.html). Pick a track to hear it, then click **Fight**. Press Space to start. Hold Fire while you dodge. A bonus shot on beat four earns one point and each bar without a hit earns another. Twelve is perfect.

The four loops came out of the in-game drum machine. Save any one of them as a WAV and play it in a music player. On the Encore title screen, choose **Studio → Beat Match WAV** and open the same file. You’ll get its beat, boss and score to beat. The challenge leaves your campaign and your own beat alone.

## Play

For offline play, build **Play Mega Ran.html** below and open it in a browser. It contains the music, art, fonts and engine. You can disconnect from the internet. The browser keeps progress locally. Moving the file, changing browsers, clearing site data or playing in a private window can leave your save behind. Use **Studio → Export** from the title before you move.

For a quick introduction press **T** on the title. First Bell teaches five moves in a classroom. There’s no life penalty. Pause to skip a drill. You can also tap First Bell or use Y on a standard controller.

| Action | Keyboard | Standard controller |
| --- | --- | --- |
| Move | Arrows or WASD | D-pad or stick |
| Use a lift, door or active warp pad | ↑ | Up |
| Jump | Space or Z | A |
| Fire | Enter or X | X or right trigger |
| Dash | C or Shift | Either shoulder |
| Needle Drop | ↓ + Dash in midair | Down + Dash in midair |
| Library | B | Left trigger |
| Spend level points | L | Y |
| Switch stage art | V | Select / View |
| Pause | P or Esc | Start |
| Back | Esc | B |
| Studio | Comma | Use the Studio button |

On a phone, try landscape. Tap the words to answer in Rhyme Lab. Tap the book count in the pause menu to open the library.

## Play with a controller

Connect a standard browser gamepad, focus the game and press a direction. The first pad you use takes player one. The game uses Xbox button names. On a PlayStation pad, A/B/X/Y correspond to cross/circle/square/triangle, LB/RB to L1/R1 and Start to Options. If your browser blocks audio, click the game once.

- On the title screen, press Y for First Bell, RB for Make Beats or Start for Studio. In Studio, use up/down to choose a control, left/right to adjust it, A to select and B to close. Browser file pickers may still need a mouse or keyboard.
- In a stage, hold X or RT while you move. Press Start to pause. In Books or Level Up, A confirms and B goes back.
- In Make Beats, use the D-pad to move, X to edit, A to play or stop, RB to switch bars, View to change kits and Y to undo. LT clears a bar. Click the left stick for the demo or the right stick to save a WAV. LB opens the boss picker.
- For Duet, choose Stage Select, highlight Boss Rush and press right before starting. Player two uses A and B on a second pad. If the lead controller disconnects during a fight, the game pauses.

Run the browser input checks with Playwright installed and a local server on port 8173. These tests simulate two gamepads. Set `WEBKIT=1` to use WebKit.

```sh
URL=http://127.0.0.1:8173/ node tools/playtest/gamepad.cjs
```

## Pick a campaign

**V** on the title or Stage Select switches between Encore and Classic. You can also use View on a controller or tap the campaign name. **V** inside a level changes the art.

- **Encore** keeps your existing save. There are four new routes, four records to hunt and a rhythm part in each boss fight.
- **Classic** keeps the previous routes and boss routines in the current engine. It has its own campaign, ghosts and beat. Scores for side modes are shared.

## A first run

**Play** starts in MegaBase. Go right to the lift and tap ↑. Hold left on the way up to visit Books, or stay on until Warp. Jump left over the pads to the green terminal. Select Smoke Zone, hit Fire, jump back onto the lit pad and tap ↑. **Stage Select** also lets you start directly in any zone. To go back from a zone entrance, wait for the fade to finish, then hold ↑ on the pad until the bar fills.

Hold Jump for height. Use your air dash to cross a gap, or dash into a projectile just before contact to send it back. A Needle Drop on an enemy gives you your air dash back. Hold Fire for automatic shots. Tap Fire with the four lights to build a streak. Four beats in a row restore 5 HP, and you can upgrade that heal.

A checkpoint records your split. Give the player a moment to land. The title offers **Continue** after a saved checkpoint. Left or right switches back to MegaBase. If you get to a boss gate low on health, your first visit brings you up to at least 60%.

**The six books** unlock permanent campaign upgrades once you read them. Open the library, select an empty slot and press Fire to pin the book. The first one is just left of the Mirror Zone start. It gives you a second jump. Try the high ledge over the first gap in Shadow next.

**Boss samples** play on a fourth shot or on an on-beat shot. Smoke spreads fire, Mirror fires back, Laser extends range and Shadow blocks shots. Switch samples with left and right while paused.

**Homecoming** unlocks after all four bosses. Play the 90-second finale to reclaim the samples. Dash into red notes to parry. You can replay it from the title. You can also hear the track in the credits, alongside the original team photo and 2012 screenshots. Flip pages with the arrows and pause with Space.

## Find the four gold records

You can start at any of these zones from Stage Select. The new paths are optional. Each record adds a permanent point to spend with **L** and a sample of that zone’s song to the Gold kit.

| Zone | Way in |
| --- | --- |
| Smoke • Updraft | Jump from the first raised roof. Dash right at the top of the jump, through the orange ring. If you miss the record, bounce left off the next fan. |
| Mirror • Refraction | Dash into the diamond before the first door. Try the upper path. |
| Laser • Skyline | Jump right over the first beam shaft. Chain dashes through the cyan rings. |
| Shadow • Lantern Fall | Drop below the first book between the lanterns. Press Down + Dash over the drums to bounce. |

**Try a boss first.** In Encore, highlight its zone in Stage Select. Press C, use RB or tap Boss Practice. You get six bars over two phases, with no damage and no campaign changes. In a real fight, tap Fire on beat four to counter the boss and clear incoming shots. You can still shoot normally.

## Take a different route

- **After Hours** is the train level in Stage Select. Collect 12 records. Finish the run to open Express. On your next ride, hold Up while running right over the teal strips for three upper routes.
- **Boss Rush** is last in Stage Select. Four bosses, one life, fresh gear and full health each round. Press Right before starting for **Duet**. Player one fights. Player two taps F or G as each note crosses the line, or uses A and B on a second controller. On touch, tap the corresponding side of the note strip. Correct taps power shots. Four in a row bank a guard against a hit. Solo and Duet times stay separate.
- **Side B** has two concerts. Highlight it and press left or right to switch between Mixtape (52 seconds) and Night Shift (66 seconds). Dodge the warning lanes, collect records and build a score.
- **Rhyme Lab** is in Stage Select. Pick the rhyme for each of 12 prompts. Shoot, dash, drop or tap. Try jumping for extra points.

## Make a beat

Choose **Make Beats** on the title screen or press **M**. The loop plays bar A, then bar B. The two little strips at the bottom show where you are in the music. You can edit either bar while the other one plays.

1. Try the [2012 game sounds](https://fourfold.co/mega-ran/play/index.html?v=71#beats). Press Play. If you already have a beat, you’ll get your saved sounds. Choose **Game Sounds** if you’re on Synth.
2. Tap **Jump** on the left to hear it. In that row, tap an empty square to add a jump. Tap it again to remove it. With a keyboard, move with the arrows and press Enter.
3. Choose **Edit B** to change the second half. **Undo** brings back the last change, even after you clear a bar.
4. Choose **Fight to Your Beat** in Encore. The first hits in the bottom three rows set the order of the attacks. **Save WAV** in the editor gives you the music. To send someone a playable challenge, save the WAV from your score screen after the fight.

## Sound Room

Pick a track with ↑ or ↓. Space pauses, ← and → skip five seconds and Enter opens the original art. Press C to open **First Press**.

| Key | First Press |
| --- | --- |
| Arrows and Enter | Move and toggle a note |
| Space | Start or stop the loop |
| C | Switch between bars A and B |
| K | Cycle through Synth, 2012 and Gold once unlocked |
| Delete or Backspace | Clear the current bar |
| U | Undo a pattern edit |
| H | Load the demo beat |
| E | Save both bars as a 4.8-second WAV |
| R | Play Rhyme Lab to your beat |
| F | Fight a boss to your beat in Encore |
| Esc | Return to Sound Room |

The pattern saves as you edit. The 2012 kit uses the original jump, landing, pickup, blaster and door sounds. The Gold kit adds a sample to each row you’ve earned. The other rows still use the synth.

### Make a Beat Match

1. Edit a pattern in First Press. Press **F**, use LB or tap **Fight to your beat**. Pick a boss.
2. Bar A controls the first phase and B the second. The first kick, rim and hi-hat in each bar decide which attack comes first. Move the first kick later to hear and see the difference. The top four rows set the notes.
3. Hold **Enter** (controller **X** or touch **Fire**) and keep moving. You shoot where you face. On beat four a bonus shot finds the boss even during a dash. Each bonus shot earns one point. Avoid every hit in a bar for another.
4. Finish all six bars. Press **E**, use Y or tap the mint strip on the results screen to download your challenge. In the web edition you can also open Studio and copy the fight link. A local preview link only works on the machine running that preview.
5. Choose **Back to beat** to keep editing. Your cursor and undo history come back with you.

In the editor, **E** saves plain audio. On a fight result, **E** includes the challenge in the WAV. Send the original file. Converting or trimming it can remove the data. The game reads the steps, kit, opponent and score, then plays the notes locally. Scores work on the honor system.

## Take a run with you

Open **Studio** at the title. Change music and effects levels, choose reduced motion, or run **Beat Check**. Tap eight times with the drums, listen back in play and adjust if needed. Studio preferences stay on the device.

- **Export** saves the campaign, scores, ghosts and beat. **Import** previews the file. **Load save** replaces local progress, and **Undo** offers the previous copy. Use Export first to keep a separate backup.
- **Export ghosts** saves timed positions, poses and checkpoint splits. Choose **Race a ghost** on another device and select that JSON. G marks the guest stages. Select one and press Space. Left or right toggles the ghost. Reload or choose **Drop guest** to remove it. A race can still earn you a new personal best. The recorder keeps the first ten minutes of each best run.
- **Tour pass** displays your results on a ticket. Save PNG keeps a copy.

## Build an offline copy

To make another offline copy, run `python3 tools/offline.py "Play Mega Ran.html"`. Give it a fresh filename. The packer refuses to overwrite files. Use `python3 tools/bosscuts.py "Boss Cuts.html"` to build the companion sleeve. It looks for `Play Mega Ran.html` alongside it.

The two arrangements are in tools/homecoming.py and tools/nightshift.py. They use NumPy, SciPy and FFmpeg. The two Duet sounds come from tools/pads.py. Run `python3 tools/samplebank.py bank-new.js` to reproduce the 2012 instrument bank.

## Reproduce the checks

Use Node.js with Playwright, Google Chrome and Playwright WebKit. Install Playwright where Node can resolve it from tools/playtest, for example in the extracted Encore folder. We used Playwright 1.66.1. Start the local server, set PORT if using another port and run these commands separately. They create fresh test folders and print the path.

```sh
bash tools/playtest/check.sh
bash tools/playtest/encore.sh
node tools/playtest/recovery.cjs
bash tools/playtest/portable.sh "/absolute/path/to/Play Mega Ran.html"
bash tools/playtest/campaign.sh "/absolute/path/to/Play Mega Ran.html"
GOLD=1 PACED=1 bash tools/playtest/campaign.sh "/absolute/path/to/Play Mega Ran.html"
node tools/playtest/geometry.cjs
node tools/playtest/arrival.cjs cr 8173
node tools/playtest/arrival.cjs wk 8173
node tools/playtest/north.cjs
node tools/playtest/south.cjs
node tools/playtest/cadence.cjs
node tools/playtest/practice.cjs
node tools/playtest/battle.cjs
node tools/playtest/match.cjs
node tools/playtest/invite.cjs
node tools/playtest/bosscuts.cjs "/absolute/path/to/Boss Cuts.html" new-results
```

For the six-book route, run `node tools/playtest/bookhunt.cjs`. Set ENGINE=webkit for WebKit. For the ceiling regression, add `tools/playtest/shadow-ceiling.plan` as an argument. The script uses real keyboard events with the simulation at 60 Hz. The isolated arena checks position the hero near each boss. See PLAYTEST.md for details and limits.

## Where this came from

Fourfold built this edition on [Lunar Giant’s original commit from September 24, 2012](https://github.com/poplicola/Mega-Ran-in-Language-Arts--The-Game/tree/f71a4a23abe498fcbef5f1c689b94122700d1b8f).

Troy appears in Special Thanks in the original and as Assistant Programmer on Troy-Remix.

[Play Troy’s Godot version 1.9.1](https://www.megarangame.com/). It keeps the title Mega Ran in Language Arts. The game lists Troy D Patterson under Executive Producers and credits ItsGeppy and Troy D Patterson for Engine Update.

The original game credits Raheem “Mega Ran” Jarbo and Melvin “DN3” Raymond for the music. Homecoming is a new arrangement of six game tracks and game sound effects for this edition. The 2012 press kit supplied the photos and archival screenshots.

## Rights and credits

Impact 1.24 is included under its MIT license in lib/impact/LICENSE. Barlow Condensed and Silkscreen have their own licenses in media/type. Those licenses cover the engine and fonts respectively. The original art, music and game have their own rights holders.
