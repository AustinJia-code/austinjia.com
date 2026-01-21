# FPV RC Car
Group project with some friends from the Carother's residence hall basement.

***Unity Repository**: <a href="https://github.com/Basement-Builders-Club/RC-VR-Application" target="_blank">https://github.com/Basement-Builders-Club/RC-VR-Application</a>*
***Microcontroller Repository**: <a href="https://github.com/Basement-Builders-Club/RC-Radxa" target="_blank">https://github.com/Basement-Builders-Club/RC-Radxa</a>*
***Hardware**: <a href="https://a360.co/3XeZulH" target="_blank">https://a360.co/3XeZulH</a>*
<hr>

### Model
<center>
  <model-viewer
    src="/images/RC/RCCompressed.glb"
    style="width: 100%; height: 400px;"
    camera-controls
    tone-mapping="neutral"
    poster="poster.webp"
    shadow-intensity="0.48"
    exposure="0.2"
    shadow-softness="0.39"
    camera-orbit="-33.38deg 63.75deg 0m"
    field-of-view="60deg"
    camera-target="0m -0.015m 0.02m"
  >
    <button class="Hotspot" slot="hotspot-1" data-position="0.027539948182165333m 0.030024433491452587m 0.0640967016859641m" data-normal="-0.00011502674935721416m 0.08715564185792957m 0.9961947002776012m" data-visibility-attribute="visible">
        <div class="HotspotAnnotation">Ackermann Linkage
        </div>
    </button><button class="Hotspot" slot="hotspot-2" data-position="-0.02729955164197328m -0.008530291580338389m 0.10924129169555931m" data-normal="0m 0m 1m" data-visibility-attribute="visible">
        <div class="HotspotAnnotation">Suspension Mount</div>
    </button><button class="Hotspot" slot="hotspot-3" data-position="-0.01655026341700197m 0.022321588405448248m -0.08587402729950076m" data-normal="-0.5123241196438401m 0.4815235711019652m 0.7110970727716259m" data-visibility-attribute="visible">
        <div class="HotspotAnnotation">Differential</div>
    </button>
    <div class="progress-bar hide" slot="progress-bar">
        <div class="update-bar"></div>
    </div>
  </model-viewer>
</center>

### Software
* Control an RC car using inputs from Unity3D
* View live camera feed from said car in Unity3D
* Low latency and intuitive control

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

### Hardware
Files: <a href="https://github.com/Basement-Builders-Club/RC-Mechanical" target="_blank">https://github.com/Basement-Builders-Club/RC-Mechanical</a>
* The car should be small to manage 3D printability
* It should contain as many mechanisms found in actual cars as possible
* Minimize usage of COTS components where custom pieces would be more interesting to design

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

### Open source models used
* <a href="https://grabcad.com/library/battery-holder-for-4xaa-batteries-1" target="_blank">Battery Holder for 4xAA Batteries</a> by jimmi henry</br>
* <a href="https://grabcad.com/library/raspberry-pi-camera-4" target="_blank">Raspberry Pi Camera</a> by Peter Höjerslev</br>
* <a href="https://grabcad.com/library/a2212-1000-kv-bldc-brushless-dc-motor-1" target="_blank">A2212 1000 KV BLDC Brushless DC Motor</a> by Jason Joseph Dsilva</br>
* <a href="https://grabcad.com/library/tower-pro-mg90s-1" target="_blank">Tower Pro MG90S</a> by Danilo Freitas
* Various screws, nuts, and gears from GoBilda and McMaster-Carr