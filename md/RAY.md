# Raytracer
A whitted-style raytracer with Phong interpolation, cubemapping and textures.

***Repository**: Private*
<hr>

### General
- Rays are shot through each screen pixel and intersected with geometry in the scene
- Landing spot determines color
- Recursive rays are shot to determine reflection and refraction, modifying color
- Secondary rays are shot to determine shadow, occlusion, etc.
- Super-sampled anti-aliasing
- Vertex, normal, and material interpolation
- Multithreaded and spatially optimized
- Scroll past the showcase to see more of the math!

### KD-Trees
- Over 100x speed increase
- Use <a href="https://en.wikipedia.org/wiki/Bounding_interval_hierarchy#:~:text=Surface%20area%20heuristic%3A%20calculate%20the,be%20fulfilled%20in%20real%20life." target="_blank">SAH</a> to build a KD-tree, splitting geometry (triangles) along axes, separating them into many nodes
- As we intersect, traverse through this tree instead of intersecting with all geometry
- Intuitive explanation: binary search for 3D space :)

### Showcase
<center><img src="/images/RAY/log.bmp" width="600" style="height: auto;"></center>
<center><i>OBJ Log</i></center></br>

<center><img src="/images/RAY/dragon.bmp" width="600" style="height: auto;"></center>
<center><i>Dragon - 10000 faces, 5 recursive calls - 180s raw, 0.3s optimized</i></center></br>

<center><img src="/images/RAY/easy3a.bmp" width="600" style="height: auto;"></center>
<center><i>Trimesh scene (debugging world view on left) - soft shadows</i></center></br>

<center>
<img src="/images/RAY/ray-alias.jpg" width="600" style="height: auto;">
</center>
<center><i>Refraction Circle - Without/With Anti-Aliasing</i></center></br>

### Intersection Math
Triangle intersections were performed with plane calculations:
1. Ray/plane intersection is given by: $t = - \frac{(N · P + d)}{(N · d)}$\
   This determines the ratio between the plane normal and ray direction, and returns the ray's time of flight at intersection. If the plane normal and ray direction are equal, then the denominator will result in 0 indicating no intersection or infinite intersections (which we disregard for simplicity)
2. Get the intersection point using t
3. Calculate barycentric coordinates of this intersection relative to the triangle
4. Calculate the area of the triangle (half the magnitude of any two leg's cross product)\
   Note: Move counterclockwise when taking cross-products for correct signedness
5. If the intersection lands within the triangle, its edges to each of the three corners should split the triangle into three sub-triangles.
6. Compute the areas of these sub-triangles, again with cross products
7. If all of the areas are positive and their sum equals the original triangle area, the intersection is in the triangle.
8. Barycentric coordinates can be further used for interpolation on data stored in vertices.

Try it below!
A, B, C - define the triangle\
P - camera position\
d1 - camera direction\
Q - intersection point\
alpha + beta + upsilon - 1 if inside triangle


There may be some bugs, as I didn't implement every check
<center>
<iframe src="https://www.desmos.com/3d/emhmtqyta1" width="600" height="600"></iframe>
</center>

### More Intersections
Intersections can be performed on other primitives, such as cylinders.\
In another project, I implemented this with frame transforms. The algorithm looked something like:
1. Unproject screen vector into world space
2. Calculate the transformation that moves the cylinder to start at $(0, 0, 0)$
3. Calculate the rotation quaternion that aligns the cylinder to $(0, 1, 0)$
4. Apply this frame transformation to the world vector (essentially getting the world vector in cylinder local space)
5. Project the world vector onto $XZ$ (simply disregard the $Z$ value)
6. Calculate this vector's intersection with the cylinder's radius - this will return any body intersections
7. Calculate the world vector's position when $y$ is at $0$ and $h$ ($h$ = cylinder height)
8. If $X$ and $Z$ and these values are within the radius, cap intersection
9. Nearest intersection is at the smallest t-value along the world vector that hit\
Demo:

<center>
  <video 
    src="images/RAY/interactivity-fast.mp4" 
    width="600" 
    height="auto" 
    autoplay 
    muted 
    loop 
    playsinline 
    controls>
  </video>
</center>