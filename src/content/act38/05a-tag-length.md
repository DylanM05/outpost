---
id: c-tag-length
kind: predict
language: c
title: Read past the label
system: Cable labels
symbol: instrument
scene: console
skills: c-arrays, reading-code
---

## Briefing

Each cable carries an eight-byte label. The printer claims that one label is only three characters long. Compare the storage with the text.

## Objective

Compare the space reserved for the tag with the text visible before the first zero byte. Type each line exactly as it prints.

## Concept

A C string ends at the first zero byte, written `'\0'`. A string literal includes that terminator automatically. In `char s[6] = "OK";` the array has six bytes, while `strlen(s)` from `<string.h>` counts just the two characters before the terminator. Only call `strlen` on a terminated string.

## Hints

1. The first line prints storage size and text length.
2. The write on the next line brings the terminator closer to the start.

## Program

```c
#include <stdio.h>
#include <string.h>

int main(void) {
    char tag[8] = "A17";
    printf("%zu %zu\n", sizeof tag, strlen(tag));
    tag[1] = '\0';
    printf("%s\n", tag);
    return 0;
}
```

## Output

```text
8 3
A
```

## Restored

The printer and the storage monitor agree about the same label.
