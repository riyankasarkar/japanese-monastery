# Credits & Asset Attributions

## 3D Architecture, Environment & Textures
All 3D models, curved Japanese tiled roofs (`kawara`), granite masonry (`ishigaki`), shoji screens (`kumiko`), arched stone bridge (`taiko-bashi`), stone lanterns (`tōrō` / `yukimi-dōrō`), trees, bamboo groves, sakura blossom cards, twilight sky dome, mist textures, and pond ripple normal maps in **THE SILENT SANCTUARY** are **procedurally generated locally inside this repository** using Three.js geometry and HTML5 Canvas PBR textures.

No paid APIs, paid assets, or unverified third-party 3D models are bundled.

### Optional External CC0 Upgrade Path
If you later wish to augment procedural environment lighting with an external equirectangular HDRI, verified **CC0 (Public Domain)** night/twilight HDRIs are available from [Poly Haven](https://polyhaven.com/hdris) — for example:
- *Qwantani Moonrise (Pure Sky)* — CC0
- *Qwantani Dusk 1 (Pure Sky)* — CC0
- *Rogland Moonlit Night* — CC0

## Audio Samples (`public/audio/`)
All audio files are stored locally inside `public/audio/` with verified free licenses (no copyrighted commercial audio):

| Local File | Description | Source | Author | License |
| --- | --- | --- | --- | --- |
| `temple-bell.ogg` | Japanese bronze temple bell (*bonshō*) | Wikimedia Commons (`File:Bonsyou5599.ogg`) | Jnn | CC BY 2.1 jp |
| `singing-bowl.ogg` | Struck Japanese temple singing bowl (*rin*) | Wikimedia Commons (`File:Japanese_rin_played_as_struck_idiophone.ogg`) | MichaelMaggs | CC BY-SA 4.0 |
| `shoji-slide.ogg` | Wooden sliding veranda door | Wikimedia Commons (`File:Sliding_door_of_veranda_opening.ogg`) | ezwa | Public Domain |
| `night-crickets.ogg` | Field crickets chirping at night | Wikimedia Commons (`File:Field_cricket_Gryllus_pennsylvanicus.ogg`) | Thatcher | CC BY-SA 3.0 |
| `garden-stream.ogg` | Gentle flowing brook / stream | Wikimedia Commons (`File:Brook_sound.ogg`) | TwoWings | CC BY 3.0 |
| `waterfall.ogg` | Mountain waterfall & flowing stream | Wikimedia Commons (`File:Hemlock_stream.ogg`) | Dirtslayer | Public Domain |
| `candle-light.wav` | Matchbox scratch & candle ignition foley | Generated locally in-repo (PCM WAV) | Project | CC0 / Original |
| `candle-blow.wav` | Soft candle blow-out puff foley | Generated locally in-repo (PCM WAV) | Project | CC0 / Original |

*Note: Universal `.mp3` transcodes (128 kbps, 44.1 kHz, created locally offline via VLC from the same recordings above) sit alongside each `.ogg` file in `public/audio/` for iOS Safari / WebKit compatibility. `.wav` candle foley is natively supported on all browsers.*

## Open-Source Libraries
- **React** & **React DOM** — MIT License
- **Three.js** (`Reflector`, WebGL renderer, PBR materials) — MIT License
- **@react-three/fiber** — MIT License
- **@react-three/drei** (`Environment`, `Lightformer`, `OrbitControls`) — MIT License
- **GSAP** (GreenSock Animation Platform) — Standard "No Charge" License (see https://gsap.com/licensing/)
- **Vite** — MIT License

## Typography
Loaded via Google Fonts (SIL Open Font License) with local serif/sans-serif fallbacks:
- **Cormorant Garamond** — Christian Thalmann / Catharsis Fonts (OFL)
- **Noto Serif JP** — Google / Adobe (OFL)
- **Inter** — Rasmus Andersson (OFL)
