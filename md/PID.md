# Adaptive PID
A self-tuning PID controller demo </br>
<hr>

Repository: https://github.com/AustinJia-code/Adaptive-PID
 
Languages: Python

A project to explore Python.
Uses matplotlib to display a comparison between a traditional PID controller and a self-tuning PID controller.
The user selects "target" points on the map, and the controllers attempt to move to them.

Adaptive controller in blue:

<center><video src="images/PID/PID.mp4" width="600" height=auto controls></video></center>

Ignore the slow response of the traditional controller, it is poorly tuned. Just notice the difference in responsiveness across different resistances. However, as a note, the two controllers start with the same gains

The adaptive controller is much better suited to dealing with the large change in resistance towards the center. Once it transitions to the edges, it oscillates a lot - the algorithm detects this and adjusts using a modified [Ziegler-Nichols Heuristic](https://en.wikipedia.org/wiki/Ziegler%E2%80%93Nichols_method). In short, gains are kept inversely proportional to oscillation, where not reaching setpoint is considered "negative" oscillation.

### Further Thoughts
PID is perfectly fine for linear (or linearized) systems, so the map is populated with varying discrete resistance tiles to help illustrate a scenario where the adaptive controller may be useful. 

In practice a properly tuned classical controller would still outperform the adaptive version here, but you can imagine a scenario with completely random or unpredictable "resistance". 

Feel free to run the code and tune the controllers better :).