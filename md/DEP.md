# Depth Map </br>
Building a depth map using stereo vision.

***Repository**: <a href="https://github.com/AustinJia-code/Splat" target="_blank">https://github.com/AustinJia-code/Splat</a>*
<hr>

### Demo
<center>
<model-viewer src="/images/DEP/fred.glb" style="width: 100%; height: 500px;"  ar ar-modes="webxr scene-viewer quick-look" camera-controls tone-mapping="neutral" poster="poster.webp" shadow-intensity="1" camera-orbit="10.44deg 72.12deg 11500m" field-of-view="15.4deg" orientation="0deg 180deg 0deg"  camera-target="1000m 300m -2000m">
    <div class="progress-bar hide" slot="progress-bar">
        <div class="update-bar"></div>
    </div>
</model-viewer>
</center>
     
### Pipeline
I captured my pumpkin Fred VanBrocklin from a stereo camera at various angles,
then took him through the following pipeline for a 3D reconstruction:

Left and right outputs from the camera:
<center><img src="/images/DEP/pumpkin_raw_l.jpg" width="320" style="height: auto;">   <img src="/images/DEP/pumpkin_raw_r.jpg" width="320" style="height: auto;"></center>

There is heavy distortion which will render the block-matching algorithm useless, so we need to undistort and rectify the images:
<center><img src="/images/DEP/pumpkin_undistorted_l.jpg" width="320" style="height: auto;">   <img src="/images/DEP/pumpkin_undistorted_r.jpg" width="320" style="height: auto;"></center>

Then, we can calculate the disparity (left) of blocks betwen the two images, then calculate the depth (right) from them:
<center><img src="/images/DEP/pumpkin_disparity.jpg" width="320" style="height: auto;">   <img src="/images/DEP/pumpkin_depth.jpg" width="320" style="height: auto;"></center>

Using this depth map and colors from our rectified images, we generate a point cloud:
<center><img src="/images/DEP/pumpkin_depth_one.png" width="320" style="height: auto;"></center>

Combining eight such point clouds with transformations:
<center><img src="/images/DEP/pumpkin_unmasked.png" width="320" style="height: auto;"></center>

Poor Fred is lost in the sauce! However, we can definitely reduce some of the clutter with the following masks:
1. The background doesn't matter, so we can mask out anything too far from the world origin. 
2. The algorithm color matches directly from the images, so any sharp color changes may be reflected at edges where depth also changes rapidly. Empirically for this scene, we need to filter out black pixels that attach to the pumpkin (likely sampled from my backpack).

Fred says "Boo!":
<center><img src="/images/DEP/pumpkin.gif" width="300" style="height: auto;"></center>

### Tuning
There is a lot of splotchiness to be addressed. To get rid of as much as possible,
we can tune some parameters as well as use left/right matching:

<center><img src="/images/DEP/pumpkin_disparity.jpg" width="320" style="height: auto;">   <img src="/images/DEP/disp_filtered.png" width="320" style="height: auto;"></center>
<center><i>Naive vs. Filtered Disparity</i></center></br>
Originally, my code tried to find how far a pixel from the left image shifted
in the left image, we can compare the results and make a more educated decision
on the result. If the confidence of a pixel disparity is low, a Weighted-Least-Squares
filter uses nearby high confidence pixels to fill in the value.

## Future Work
There are still obvious issues, which I believe stem from hardware and calibration.
Hopefully I can address these soon :-).
