# Bezier Visualizer</br>
N-Degree Bezier curve visualizer. </br>
<hr>

Repository: https://github.com/AustinJia-code/Bezier-Visualizer
 
Languages: C++

Generates n-degree Bezier curves with and displays them with SFML visualization.\
Calculations are done with De Casteljau's algorithm, which although naive and expensive, allows for the classic Bezier visualization.

<center>
    <img src="/images/BEZ.png" width="600" 
         style="height: auto;">
</center>

### More on Beziers
Bezier curves can be extended into splines by chaining them end to end. This
is commonly done using cubic Beziers (four total control points). Their beginning
and end control points are called "knots", and define points that the spline must
intersect. These are commonly used in computer graphics, animation, and vector graphics (such as fonts!).

If the two control points with authority over a knot are kept colinear
with the knot and are equal in magnitude, the line is considered a "C1" spline,
where velocity is kept continuous and the Bezier curves smoothly transition over
each other.