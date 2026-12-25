---
id: varint-trace
kind: predict
title: Trace Base-128 varint byte encoding for small vs. large integers
system: Socket bench
symbol: instrument
scene: console
skills: protobuf-grpc, reading-code
---

## Briefing

JSON writes the integer `150` as three ASCII characters. A fixed 64-bit integer takes eight bytes for any value. **Protocol Buffers** uses **Base-128 varints**: 7 payload bits per byte (least-significant group first), with the top bit (`0x80`) set to `1` if more bytes follow!

## Objective

Trace the Base-128 varint encoder below and predict **every line it prints**.

## Concept

Take `n = 150`, or `0b10010110`.
- The low seven bits are `0b0010110`, which is 22. Shifting right by seven leaves 1, so more bytes follow. Set the top bit: `22 | 0x80` is 150, or `0x96`.
- The remaining value is 1. Nothing follows it, so the last byte is `0x01`.
- The result is `96 01`.

## Hints

1. Seven bits hold values up to 127. Which of the four inputs fit in one byte?
2. For a larger value, find the low seven bits first. Then add 128 to that byte because another one follows.
3. The low seven bits of 300 are `300 - 256`. The `:02x` format prints each byte as two hexadecimal digits.

## Program

```python
def encode_varint(n):
    out = bytearray()
    while True:
        chunk = n & 0x7F
        n >>= 7
        if n:
            out.append(chunk | 0x80)
        else:
            out.append(chunk)
            break
    return " ".join(f"{b:02x}" for b in out)

for val in [1, 127, 128, 300]:
    print(f"{val} -> {encode_varint(val)}")
```

## Output

```text
1 -> 01
127 -> 7f
128 -> 80 01
300 -> ac 02
```

## Restored

You traced how Base-128 varints pack small numbers into a single byte while scaling smoothly to arbitrary widths.
