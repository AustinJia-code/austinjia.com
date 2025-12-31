# Pathing </br>
3D search, path generation, and modelling.

***Repository**: <a href="https://github.com/AustinJia-code/Bezier-Visualizer" target="_blank">https://github.com/AustinJia-code/Bezier-Visualizer</a>*
 
***Languages**: C++, Python*
<hr>

### Basic Beziers
Generates n-degree Bezier curves with and displays them with SFML visualization.\
Calculations are done with De Casteljau's algorithm, which although naive and expensive, allows for the classic Bezier visualization.

<center>
    <img src="/images/BEZ.png" width="400" 
         style="height: auto;">
</center>

### Extending to 3D
Beziers are easily extended to 3D. I used closed form cubic beziers to build a waypoint path for a drone.
The curves form a C1 continous spline, which promises a visually smooth output.

One consideration for using Beziers as a path was node density. There is no guarantee for uniform output density when using fixed-step delta-t sampling: 

<center>
    <img src="/images/BEZ/FixedSampling.png" width="500" 
         style="height: auto;">
</center>

Instead, I recursively built the path by sampling halfway between control points until their euclidean distance was lower than a constant δ:

<center>
    <img src="/images/BEZ/RecursiveSampling.png" width="500" 
         style="height: auto;">
</center>

This means that the path follower will not need to exceed δ lookahead distance while actively on the path, and also reduces redundant nodes to improve search time.

The following demo uses a chained PID (position -> velocity -> acceleration) to model a drone
following this path. I included a KD-tree to optimize node-lookahead intersection time:
<center>
    <img src="/images/BEZ/Bezier.gif" width="500" 
         style="height: auto;">
</center>

I also added an RRT* path planner for dynamic planning. This allows the drone to follow a valid path
between two points:
<center>
    <img src="/images/BEZ/RRT.gif" width="500" 
         style="height: auto;">
</center>

This is especially useful for obstacle avoidance. If we set the original bezier spline and an
object along its path, we can patch the spline with an RRT* path between the cut off sections:
<center>
    <img src="/images/BEZ/RRTPatch.gif" width="500" 
         style="height: auto;">
</center>