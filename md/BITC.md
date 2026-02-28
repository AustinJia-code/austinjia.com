# Bit-C C Compiler</br>
An itsy Bit-C C compiler targeting x86-64  </br>

***Repository**: <a href="https://github.com/AustinJia-code/Bit-C-Compiler" target="_blank">https://github.com/AustinJia-code/Bit-C-Compiler</a>*
<hr>

### About
I have always felt compilers were a bit of a black box, so this project was
intended to shed some light on how they work. It includes a lexer, parser, and
code generation from C to x86 with a few optimizations baked in.

### Lexer
The lexer's role is to simply convert an input file to tokens, leaving the
burden of validating structure/syntax for the parser down the line.

Tokens are the smallest meaningful units of the language. These are keywords
like `int` and `return`, operators like `+` and `==`, literals like `42`, and identifiers like `foo`. The lexer sweeps through the input character by
character, grouping characters into tokens and tagging each with a type and source location. It handles multi-character operators (`==`, `&&`, `||`, `!=`) correctly and tracks line numbers for error reporting.

```c
int x = 2 + 3;
```
becomes
```
INT_TYPE  IDENTIFIER("x")  EQ_OP  INT_LITERAL(2)  ADD_OP  INT_LITERAL(3)  SEMICOLON
```

### Parser
The parser converts tokens to an abstract syntax tree, which is ironically a
more concrete representation of the code structure. I built out a 
recursive-descent parser, which evaluates each token in order, recursively
moving to the next token within each token eval call, and returning in order of
precedence.

The concept was a bit hard to wrap my head around, so here is an example:

`1 + 2 * 3` is parsed as a chain of mutually-recursive calls. Each function
handles one precedence level and calls the next one down for its operands:

```
parse_or()
  └─ parse_and()
       └─ parse_comparison()
            └─ parse_add()                      !!! sees '+' here
                 ├─ parse_mul()
                 │    └─ parse_primary() -> 1
                 └─ parse_mul()                 !!! right side of '+'
                      ├─ parse_primary() -> 2
                      └─ (sees '*')
                           └─ parse_primary() → 3
```

The resulting AST correctly reflects precedence, so `*` binds tighter than `+`:

```
      +
     / \
    1   *
       / \
      2   3
```

Code generation then walks this tree bottom-up, so `2 * 3` is computed before
the addition. The walk is a bit hard to describe concisely, so take a look
at [parser.cpp](https://github.com/AustinJia-code/Bit-C-Compiler/blob/main/src/compiler/parser.cpp) for the full implementation.

### Code Generation
The code generation walks the AST and emits x86-64 assembly. The first version
was a pure stack machine, so every value got pushed, and every operation popped
its two operands, computed a result, and pushed it back, turning `2 + 3` into:
```cpp
push 2
push 3
pop eax
pop edx
add eax edx
```

This implementation was so bad that I just had to improve it a bit into register allocation with stack spilling (naive++ : )). Rather than always going through memory, values are kept in registers as long as possible. Three callee-saved scratch registers (`rbx`, `r12`, `r13`) are tracked in a free-list. I chose three registers to handle the majority of simple operations and to keep the call stack clean for debugging. When evaluating an expression, the codegen grabs a free register, computes into it, and releases it when done. The same `2 + 3` becomes:
```asm
mov  ebx, 2
mov  r12d, 3
add  ebx, r12d
```

No stack traffic at all for simple expressions! The overhead only reappears when
all three registers are simultaneously occupied, at which point the current value is spilled to the stack and popped back when the operation needs it.

Three registers is very conservative. A production compiler would use graph-coloring to optimally assign values across all available registers. For now, spilling is purely first-come-first-served with no cost analysis.

### Optimization
If optimization is on, the compiler does a run-through after parsing to fold
integer expressions such that constant operations are never evaluated at
runtime. Additionally, it checks for dead-branches where the conditional is
either always or never true. In these cases, it treats the branch block as a
normal block.

Consider the following with `-O` enabled:

```c
if (2 + 3 == 5)
{
    return 42;
}

return 0;
```

Constant folding reduces `2 + 3` to `5` and `5 == 5` to `1`. Dead branch
elimination then sees a constant-true condition and inlines the body, dropping
the `if` wrapper entirely. No branch instruction is ever emitted (except to
jump to the return label), although the redundant instructions to return 0 still remains.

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

Claude helped massively with writing the actual tests, which I manually validated.

### Future Work
Beyond the endless list of C language features I could add support for, there
are some other huge concepts I could explore with this project. ELF files were
one of the things I never fully understood in Computer Architecture, so
implementing an assembler and linker would teach me a lot. However, I am totally uninspired to follow through, so it will be some time before I get to it.