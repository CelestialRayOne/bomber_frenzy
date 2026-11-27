# Credits

Sound effects and music in Bomber Frenzy are recordings from [Freesound](https://freesound.org), all released under
**CC0 1.0 (public domain)**. Credit is given anyway. Sound effects are trimmed, faded, normalised and converted to mono
22 kHz WAV; music is the Freesound HQ MP3 preview, unchanged.

Edited further by hand (dev/sfx-candidates numbers in src/assets/chosen.json): `bossDeath-1.wav` is two recordings
mixed together (both credited); `beamHum-1.wav` keeps only the hum's harmonics (background static removed) as a seamless
loop; `teleport-1.wav` is the author's dry upload of the picked sound (no reverb); the music files are re-cut to
seamless loops (fade-in / fade-out removed), loudness-matched and re-encoded as gapless 160 kbps MP3.

This file is rewritten by `node scripts/use-sound.mjs <id> <n>` (pick candidates at /dev/preview.html in the dev server).
Only the table below is kept between runs.

## In the game (`src/assets/`)

| Id | File | Source | Author | Licence |
|---|---|---|---|---|
| `bombPlace` | `sfx/bombPlace-1.wav` | [comp_cover_02.wav](https://freesound.org/people/Noisehag/sounds/110548/) | Noisehag | CC0 |
| `fuse` | `sfx/fuse-1.wav` | [Long Crackle 04.wav](https://freesound.org/people/ironcross32/sounds/582631/) | ironcross32 | CC0 |
| `explode` | `sfx/explode-1.wav` | [Retro Small Bomb Explosion](https://freesound.org/people/modusmogulus/sounds/792520/) | modusmogulus | CC0 |
| `explodeBig` | `sfx/explodeBig-1.wav` | [Explosion](https://freesound.org/people/tgerginov/sounds/665092/) | tgerginov | CC0 |
| `brickBreak` | `sfx/brickBreak-1.wav` | [Wood Crate Destory 1](https://freesound.org/people/Bertsz/sounds/500902/) | Bertsz | CC0 |
| `brickBreak` | `sfx/brickBreak-2.wav` | [box_smash.wav](https://freesound.org/people/Charnchy77/sounds/624910/) | Charnchy77 | CC0 |
| `brickBreak` | `sfx/brickBreak-3.wav` | [wooden-crate-break1.wav](https://freesound.org/people/DeltaCode/sounds/667653/) | DeltaCode | CC0 |
| `gold` | `sfx/gold-1.wav` | [Real Coin Drop](https://freesound.org/people/Rocotilos/sounds/343462/) | Rocotilos | CC0 |
| `portalReveal` | `sfx/portalReveal-1.wav` | [Sparkle Burst](https://freesound.org/people/Qvantor/sounds/880771/) | Qvantor | CC0 |
| `portalOpen` | `sfx/portalOpen-1.wav` | [Rising Activate 04.wav](https://freesound.org/people/ironcross32/sounds/582686/) | ironcross32 | CC0 |
| `levelWin` | `sfx/levelWin-1.wav` | [Win Jingle](https://freesound.org/people/Qvantor/sounds/878610/) | Qvantor | CC0 |
| `levelLose` | `sfx/levelLose-1.wav` | [Arcade Game Over](https://freesound.org/people/Poligonstudio/sounds/412168/) | Poligonstudio | CC0 |
| `playerHurt` | `sfx/playerHurt-1.wav` | [Retro, Hit.wav](https://freesound.org/people/LilMati/sounds/523769/) | LilMati | CC0 |
| `playerDeath` | `sfx/playerDeath-1.wav` | [Power Down](https://freesound.org/people/noirenex/sounds/159399/) | noirenex | CC0 |
| `robotHurt` | `sfx/robotHurt-1.wav` | [High Clank.aif](https://freesound.org/people/R_mac/sounds/241156/) | R_mac | CC0 |
| `robotDeath` | `sfx/robotDeath-1.wav` | [Computer Breaking Sound](https://freesound.org/people/thehorriblejoke/sounds/505751/) | thehorriblejoke | CC0 |
| `robotDeath` | `sfx/robotDeath-2.wav` | [electric noise 2.wav](https://freesound.org/people/RutgerMuller/sounds/51269/) | RutgerMuller | CC0 |
| `robotDeath` | `sfx/robotDeath-3.wav` | [Electric Sparks](https://freesound.org/people/Qvantor/sounds/881276/) | Qvantor | CC0 |
| `robotAttack` | `sfx/robotAttack-1.wav` | [robowhoosh electrobass 4](https://freesound.org/people/Logicogonist/sounds/807444/) | Logicogonist | CC0 |
| `laserCharge` | `sfx/laserCharge-1.wav` | [Laser Charge Up (Stronger)](https://freesound.org/people/magnuswaker/sounds/592573/) | magnuswaker | CC0 |
| `laserCharge` | `sfx/laserCharge-2.wav` | [Laser Charge Up](https://freesound.org/people/magnuswaker/sounds/588242/) | magnuswaker | CC0 |
| `laserFire` | `sfx/laserFire-1.wav` | [laser shot](https://freesound.org/people/JoMungus/sounds/538721/) | JoMungus | CC0 |
| `laserFire` | `sfx/laserFire-2.wav` | [Laser short 2.wav](https://freesound.org/people/Defunct3/sounds/77088/) | Defunct3 | CC0 |
| `chargerRev` | `sfx/chargerRev-1.wav` | [engine_rev_jump.wav](https://freesound.org/people/RichieMcMullen/sounds/386801/) | RichieMcMullen | CC0 |
| `phantomPhase` | `sfx/phantomPhase-1.wav` | [Warp Down](https://freesound.org/people/thehorriblejoke/sounds/259961/) | thehorriblejoke | CC0 |
| `splitterSplit` | `sfx/splitterSplit-1.wav` | [Squish 5](https://freesound.org/people/nomiqbomi/sounds/578806/) | nomiqbomi | CC0 |
| `kick` | `sfx/kick-1.wav` | [Kick - Heavy Electro.wav](https://freesound.org/people/TechGeekMusic/sounds/353397/) | TechGeekMusic | CC0 |
| `bombBump` | `sfx/bombBump-1.wav` | [Thump.mp3](https://freesound.org/people/mpuffenbarger/sounds/683031/) | mpuffenbarger | CC0 |
| `remoteClick` | `sfx/remoteClick-1.wav` | [Button press.wav](https://freesound.org/people/ZvinbergsA/sounds/273143/) | ZvinbergsA | CC0 |
| `wallPass` | `sfx/wallPass-1.wav` | [Whoosh Sci-Fi Resonant](https://freesound.org/people/Qvantor/sounds/877982/) | Qvantor | CC0 |
| `teleport` | `sfx/teleport-1.wav` | [fweeng](https://freesound.org/people/Fupicat/sounds/607209/) | Fupicat | CC0 |
| `slime` | `sfx/slime-1.wav` | [splat.ogg](https://freesound.org/people/gprosser/sounds/360942/) | gprosser | CC0 |
| `quantum` | `sfx/quantum-1.wav` | [Tech Glitch 5 Rush Tone](https://freesound.org/people/The-Sacha-Rush/sounds/657816/) | The-Sacha-Rush | CC0 |
| `beamHum` | `sfx/beamHum-1.wav` | [AC-buzz 01](https://freesound.org/people/unfa/sounds/222680/) | unfa | CC0 |
| `conveyor` | `sfx/conveyor-1.wav` | [escalator rythm loop 3.wav](https://freesound.org/people/Dalibor/sounds/34179/) | Dalibor | CC0 |
| `oxygenAlarm` | `sfx/oxygenAlarm-1.wav` | [Beep warning](https://freesound.org/people/SamsterBirdies/sounds/467882/) | SamsterBirdies | CC0 |
| `bubbles` | `sfx/bubbles-1.wav` | [Bubbles](https://freesound.org/people/hotpin7/sounds/840042/) | hotpin7 | CC0 |
| `asteroidWarn` | `sfx/asteroidWarn-1.wav` | [Falling Bomb.wav](https://freesound.org/people/Daleonfire/sounds/506313/) | Daleonfire | CC0 |
| `asteroidImpact` | `sfx/asteroidImpact-1.wav` | [tom 1960 1a long](https://freesound.org/people/Logicogonist/sounds/799230/) | Logicogonist | CC0 |
| `trainWarn` | `sfx/trainWarn-1.wav` | [Train Horn 57 (Pitch Change).mp3](https://freesound.org/people/FunWithSound/sounds/591857/) | FunWithSound | CC0 |
| `trainPass` | `sfx/trainPass-1.wav` | [Train Passing By 11 Fast Smooth Quiet Aerodynamic.mp3](https://freesound.org/people/FunWithSound/sounds/591880/) | FunWithSound | CC0 |
| `toxic` | `sfx/toxic-1.wav` | [Acid Bubbling.wav](https://freesound.org/people/spookymodem/sounds/202094/) | spookymodem | CC0 |
| `bossRoar` | `sfx/bossRoar-1.wav` | [Robotic Monster Roar](https://freesound.org/people/ItsThatRoboGuy/sounds/528772/) | ItsThatRoboGuy | CC0 |
| `bossShot` | `sfx/bossShot-1.wav` | [Heavy blaster shot 05](https://freesound.org/people/xkeril/sounds/702000/) | xkeril | CC0 |
| `bossShot` | `sfx/bossShot-2.wav` | [RailGun_Fire1](https://freesound.org/people/BaggoNotes/sounds/785380/) | BaggoNotes | CC0 |
| `bossShot` | `sfx/bossShot-3.wav` | [enhanced blaster.wav](https://freesound.org/people/MikeE63/sounds/466834/) | MikeE63 | CC0 |
| `bossStomp` | `sfx/bossStomp-1.wav` | [Dubstep Kick 2](https://freesound.org/people/CAT-FOX_ALEX/sounds/881108/) | CAT-FOX_ALEX | CC0 |
| `bossDeath` | `sfx/bossDeath-1.wav` | [robotGoBang.mp3](https://freesound.org/people/deleteCookies/sounds/376008/) | deleteCookies | CC0 |
| `bossDeath` | `sfx/bossDeath-1.wav` | [cannon_boom7.wav](https://freesound.org/people/ReadeOnly/sounds/186951/) | ReadeOnly | CC0 |
| `powerup` | `sfx/powerup-1.wav` | [Spacey 1up/Power up](https://freesound.org/people/GameAudio/sounds/220173/) | GameAudio | CC0 |
| `uiClick` | `sfx/uiClick-1.wav` | [UI_Click.wav](https://freesound.org/people/finix473/sounds/546974/) | finix473 | CC0 |
| `uiBuy` | `sfx/uiBuy-1.wav` | [cash register chching](https://freesound.org/people/disman/sounds/728224/) | disman | CC0 |
| `uiError` | `sfx/uiError-1.wav` | [acess denied buzz](https://freesound.org/people/Jacco18/sounds/419023/) | Jacco18 | CC0 |
| `footstep` | `sfx/footstep-1.wav` | [FootstepsOnMetal-07.wav](https://freesound.org/people/elgronbo/sounds/144103/) | elgronbo | CC0 |
| `footstep` | `sfx/footstep-2.wav` | [metal footstep sample1](https://freesound.org/people/saangosu/sounds/815430/) | saangosu | CC0 |
| `footstep` | `sfx/footstep-3.wav` | [MetalStep_base.mp3](https://freesound.org/people/SergioMoreta/sounds/626182/) | SergioMoreta | CC0 |
| `musicMenu` | `music/musicMenu.mp3` | [Synthwave.wav](https://freesound.org/people/Wax_vibe/sounds/550337/) | Wax_vibe | CC0 |
| `musicLevel` | `music/musicLevel.mp3` | [Circuit Synthwave Alt](https://freesound.org/people/Doctor_Dreamchip/sounds/460358/) | Doctor_Dreamchip | CC0 |
| `musicLevel2` | `music/musicLevel2.mp3` | [Afterglow Synthwave Theme](https://freesound.org/people/Projecteur/sounds/745947/) | Projecteur | CC0 |
| `musicBoss` | `music/musicBoss.mp3` | [Dope Video Game Boss Music](https://freesound.org/people/Seth_Makes_Sounds/sounds/683457/) | Seth_Makes_Sounds | CC0 |
