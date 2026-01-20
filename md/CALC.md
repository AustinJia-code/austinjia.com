# Binary Mechanical Calculator
A mechanical binary calculator, inspired by the [Curta](https://en.wikipedia.org/wiki/Curta).

***Repository**: <a href="https://a360.co/4cxcY0r" target="_blank">https://a360.co/4cxcY0r</a>*

***Software**: Fusion360*
<hr>

### Demo
<center><iframe src="https://utexas3541.autodesk360.com/g/shares/SH30dd5QT870c25f12fc65e415688a46f927?mode=embed" width="640" height="480" allowfullscreen="true" webkitallowfullscreen="true" mozallowfullscreen="true"  frameborder="0"></iframe></center>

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