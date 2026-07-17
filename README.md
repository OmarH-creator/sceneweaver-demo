# SceneWeaver interactive concept demo

Live demo: <https://omarh-creator.github.io/sceneweaver-demo/>

This is a self-contained browser prototype showing how several unstructured handheld capture sessions can be registered into navigable 3D scenes. It includes four distinct 45-second guided company demonstrations with scenario-specific capture, feature matching, camera-pose recovery, fragment alignment, dense fusion, semantic analysis, measurements, and source-linked outcomes.

All scenes, footage imagery, metrics, findings, point clouds, and camera paths are synthetic. The incident workflow is staged and contains no real evidence. The upload control stages local filenames for the interaction demo; it does not yet run Structure from Motion on those videos.

Each scenario uses three photorealistic synthetic phone-style views in `assets/views/`. The views were generated from a shared scene guide and then visually audited as one rigid scene. Inconsistent industrial and construction views were regenerated before integration.

The matching chapter deliberately shows only a small reviewed set of semantic landmarks that are visible and unambiguous in both A and B. Occluded, repetitive, side-specific, or drifting features are omitted. The larger inlier totals elsewhere in the UI are illustrative product metrics; they are not computed from these images.

The point-cloud worlds and source frames are still synthetic concept assets, not the output of a real Structure-from-Motion run. `tools/consistent-captures.html` and `tools/consistent-captures.js` contain the original scene guides; `app.js` contains the aligned reconstruction geometry used by the interactive viewer. Image-generation provenance and the final prompt set are recorded in `output/imagegen/PROMPTS.md`.

## Demonstrations

- Staged office incident documentation
- Industrial pump-skid inspection
- Construction progress verification
- Vehicle claim and roadway documentation

## Run locally

From this directory:

```powershell
python -m http.server 8000
```

Then open <http://localhost:8000>.

## Demo flow

1. Choose one of the four demonstrations on the opening screen.
2. Click **Run demonstration** for its guided product story.
3. Use the timeline, chapter arrows, or chapter rail to jump between stages.
4. Press Space to play or pause; use the left/right arrow keys to change chapters.
5. Switch scenarios at any time from the **Demonstration** menu in the toolbar.
6. Drag inside the scene to orbit and use the mouse wheel to zoom.
7. Toggle capture sessions or switch between Combined, Source views, and Confidence.

## Next engineering stage

Connect the interface to a COLMAP-based processing service that extracts keyframes, estimates camera poses, performs multi-view stereo, and exports a PLY/GLB scene for the viewer.
