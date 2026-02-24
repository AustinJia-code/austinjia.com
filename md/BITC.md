# Bit-C C Compiler</br>
An itsy Bit-C C compiler targeting x86-64  </br>

***Repository**: <a href="https://github.com/AustinJia-code/Bit-C-Compiler" target="_blank">https://github.com/AustinJia-code/Bit-C-Compiler</a>*
<hr>

### About
I have always felt compilers were a bit of a black box, so this project was
intended to shed some light on how they work. It includes a lexer, parser, and
code generation from C to x86 with a few optimizations baked in.

### Lexer
The lexer's role is to convert an input file to tokens, leaving the burden of
validating structure/syntax for the parser down the line.

### Parser
The parser converts tokens to an abstract syntax tree, which is ironically a
more concrete representation of the code structure. I built out a 
recursive-descent parser, which evaluates each token in order, recursively
moving to the next token within each token eval call, and returning in order of
precedence.

The concept was a bit hard to wrap my head around, so here is an example:

### Code Generation
The code generation converts the abstract syntax tree to x86.


This naive implementation was so bad that I just had to improve it a bit (to a 
naive++ implmementation). Because values were individually popped and pulled to the stack to be operated on, something as simple as ```2 + 3``` would be translated to:
```cpp
push 2
push 3
pop eax
pop edx
add eax edx
```

The aformentioned naive++ implementation is register allocation with stack
spill.

*only use 3*
*when get deep spill no good*
*future work here...*

### Optimization
If optimization is on, the compiler does a run-through after generation to fold
integer expressions such that constant operations are never evaluated at
runtime. Additionally, it checks for dead-branches where the conditional is
either always or never true. In these cases, it treates the branch block as a
normal block.

### Testbench (side quest)
For better or for worse, I really dislike dependencies. One thing I've been
ignoring in all of my projects is rigorous testing, so I felt it was finally
time to write my own [header-only test bench](https://github.com/AustinJia-code/Bit-C-Compiler/blob/main/tests/testbench.hpp).

It is built around the ```test``` struct:
```cpp
struct Test
{
    std::string name;
    std::function<bool ()> func;
    TestStatus status;
    ms_t timeout = 0;  // per-test override
};
```

Tests can be added as individuals or as families with dependencies. These
dependencies are useful for notifying if a family passes but another family
that it is built on top fails. Some logical safeguards are in place, primarily
cycle detection to ensure obviously degenerate dependency graphs are warned
against.

The biggest issue with this framework is that spreading tests across multiple
files requires a separate run harness, and furthermore cross-file dependencies
are blind to run success. Right now, the output warns for dependencies not
initialized, and verifying their correctness is left to the programmer.

Claude helped massively with actually writing the tests, which I of course
manually validated.

### Future Work
ELF files were one of the things I never fully understood in Computer
Architecture, so implementing a linker would teach me a lot. However, I am
totally uninspired to follow through, so it will be some time before I get to
it.