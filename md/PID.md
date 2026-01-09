# Adaptive PID
A self-tuning PID controller.

***Repository**: <a href="https://github.com/AustinJia-code/Adaptive-PID" target="_blank">https://github.com/AustinJia-code/Adaptive-PID</a>*
 
***Language**: Python*
<hr>

### About
A project to explore Python.
Uses matplotlib to display a comparison between a traditional PID controller and a self-tuning PID controller.
The user selects "target" points on the map, and the controllers attempt to move to them.

### Demo
Adaptive controller in blue:

<center><video src="images/PID/PID.mp4" width="600" height=auto controls></video></center>

Ignore the slow response of the traditional controller, it is poorly tuned. Just notice the difference in responsiveness across different resistances.

The adaptive controller is much better suited to dealing with the large change in resistance towards the center. Once it transitions to the edges, it oscillates a lot - the algorithm detects this and adjusts using a modified <a href="https://en.wikipedia.org/wiki/Ziegler%E2%80%93Nichols_method" target="_blank">Ziegler-Nichols Heuristic</a>. In short, gains are kept inversely proportional to oscillation, where not reaching setpoint is considered "negative" oscillation.

Another (probably better) implementation I considered for impedance control was:
  - given resistance range, tune a PID at varying resistances along said range
  - set gains from an interpolated lookup table


### Further Thoughts
PID is perfectly fine for linear (or linearized) systems, so the map is populated with varying discrete resistance tiles to help illustrate a scenario where the adaptive controller may be useful. 

In practice a properly tuned classical controller would still outperform the adaptive version here, but you can imagine a scenario with completely random or unpredictable "resistance" from external forces. 

The GitHub has been updated to more accurately compare the standard and adaptive controllers.
