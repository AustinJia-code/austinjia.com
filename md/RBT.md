# Pupper Arm
A vision-guided servo arm.

***Repository**: Private*
<hr>

### Demo
<center>
  <video 
    src="images/RBT/Bonus-Fast.mp4" 
    width="600" 
    height="auto" 
    autoplay 
    muted 
    loop 
    playsinline 
    controls>
  </video>
</center>

### Vision
Implemented laser-dot detection with OpenCV
 - Mask the frame for red HSV
 - Find the largest contour
 - Assume that is the red dot
 - Circle it in green for debugging purposes

UV coordinate of the detection are transformed from camera space to world space.
This point is then set that to arm's IK target. I got my camera's (Logitech HD 
Pro Webcam C920) intrinsics from <a href="https://calibdb.net/#" target="_blank">this site</a>. After
camera transformations, the detection point's world position is calculated with
a ray-collision from the camera to a the "paper" plane projected into the world.

### Inverse Kinematics
IK is done through numerical methods (iterative Jacobian). I added workspace
clamping so points are evaluated in their nearest reachable position. Points
outside the reachable sphere have their magnitude shrunk, while points in the 
center deadzone have their magnitude grown. Also implemented are a handful of 
condition number checks to minimize seizures at singularities.

Not demo-ed is collision avoidant path planning. By using an A* search on the
arm's configuration space it becomes very simple to ensure the arm never
(intentionally) collides with itself when trying to move between two 
end-effector targets.

### Playback
To handle playback, the arm's joint positions are stored every 50ms. When 
playback is requested, the arm scrubs back and forth along the array of stored 
positions. If joint positions are requested from the Animation program in 
between 50ms frames, it returns a linear interpolation along the previous and 
next joint positions.

### Misc
Keyboard debounce was implemented with a Key class that tracks previous and 
current key states, allowing for rising-edge detection for user inputs.

I didn't have a laser pointer or a good way of getting a dot on paper, so I used
Google Slides and its built in laser pointer for the demo.