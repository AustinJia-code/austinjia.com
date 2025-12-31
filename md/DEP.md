# Depth Map </br>
Building a depth map using stereo vision.

***Repository**: <a href="https://github.com/AustinJia-code/Splat" target="_blank">https://github.com/AustinJia-code/Splat</a>*
 
***Languages**: C++, Python*
<hr>

### Demo
<center><img src="/images/DEP/raw_left.jpg" width="320" style="height: auto;">   <img src="/images/DEP/depth.png" width="320" style="height: auto;"></center>
<center><i>2D Captures</i></center>
</br>
<center><img src="/images/DEP/PCLFront.png" width="320" style="height: auto;">   <img src="/images/DEP/PCLTop.png" width="320" style="height: auto;"></center>
<center><i>3D Recreations</i></center>

### Motivation
As a part of my ongoing autonomous drone project, I am working on depth mapping for obstacle avoidance and tracking with a homebrew stereo setup (no COTS depth camera such as RealSense or OAK-D).

### Scanning
As you may be able to tell from the image above, a point cloud from a singular frame of reference is not all that useful. They become a lot more interesting when you combine them from multiple angles! As an example, this is a "scan" of my pumpkin Fred VanBrocklin, where I kept the camera fixed and rotated Fred to eight different angles to get a 3D version of him.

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
2. The algorithm color matches directly from the images, so any sharp color changes may be reflected at edges where depth also changes rapidly. Empirically for this scene, we need to filter out black pixels that attach to the pumpking (likely sampled from my backpack).


Fred says "Boo!":
<center><img src="/images/DEP/pumpkin.gif" width="500" style="height: auto;"></center>

### Future Work
* Fix the camera quality
* Improve block-matching to work on plain surfaces