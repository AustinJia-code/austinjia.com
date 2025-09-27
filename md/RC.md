# FPV RC Car
Group project with some friends from the Carother's residence hall basement. </br>
<hr>

# Software
Unity Repository: <a href="https://github.com/Basement-Builders-Club/RC-VR-Application" target="_blank">https://github.com/Basement-Builders-Club/RC-VR-Application</a>
Microcontroller Repository: <a href="https://github.com/Basement-Builders-Club/RC-Radxa" target="_blank">https://github.com/Basement-Builders-Club/RC-Radxa</a>
Languages: C, C#

## Goals
* Control an RC car using inputs from Unity3D
* View live camera feed from said car in Unity3D
* Low latency and intuitive control

## Tools
### Unity3D
Physics were done using <a href="https://github.com/ExtendRealityLtd/Tilia.Interactions.Controllables.Unity/tree/master" target="_blank">Tilia</a> controllables and <a href="https://github.com/ExtendRealityLtd/VRTK" target="_blank">VRTK</a>. Wheel model by Anish Agarwal.

The camera from the RC car is streamed to the PC, then mirrored into the Unity playscape with <a href="https://github.com/hecomi/uWindowCapture" target="_blank">uWindowCapture</a>

### Sockets/TCP
Server script ran on Unity3D, then connected to on WSL to test. 
Responsible for transmission of in-game wheel angle and trigger inputs for acceleration.

Both outputs are sent as strings, then tokenized and reparsed into values by the client.

### Control
Sends signals to hardware using through GPIO.
Threaded to ensure speed, especially with PWM sleep.
Locks protecting shared values.

### Microcontroller
Radxa-Zero

</br>
<hr>
</br>

# Hardware
Files: <a href="https://github.com/Basement-Builders-Club/RC-Mechanical" target="_blank">https://github.com/Basement-Builders-Club/RC-Mechanical</a>
<center><iframe src="https://utexas3541.autodesk360.com/shares/public/SH30dd5QT870c25f12fc660fc0d44467380f?mode=embed" width="600" height="600" allowfullscreen="true" webkitallowfullscreen="true" mozallowfullscreen="true"  frameborder="0"></iframe></center>

## Goals
* The car should be small to manage 3D printability
* It should contain as many mechanisms found in actual cars as possible
* Minimize usage of COTS components where custom pieces would be more interesting to design

## Mechanisms
### Ackermann Steering Geometry
Approximation via <a href="https://en.wikipedia.org/wiki/Ackermann_steering_geometry" target="_blank">Wikipedia</a>.</br>
Allows the front wheels to follow their appropriate turn radius, rather than a fixed and equal angle.

<center>
<img src="/images/RC/Ackermann1.png" width="200" style="height: auto;">
<img src="/images/RC/Ackermann2.png" width="300" style="height: auto;">
</center>

### Suspension
The front and rear suspension are done the same way: a four-bar linkage connects the frame to the wheel, which is driven down with a rubberband (not shown in CAD). 

Hardstops are either built into the structure or made with string.

<center><img src="/images/RC/FrontSuspension.png" width="600" style="height: auto;"></center>

### Open Differential
Super challenging to make small! I decided to use miter gears off of McMaster for the inner gears, as 3D printed gears at this scale would be very weak.

<center><img src="/images/RC/Differential.png" width="600" style="height: auto;"></center>

### Power Transmission
Power is directed from the differential to the rear wheels using universal joints constrained within the suspension.

<center><img src="/images/RC/UJoint2.png" width="600" style="height: auto;"></center>

## Open source models used
* <a href="https://grabcad.com/library/battery-holder-for-4xaa-batteries-1" target="_blank">Battery Holder for 4xAA Batteries</a> by jimmi henry</br>
* <a href="https://grabcad.com/library/raspberry-pi-camera-4" target="_blank">Raspberry Pi Camera</a> by Peter Höjerslev</br>
* <a href="https://grabcad.com/library/a2212-1000-kv-bldc-brushless-dc-motor-1" target="_blank">A2212 1000 KV BLDC Brushless DC Motor</a> by Jason Joseph Dsilva</br>
* <a href="https://grabcad.com/library/tower-pro-mg90s-1" target="_blank">Tower Pro MG90S</a> by Danilo Freitas
* Various screws, nuts, and gears from GoBilda and McMaster-Carr