---
id: c-power-up
kind: predict
language: c
title: Read the startup display
system: Current meter
symbol: instrument
scene: console
skills: c-values, reading-code
---

## Briefing

For years the switchyard ran on an old C controller. Its display wakes up one character at a time. Check the first two lines against the maintenance log.

## Objective

Match each format code to its value, then update the current for the next line. Type each line exactly as it prints.

## Concept

The compiler translates C source into a program before it can run. Execution starts inside `main`. The header `<stdio.h>` declares `printf`. A declaration like `int amps = 6;` gives a whole number a name and an initial value. A `char` stores a single character here.

In a format string, `%c` prints a character, `%d` prints an integer and `\n` moves to the next line. `+=` changes the stored value. The final `return 0;` tells the system that the program finished successfully.

## Hints

1. Match the inputs to the format markers in order.
2. Only the second line sees the increased reading.

## Program

```c
#include <stdio.h>

int main(void) {
    char bank = 'B';
    int amps = 6;
    printf("%c %d\n", bank, amps);
    amps += 4;
    printf("%d\n", amps);
    return 0;
}
```

## Output

```text
B 6
10
```

## Restored

The display agrees with the handwritten startup log.
