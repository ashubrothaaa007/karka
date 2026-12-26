# Original environmental sound effects

The 17 assets listed below in `public/audio/` are original nonmusical effects generated for KARKA. Their only source is [the synthesis script](../scripts/render-ambience.mjs). They use no field recordings, external samples, speech, generated music or streamed audio. No third-party sample licenses or attribution requirements apply. The generated sounds are project assets under the same terms as KARKA. No separate license is granted.

## Reproduction

Run `node scripts/render-ambience.mjs` from the repository root to regenerate the MP3 files. This development step needs Node 24 and FFmpeg with the libmp3lame encoder on PATH. Game builds use the files directly. They require no audio tools or network services.

Each filename seeds an independent generator. Filtered noise models air, surf, traffic and friction. Short impulse responses simulate impacts and early reflections. Shifting resonances model liquids and bird calls. The crowd uses jittered pulses through vowel-like filters with no words. Each bed wraps its extended tail into the first 687 ms with an equal-power crossfade. One-shots decay to silence. The script encodes 32 kHz mono at 56 kb/s with gapless timing metadata and decodes each MP3 to verify its duration, RMS and peak. Encoded bytes can vary between FFmpeg builds.

## Asset inventory

The measurements below cover each decoded clip before runtime volume adjustment, positioning or mixing. RMS and peak are linear sample amplitudes, with 1 representing full scale. Beds use the whole file. For one-shots, RMS uses active 50 ms windows above 15% of the loudest window's RMS.

| Loop | Intended sound | Seconds | RMS | Peak | Bytes |
| --- | --- | ---: | ---: | ---: | ---: |
| street-ta | Chennai traffic wash, multiple passing motors, pedestrians | 12.8 | 0.158 | 0.646 | 90,260 |
| street-ml | Kochi street, longer gaps in traffic, rustling foliage, footsteps | 11.6 | 0.158 | 0.692 | 81,944 |
| surf | Marina Beach breakers and receding foam | 14.2 | 0.158 | 0.690 | 100,088 |
| backwater | Ripples and lapping water near Marine Drive | 12.2 | 0.156 | 0.806 | 85,976 |
| palm | Coastal breeze and small bursts of leaf movement | 10.8 | 0.162 | 0.739 | 76,148 |
| crowd | Indistinct crowd and passing feet for busy locations | 12.6 | 0.159 | 0.612 | 88,748 |
| kitchen | Simmering milk, steam and stove at the tea counter | 9.6 | 0.160 | 0.660 | 67,832 |
| grill | Hot griddle, batter sizzling, spatula scrape | 10.4 | 0.163 | 0.798 | 73,376 |
| rails | Train rumble, paired wheel clacks, distant brake friction | 12.4 | 0.154 | 0.694 | 87,488 |
| boat | Slow pulsing motor and wake | 10.2 | 0.158 | 0.638 | 72,116 |

| One-shot | Intended sound | Seconds | Active RMS | Peak | Bytes |
| --- | --- | ---: | ---: | ---: | ---: |
| gull | Pair of distant beach calls | 1.83 | 0.172 | 0.595 | 13,400 |
| bird | Short tropical bird chirps | 1.58 | 0.173 | 0.471 | 11,636 |
| glass | Glasses touching at the tea counter | 1.36 | 0.163 | 0.734 | 10,124 |
| pour | Tea stream filling a cup, trailing droplets | 2.34 | 0.173 | 0.690 | 16,928 |
| dishes | Ceramic plates and metal utensils | 1.87 | 0.158 | 0.682 | 13,652 |
| whistle | Distant train whistle, receding | 2.91 | 0.167 | 0.604 | 20,960 |
| market | Wooden crate settling and a paper bag rustling | 1.86 | 0.173 | 0.758 | 13,652 |

These 17 compressed assets total 924,328 bytes. Decoded buffers are larger and depend on the playback sample rate. Check the final mix on headphones and phone speakers, especially repeated loop boundaries, directional changes, and loudness under dialogue. The individual file peaks above do not measure the mixed output.
