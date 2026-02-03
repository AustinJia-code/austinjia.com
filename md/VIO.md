# Dead Reckoning
Fused stereo vision and IMU dead reckoning.

***Repository**: <a href="https://github.com/AustinJia-code/VIO" target="_blank">https://github.com/AustinJia-code/VIO</a>*
<hr>

### Demo
<center>
  <video 
    src="images/VIO/VIO_web.mp4" 
    width="600" 
    height="auto" 
    autoplay 
    muted 
    loop 
    playsinline 
    controls
    style="display: block; margin: 0 auto; border: none; outline: none; clip-path: inset(0 2px 2px 0);">
  </video>
</center>

### Preface
This repo started as an extension of [Depth Mapping](austinjia.vercel.app/#depth-map).
It got a bit out of hand and is hopelessly broken for all practical applications,
hence the lack of any meaningful benchmarking or ground-truth comparison.
Regardless, the technical stuff is quite interesting so I decided to write it up.
Hopefully I am able to fix things up once I learn a bit more :-).


### Goal
Estimate the full pose (position + rotation) of a moving platform via dead-
reckoning (no absolute feedback), using a stereo camera and an IMU:
- **Stereo cameras** - slow (~20 Hz), accurate over short distances, no drift
over single frames, fragile when features disappear
- **IMU** - fast (~80 Hz), always available, but drifts a ton

Neither sensor is good enough alone. Cameras lose tracking during fast motion or
featureless scenes, and the IMU accumulates error so fast that it drifts
drifts magnitudes more distance than it actually moves.


### Hardware
The system was designed for two targets:

**Live rig:**
- **IMX219-83 stereo camera pair** - two cameras for depth perception
- **ICM-20948 IMU** - 9-DOF inertial sensor (accel + gyro) over I2C
- **Raspberry Pi** - compute

**Development:**
- **EuRoC MAV dataset** - standard benchmark from ETH Zurich with stereo images,
IMU readings, and motion-capture ground truth.


### Architecture
The system is a pipeline with three main stages:

```
        Stereo Images (20 Hz)          IMU Samples (80 Hz)
                |                              |
                v                              v
          Visual Odometry                EKF Predict
          (feature tracking,            (integrate accel
          depth estimation,             and gyro between
           PnP RANSAC)                   camera frames)
                |                              |
                +-------> EKF Update <---------+
                               |
                               v
                        Fused 6-DOF Pose
                               |
                               v
                      UDP Telemetry Stream
                       (Python 3D Plotter)
```

For every camera frame, roughly 4 IMU samples have arrived since the last
one. The EKF predicts forward through each IMU sample, then readjusts back
toward reality with each camera frame.


### Stereo Depth
Two cameras, looking at the same scene from slightly different positions, give
depth through triangulation. The further apart a point appears in the left vs.
right image the closer it is:

```
depth = (focal_length * baseline) / disparity
```

I used Semi-Global Block Matching (SGBM) for disparity computation. It's
slower than simple block matching, but the semi-global cost aggregation makes it
dramatically more robust. The penalty terms P1 and P2 smooth the disparity map
while preserving edges:

```cpp
P1 = 8 * 3 * blockSize * blockSize;    // Small disparity changes
P2 = 32 * 3 * blockSize * blockSize;   // Large disparity jumps (penalized more)
```

### Feature Tracking
**ORB feature matching**
1. Detect ORB keypoints in both frames
2. Compute descriptors
3. Match with brute force. 

ORB matches were noisy, inconsistent between frames, and produced terrible
motion estimates.

<center><img src="/images/VIO/ORB.png" width="600" style="height: auto;"></center>
<center><i>ORB Stereo Matches</i></center></br>

**Lucas-Kanade optical flow**
Instead of independently detecting and matching features in each frame, you
detect good features once and track them to the next frame using image gradients.
The key insight is temporal consistency, so features don't teleport between
frames.

Pipeline:
1. **Detect** 2000 Harris corners in the previous frame with sub-pixel refinement
2. **Forward track** them to the current frame using pyramidal Lucas-Kanade (3-level pyramid, 21x21 window)
3. **Backward track** from current back to previous (consistency check)
4. **Keep only points** where the forward-backward reprojection error is under 1 pixel

```cpp
float fb_err = cv::norm (prev_corners[i] - back_corners[i]);
if (fb_err > 1.0)   // This check filters ~30% of bad tracks
    continue;
```


