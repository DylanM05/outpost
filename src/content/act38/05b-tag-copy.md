---
id: c-tag-copy
kind: code
language: c
title: Fit a label in its slot
system: Cable labels
symbol: instrument
scene: tests
skills: c-arrays
---

## Briefing

A replacement printer sends variable-length ASCII codes. Stop a long label from spilling into the next cable’s slot.

## Objective

Write `int label(char dst[], int capacity, const char src[])`. Copy as many characters of the terminated ASCII string `src` as will fit, reserving one byte for `'\0'`. Terminate the result if capacity is positive. For zero capacity, write nothing. Return the number of characters copied, excluding the terminator. The buffers are separate and the capacity is nonnegative. Leave bytes after the terminator alone.

## Concept

The last valid index of a nonempty buffer is `capacity - 1`. Test the space remaining before each copy. Use `&&` to require both available space and another source character. C stops testing after the first false condition. When the loop ends, the number of characters already copied is the index for the terminator.

## Hints

1. A one-byte slot can hold only the terminator.
2. Test the capacity before writing any byte, including the final zero.

## Starter: guided

```diff
-    while (i + 1 < capacity && src[i] != '\0') {
+    // How many bytes does one terminator require?
+    while (i + 2 < capacity && src[i] != '\0') {
```

## Starter: standard

```c
int label(char dst[], int capacity, const char src[]) {
    return 0;
}
```

## Starter: challenge

```c

```

## Checks

```c
char a[5] = "----", b[4] = "???";
check("Short name", label(a, 5, "A") == 1 && a[0] == 'A' && a[1] == '\0' && a[2] == '-', "Copy A, then zero, then stop.");
check("Trim to fit", label(b, 4, "WEST") == 3 && memcmp(b, "WES", 4) == 0, "Fit WES and a zero into four bytes.");
```

## Hidden checks

```c
char v[] = "****";
check("Zero capacity", label(v, 0, "Z") == 0 && v[0] == '*', "Write nothing.");
check("Just the terminator", label(v, 1, "Z") == 0 && v[0] == '\0' && v[1] == '*', "Store an empty string.");
check("Exact fit", label(v, 4, "123") == 3 && memcmp(v, "123", 4) == 0, "Use the final available byte.");
check("Empty input", label(v, 4, "") == 0 && v[0] == '\0' && v[1] == '2', "Stop after the first byte.");
```

## Solution

```c
int label(char dst[], int capacity, const char src[]) {
    int i = 0;
    while (i + 1 < capacity && src[i] != '\0') {
        dst[i] = src[i];
        i++;
    }
    if (capacity > 0) dst[i] = '\0';
    return i;
}
```

## Restored

The printer can label even the narrowest connector on the rail.
