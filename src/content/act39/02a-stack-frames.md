---
id: c-stack-frames
kind: predict
language: c
title: Trace a nested playback
system: Frame recorder
symbol: equipment
scene: console
skills: c-control, reading-code
---

## Briefing

The recorder unwinds an old log by calling the same function for each previous frame. Track the order in which those calls finish.

## Objective

Match each entry into `replay` to its return. Which call finishes first? Type each line exactly as it prints.

## Concept

Each function call has its own parameters and local variables. Think of the pending calls as a stack. The latest call returns first, then its caller resumes just after the call. A base case stops the chain. When a function returns, the lifetime of its ordinary local variables ends. Keeping their addresses for later use would be unsafe.

## Hints

1. Write down each value of n on the way in.
2. After the zero case returns, resume the innermost waiting call.

## Program

```c
#include <stdio.h>

void replay(int n) {
    if (n == 0) return;
    printf("in %d\n", n);
    replay(n - 1);
    printf("out %d\n", n);
}

int main(void) {
    replay(2);
    return 0;
}
```

## Output

```text
in 2
in 1
out 1
out 2
```

## Restored

The trace shows which frame has finished and which one is waiting.
