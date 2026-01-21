# Binary Mechanical Calculator
A mechanical binary calculator, inspired by the [Curta](https://en.wikipedia.org/wiki/Curta).

***Repository**: <a href="https://a360.co/4cxcY0r" target="_blank">https://a360.co/4cxcY0r</a>*
<hr>

### Model
<center>
<model-viewer src="/images/CALC/BurtaCompressed.glb" style="width: 100%; height: 500px;" ar ar-modes="webxr scene-viewer quick-look" camera-controls tone-mapping="neutral" poster="poster.webp" shadow-intensity="1.47" exposure="0.3" environment-image="legacy" shadow-softness="1" camera-orbit="406.9deg 63deg 0.2605m" field-of-view="30deg" camera-target="0m 0.02m 0m">
    <button class="Hotspot" slot="hotspot-1" data-position="0.043168294859473245m 0.051434467075687926m 0.009674357841249728m" data-normal="0.6344661192567151m -0.004908074105167982m 0.7729350906278625m" data-visibility-attribute="visible">
        <div class="HotspotAnnotation">Carry Lever</div>
    </button><button class="Hotspot" slot="hotspot-2" data-position="0.057697815328487764m 0.008962207776377766m 0.022058733914802613m" data-normal="0.9702957057419038m 0m 0.24192197795739995m" data-visibility-attribute="visible">
        <div class="HotspotAnnotation">Input</div>
    </button><button class="Hotspot" slot="hotspot-3" data-position="0.025304946978951505m 0.07444952604727707m 0.05133155949630412m" data-normal="0.5044953911239978m 0.8299628193913358m -0.23800445114037147m" data-visibility-attribute="visible">
        <div class="HotspotAnnotation">Output</div>
    </button><button class="Hotspot" slot="hotspot-7" data-position="-0.017054191366635305m 0.029412288764332696m -0.01751690526943634m" data-normal="-0.9405269839774709m 0m 0.3397189903585647m" data-visibility-attribute="visible">
        <div class="HotspotAnnotation">LSB Gear</div>
    </button><button class="Hotspot" slot="hotspot-8" data-position="-0.017544690161032266m 0.013160316681924918m -0.019057042169410066m" data-normal="-0.9793852209076912m 0m 0.20200145808283954m" data-visibility-attribute="visible">
        <div class="HotspotAnnotation">Subtraction Gear</div>
    </button><button class="Hotspot" slot="hotspot-9" data-position="-0.017461661624387288m 0.005290140890962913m -0.018654486056818326m" data-normal="-0.9793852209076912m 0m 0.20200145808283954m" data-visibility-attribute="visible">
        <div class="HotspotAnnotation">Addition Gear</div>
    </button><button class="Hotspot" slot="hotspot-10" data-position="-0.01654269275400331m 0.050137863204520954m -0.01683841219506861m" data-normal="-0.5582319841595342m -0.0033765650216206287m -0.8296780403686507m" data-visibility-attribute="visible">
        <div class="HotspotAnnotation">Carry Gear</div>
    </button>
</model-viewer>
</center>

### About
The calculator uses a sequence of gears and carry levers to demonstrate binary
addition and subtraction.

To add, set the levers at the base, then crank the handle clockwise once. When a
lever is depressed (input bit $1$), its gear is able to interface with the
lowest central gear, rotating the output bevel once:

<center><img src="/images/CALC/input0.png" width="320" style="height: auto;">   <img src="/images/CALC/input1.png" width="320" style="height: auto;"></center>
<center><i>Input Options</i></center>

When an output gear rotates to from $1$ to $0$, a tab on the output bevel
depresses the carry lever, which then triggers a rotation on the next most
significant bit:
<center><img src="/images/CALC/carry.png" width="500" style="height: auto;"></center>
<center><i>LSB Carry Lever</i></center>

The topmost gear handles carry increments and clears the carry levers every 
crank by raising them:
<center><img src="/images/CALC/carrygear.png" width="500" style="height: auto;"></center>
<center><i>Carry Gear</i></center>

To subtract, you simply lift the crank, which causes it to disengage from
depressed levers and engage with zeroed levers. The least significant bit
has a unique upper gear that engages with the subtract central gear (second from
the bottom) when it is set to one in subtract mode:
<center><img src="/images/CALC/subtract.png" width="500" style="height: auto;"></center>
<center><i>Subtract Mode</i></center>

This unique upper subtract gear also interfaces with a unique central gear
(top in the above image), which has twice the number of teeth as the normal
central gears. It is responsible for spinning the least significant shaft twice
when it is set to $0$ in subtract mode. This ensures proper two's complement
subtraction.