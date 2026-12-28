# v0.1 verification

- Node simulation tests: 8 passing, including a regression test using ordinary intervention APIs rather than only injected extreme state.
- Vite production build: passing.
- Headless Chromium with software WebGL: 1280×720 desktop-sized viewport and 390×844 simulated touch portrait viewport; application loaded without uncaught page errors.
- Desktop: awakened the dragon, used W to move, opened the realm atlas and returned to the world.
- Mobile-sized: loaded a saved position near Ironroot, entered a court, demanded tribute, verified response and an increase from 110 to 122 gold, and inspected the portrait interface.
- Fixed an initial camera/roost clipping issue, added coarse architecture clearance, widened portrait framing, and moved overlapping portrait controls; reran the browser smoke test successfully.

The browser test does not establish frame rate or thermal behavior on a real Android device. Environmental geometry collision is coarse, not a full physics system. The delivery gate is a successful Pages deployment followed by human device playtesting.

## Flight revision — v0.2

- Seventeen automated tests pass (eight simulation tests and nine flight/input tests).
- Head aim is spring-centred; independent of the body's bank. Backward movement follows the opposite of the aim pitch. Left-stick horizontal input turns the dragon through a bank rather than sliding it sideways.
- A simulated 844×390 touch browser exercised simultaneous pointer input: stationary right-stick aim changed neither position nor altitude; forward + up climbed; forward with released aim traveled horizontally; bank-only input changed heading without translation. Holding the left-side Breath action and right-side aim stick together consumed breath while retaining aim.
- The portrait UI and steep aim camera were inspected in software-rendered Chromium. Physical Android ergonomics and flight-rate tuning remain playtest gates.
