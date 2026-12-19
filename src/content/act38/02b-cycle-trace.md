---
id: c-cycle-trace
kind: predict
language: c
title: Step through the delay
system: Timing relay
symbol: controller
scene: console
skills: c-control, reading-code
---

## Briefing

The relay waits for a short countdown before it closes again. Follow the countdown while the crew tests the buzzer.

## Objective

Track when the loop prints the remaining count and when it increments the buzzer count. Type each line exactly as it prints.

## Concept

A `while` loop tests its condition before each pass. After a pass it returns to that same test using the latest values. Here `--` reduces a variable by one and `++` increases it by one. Trace the point where each print happens, including the one after the closing brace.

## Hints

1. Start with three seconds left.
2. The final print reports how many times the loop body ran.

## Program

```c
#include <stdio.h>

int main(void) {
    int left = 3;
    int buzzes = 0;
    while (left > 0) {
        printf("%d\n", left);
        left--;
        buzzes++;
    }
    printf("buzzes %d\n", buzzes);
    return 0;
}
```

## Output

```text
3
2
1
buzzes 3
```

## Restored

The third buzz gives the signal to close the relay.
