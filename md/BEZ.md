# Pathing </br>
3D search, path generation, and modelling.

***Repository**: <a href="https://github.com/AustinJia-code/Bezier-Visualizer" target="_blank">https://github.com/AustinJia-code/Bezier-Visualizer</a>*
<hr>

### Basic Beziers
Beziers are a useful and simple way to represent/generate smooth splines found
in fields such as graphics, robotics, and more.

The C++ code generates n-degree Bezier curves and displays them with SFML visualization. You can modify the control points and see intuitively how
it effects interpolation.

Calculations are done with De Casteljau's algorithm, which although naive and expensive, allows for the classic interpolated visualization:

<center>
    <img src="/images/ALL/BEZ.png" width="400" 
         style="height: auto;">
</center>

### Extending to 3D
Beziers are easily extended to 3D. I used closed form cubic beziers to build a waypoint path for a simulated drone.
The curves form a C1 continous spline, which promises a visually smooth output.
In mathematial terms, these curves have a continuous velocity function.

One consideration for using Beziers as a path was node density. There is no guarantee for uniform output density when using fixed-step delta-t sampling: 

<center>
    <img src="/images/BEZ/FixedSampling.png" width="500" 
         style="height: auto;">
</center>

To fix the inconsistent euclidean spacing, I recursively built the path by sampling halfway between control points until their distance was lower than some constant δ:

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

I also added an RRT* path planner for dynamic planning. This allows the drone to buuld and follow a valid path between two points. 

RRT* is a path-planner akin to A*. However, while A* is designed for search in discretized space (graphs, grids, etc), RRT* is designed to work for continuous domains. Compared to discretizing the domain, this allows for faster computation and interesting movement:
<center>
    <img src="/images/BEZ/RRT.gif" width="500" 
         style="height: auto;">
</center>

I set a maximum iteration count, which is why the path is not quite optimal.

Having this tool is especially useful for implementing obstacle avoidance. If we set the original bezier spline and an object along its path, we can patch the spline with an RRT* path between the cut off sections:
<center>
    <img src="/images/BEZ/RRTPatch.gif" width="500" 
         style="height: auto;">
</center>

It was a pretty quick change to add a naive replanner, which simply retriggers
on a time interval. Here it is replanning threatened paths given moving obstacles:
<center>
    <img src="/images/BEZ/Replan.gif" width="500" 
         style="height: auto;">
</center>

### Future Work
* Motion profiling