### Motion from Points: PnP RANSAC
With tracked 2D points in the current frame and their corresponding 3D positions
(back-projected from the previous frame's depth map), you can solve for camera
motion using **Perspective-n-Point (PnP)**.

RANSAC wraps the solver to handle outliers: randomly sample minimal sets of
correspondences, fit a pose, count inliers, repeat. After 200 iterations at 99%
confidence, you get a reasonable 6-DOF motion estimate even if 40-50% of your
correspondences are wrong.

The PnP output gives the transformation from world to camera. To get the
camera's position in the world frame, you invert:

```cpp
pose.rot = Quaterniond (R_eigen.transpose ());    // Inverse rotation
pose.pos = -R_eigen.transpose () * t_cv;          // Camera position in world
```

### Extended Kalman Filter

The EKF maintains a 16-dimensional state vector:

| State | Dimension | Description |
|-------|-----------|-------------|
| **p** | 3 | Position (x, y, z) |
| **v** | 3 | Velocity (x, y, z) |
| **q** | 4 | Rotation (quaternion) |
| **b_a** | 3 | Accelerometer bias |
| **b_g** | 3 | Gyroscope bias |

The covariance matrix is 15x15 (not 16x16) because quaternion rotations have
3 degrees of freedom despite the $w$ term.


### Predict Step (IMU, ~800 Hz)
Every IMU sample drives the state forward:

```
accel_world = q * (accel_measured - accel_bias) + gravity
position   += velocity * dt + 0.5 * accel_world * dt^2
velocity   += accel_world * dt
rotation   *= exp (omega * dt)
```

The accelerometer doesn't measure acceleration, it measures specific force,
which includes gravity. When sitting still on a table, the accelerometer reads
$9.81 m/s^2$ upward. You have to rotate the reading into the world frame and
subtract gravity before integrating.


### Update Step (Camera, ~20 Hz)
When a camera measurement arrives, the EKF computes the innovation, which is the
difference between what the camera sees and what the filter predicted:

```
position_error = camera_position - predicted_position
rotation_error = axis_angle (predicted_rotation ^ -1 * camera_rotation)
```

The Kalman gain decides how much to trust the camera vs. the prediction.
The covariance update uses the Joseph form for numerical stability:

```cpp
P = (I - K*H) * P * (I - K*H)^T + K * R * K^T;
```

This is more expensive than the naive `(I - KH)P`, but it guarantees the
covariance matrix stays symmetric and positive-definite even with floating point
errors.


### Visualization
Real-time debugging of a 3D state estimator without visualization is a bad time. 
I built a UDP telemetry pipeline:
- **C++:** Packs EKF estimate + ground truth into a 56-byte struct, sends 
it over UDP port 5555 every frame
- **Python:** Matplotlib 3D plot updates in real time, showing estimated
trajectory (red) vs. ground truth (green), plus the current stereo images

The sentinel value `-1` across all fields signals a reset, and the plotter
clears its buffers.


### Coordinate Frame Stuff
I am completely lost on what is going on with the coordinate frames. 
The system juggles four reference frames:
1. **Camera frame** -- Z forward, X right, Y down (OpenCV convention)
2. **Body frame** -- where the IMU lives, offset and rotated from the camera
3. **World frame** -- fixed, where the EKF state lives
4. **Dataset frame** -- whatever the EuRoC ground truth uses

The camera-to-body transform T_BS (loaded from the EuRoC calibration files)
handles the camera-to-body conversion. The initial rotation is estimated by
aligning measured gravity with the expected gravity vector:

```cpp
Eigen::Quaterniond init_rot = Eigen::Quaterniond::FromTwoVectors (
    avg_accel,                                 // What the IMU sees at rest
    Eigen::Vector3d (0, 0, avg_accel.norm ())  // Expected gravity direction
);
```

Every frame, the VO output gets transformed through this chain before the EKF
can use it:

```cpp
body_pose.pos = R_BS * global_pose.pos + t_BS + init_pos;
body_pose.rot = init_rot * Quaterniond (R_BS) * global_pose.rot;
```

Unfortunately, I messed something up somewhere and cannot for the life of me
figure it out, which is why the VIO is hopelessly skewed.


### IMU Bias Initialization
Before the system can run, it needs to estimate the IMU's biases. I simply
collect ~1000 IMU samples while the device is stationary, then average:

```cpp
while (imu_batch.size () < 1000)
{
    // Collect samples from the "idle" period at the start of the dataset
}

Eigen::Vector3d avg_gyro = sum_gyro / (double) imu_batch.size ();
ekf.set_bias (initial_accel_bias, avg_gyro);
```

The gyro bias calibration works well. The accelerometer bias is still to be implemented. In practice, accelerometer bias matters less for short durations because the dominant accelerometer signal (gravity) dwarfs the bias, but it becomes significant over longer runs. The IMU solo estimator drifts about 1.5 centimeters per second,
but that number grows quadratically with time.