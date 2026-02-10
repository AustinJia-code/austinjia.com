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

The UV coordinate of the detection is transformed from camera space to world
space.
I got my camera's (Logitech HD Pro Webcam C920) intrinsics from <a href="https://calibdb.net/#" target="_blank">this site</a>.

To get a world-space target from a pixel detection, the pixel is first unprojected through the camera intrinsics into a ray direction:

$d = K^{-1} \begin{bmatrix} u \\ v \\ 1 \end{bmatrix}$, where $K$ is the
$3 \times 3$ intrinsic matrix (focal lengths + principal point).

This ray is then transformed by the camera's extrinsic pose and intersected with
the table plane. For a plane at height $y = 0$:

$t = -\frac{o_y}{d_y}, \quad P_{world} = o + t \cdot d$

This world point becomes the IK target.

### Inverse Kinematics
IK is done through numerical methods (iterative Jacobian). Given a target
position $x_{target}$ and the current end-effector position $x(\theta)$,
each iteration computes:

$\Delta\theta = J(\theta)^{\dagger} \cdot (x_{target} - x(\theta))$

where $J^{\dagger}$ is the pseudoinverse of the Jacobian. The Jacobian encodes
how each joint angle affects end-effector position. For a revolute joint $i$
with axis $\hat{z}_i$ and position $o_i$:

$J_i = \hat{z}_i \times (x - o_i)$

I added workspace clamping so points are evaluated at their nearest reachable
position. Here is a beautiful ascii illustration courtesy of Claude:
```
                      ·  ·  ·
                 ·  /         \  ·
  too far  ←    ·  | reachable |  ·    →  clamped inward
                ·  |           |  ·
                 · |  deadzone |  ·
                  · \    ↑    / ·
                    · · ·|· · ·
                         ↓
                   pushed outward
```
Points outside the reachable sphere have their magnitude shrunk, while points in
the center deadzone have their magnitude grown.

Also implemented are condition number checks to minimize seizures at 
ingularities. When $\kappa(J)$ is large, the arm is near a configuration where
small task-space errors demand huge joint velocities. In these cases I dampen
the step size.

### Path Planning
Not demo-ed is collision avoidant path planning. By running A* on the arm's
configuration space, the arm avoids self-collision when traveling between
end-effector targets.

Instead of planning in $xyz$, plan in $\theta_1 \theta_2 \theta_3$ space. Each
axis is a joint angle. Obstacles in C-space are joint configurations where any
two links intersect:
```
   θ2
   ↑  ┌──────┐
   |  │██████│ ← self-collision region
   |  │██████│
   |  └──────┘
   |        ┌────┐
   |  * · · |····|· · · *
   |  start │████│  goal
   |        └────┘
   └──────────────────→ θ1
```
A* finds a path through free C-space, which maps directly to a sequence of joint
angles the arm can safely execute. It is also conveniently the path with the
smallest total joint delta.

### Playback
Joint positions are stored every 50ms. On playback, the arm scrubs back and
forth along the recording. Positions requested between stored frames are
linearly interpolated:

$\theta(t) = \theta_i + \frac{t - t_i}{t_{i+1} - t_i}(\theta_{i+1} - \theta_i)$

### Misc
Keyboard debounce was implemented with a Key class that tracks previous and
current key states, allowing for rising-edge detection for user inputs.

I didn't have a laser pointer or a good way of getting a dot on paper, so I used
Google Slides and its built in laser pointer for the demo.