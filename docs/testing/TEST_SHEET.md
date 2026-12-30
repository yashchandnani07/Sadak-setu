# Test sheet

For each row: do the steps, compare with "You should see", then write PASS or FAIL.
If it is FAIL, open a [bug](https://github.com/yashchandnani07/Sadak-setu/issues/new?template=bug.md) and paste its link in Notes.
Use the live HTTPS link for phone tests. Sensors do not work on a plain http:// address.

| ID | Do this | You should see | Result | Phone or browser | Notes |
| --- | --- | --- | --- | --- | --- |
| T1 | Open the live link on a laptop | Home screen with one headline, two buttons and a QR code |  |  |  |
| T2 | Scan the QR code with a phone | The Ride screen opens on the phone |  |  |  |
| T3 | On the phone, tap Start ride and allow everything | A timer runs, and it says the sensors are on |  |  |  |
| T4 | Start a ride, but refuse the permissions | A clear message says what is missing. No blank screen |  |  |  |
| T5 | Open the Map on the laptop | Coloured roads near Pimpri, and a Fix first list with the worst road on top |  |  |  |
| T6 | Keep the map open. On the phone tap Replay a sample ride | New pins appear on the laptop within 3 seconds, without refreshing |  |  |  |
| T7 | During the replay, put the phone flat on a table and thump the table hard | One more jolt is counted on the phone |  |  |  |
| T8 | Tap a road in the Fix first list | The map moves to that road and shows its score and reason |  |  |  |
| T9 | Drag the budget slider from low to high | More roads are chosen. The amount spent is never above the budget |  |  |  |
| T10 | Open the work order of the first road and tap Print | A clean one-page print preview, with no menu bar and no buttons |  |  |  |
| T11 | On the work order tap मराठी | The page is in Marathi. Road names stay the same |  |  |  |
| T12 | Turn on flight mode, run a replay, then turn flight mode off | It says 1 ride is waiting. After the signal returns it sends itself |  |  |  |
| T13 | Point the camera at a pothole photo on another screen during a ride | A box appears around the pothole |  |  |  |
| T14 | Point the camera at a clean floor for 20 seconds | No box, or at most one short flicker |  |  |  |
| T15 | On the phone choose Add to Home screen, then open it from there | It opens full screen with our icon |  |  |  |
| T16 | Look at every screen on a small phone | Nothing is cut off, and simulated data says Demo data |  |  |  |
