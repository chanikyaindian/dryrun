# Dryrun compiler and playback UX

## Placement decisions

The [VS Code Python tutorial](https://code.visualstudio.com/docs/python/python-tutorial#_run-python-code) puts Run in the upper right of the editor. In the [Programiz compiler](https://www.programiz.com/python-programming/online-compiler/), Run sat just before the output pane in the desktop layout I checked. Dryrun keeps the navbar action for returning users and adds a compact Run button in the editor toolbar. Both use the same execution path.

The [Plyr player demo](https://plyr.io/) puts playback at the left and fullscreen at the right of its control strip. Dryrun groups stepping around Play on the left on desktop. On phones the transport sits in the center below the scrubber, with speed and secondary actions to either side. Watch keeps fullscreen on the right of the player. Visualize puts it in the navbar.

These are product conventions and design choices. They do not establish what a majority of Dryrun users prefer. A useful follow-up would be to compare time to first successful run, time to find fullscreen, and accidental restarts between the two layouts with new learners.

The shortcuts follow [YouTube's player conventions](https://support.google.com/youtube/answer/7631406?hl=en). The design also draws on [W3C media player guidance](https://www.w3.org/WAI/media/av/player/), [slider interaction guidance](https://www.w3.org/WAI/ARIA/apg/patterns/slider/), [pointer target sizing](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) and [Nielsen Norman Group's usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/).

## Changes to try

### Compiler and fullscreen

1. First visits open in dark mode. Saved light mode still takes precedence.
2. The theme control cycles through light, dark and pure dark. The browser theme color follows the selection.
3. The Python download action has been removed.
4. A circular play icon runs the code from the right edge of the editor toolbar.
5. The toolbar Stop action changes color while Python is running.
6. The compiler and Visualize share a neutral fullscreen action in the navbar.
7. Ctrl or Command + Shift + Enter opens fullscreen visualization directly from the editor.
8. Visualize includes a labeled Full screen action and a corresponding Exit action.
9. Watch pairs its fullscreen icon with a label on desktop.
10. F enters and exits fullscreen in both playback modes.
11. Touch controls for changing editor font size have larger targets.

### Playback

12. Visualize and Watch share the same playback controls.
13. The desktop play button keeps a fixed width as its label changes, preventing adjacent controls from shifting.
14. A paused run offers Resume after playback has advanced.
15. Watch has first and last event controls on wide screens.
16. Watch zoom and variable controls sit beside the visualization tabs.
17. The desktop zoom percentage doubles as a reset button.
18. Phone playback controls are centered below the progress bar.
19. Phone Watch uses two control rows even with a zoomable graph.
20. The progress bar has a larger drag target and a thicker visible track.
21. Hovering over the track previews a position and its source line when available.
22. Pressing the track pauses playback before seeking.
23. Selecting the counter lets you jump directly to a step or highlight with Go or Enter. Escape cancels.
24. Screen readers can announce the position, total and source line on the slider.
25. Watch shows a source-line indicator in the desktop playback bar.
26. Six speed multipliers run from 0.5× to 3×. Previously saved Slow and Fast settings migrate to 0.5× and 2×.
27. The bracket keys change playback speed.
28. K toggles play and pause. Space also works on the focused scrubber.
29. Playback pauses when the document becomes hidden.
30. The keyboard shortcuts dialog lists the new commands.
