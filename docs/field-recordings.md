# Tiny Earth field recordings

Each linked Freesound **recording page** lists “Creative Commons 0” and links to the [CC0 1.0 Universal dedication](https://creativecommons.org/publicdomain/zero/1.0/), which allows copying, modification and redistribution, including commercial use. The adjacent MP3 links identify the exact high-quality previews used, not the original uncompressed uploads. Only edited excerpts ship; the game never contacts Freesound.

| Bank in `public/audio` | Creator, recording page and source audio | Cut starts (seconds) | High/low pass (Hz) | Gain per cut (dB) |
| --- | --- | --- | --- | --- |
| `rainforest.mp3` | Félix Blume (felix.blume), [Yellow-rumped Cacique Birds in the Amazonian Rainforest](https://freesound.org/people/felix.blume/sounds/408651/), near Tauary, Brazil · [MP3](https://cdn.freesound.org/previews/408/408651_1661766-hq.mp3) | 4.25, 18.65 | 500 / 8000 | +3, +3 |
| `surf.mp3` | bigsoftie, [Evening waves on Swanage beach](https://freesound.org/people/bigsoftie/sounds/486655/), Dorset, UK · [MP3](https://cdn.freesound.org/previews/486/486655_48388-hq.mp3) | 14.55, 21.15 | 100 / 9000 | +7, +9 |
| `mountain.mp3` | kyles, [mountain wind heavy strong gusts Swiss Alps.flac](https://freesound.org/people/kyles/sounds/454092/) · [MP3](https://cdn.freesound.org/previews/454/454092_612689-hq.mp3) | 5, 13.8 | 115 / 6500 | +11.5, +11.5 |
| `snow.mp3` | xkeril, [Footsteps on snow (clean)](https://freesound.org/people/xkeril/sounds/611277/), boots recorded with a Zoom H5 · [MP3](https://cdn.freesound.org/previews/611/611277_13504080-hq.mp3) | 3.775, 9.29, 29.72, 34.32 | 110 / 10000 | +9, +14, +11, +10 |

FFmpeg: filter, resample to 44.1 kHz, trim, adjust gain and apply linear fades. Concatenate each bank's cuts before encoding with LAME. Ambiences contain two 6.5 s stereo cuts each (650 ms in, 850 ms out, 128 kb/s). Snow contains four 320 ms mono steps (12 ms in, 60 ms out, 96 kb/s).

Web Audio varies playback speed, gain and spacing. A low-pass-filtered 340 ms echo at 17% is added **in game** to Alpine wind and the synthesized mountain phrase. The other synthesized voices remain separate. Banks load on demand after activation and are included in the normal post-start offline installation.
