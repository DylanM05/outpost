// Exercises using this prelude have small heaps and positive allocation sizes.
// Track live blocks by base address, including moves caused by realloc.
#include <stdlib.h>
#include <stdint.h>

static void *op_blocks[128];
static size_t op_sizes[128];
static int op_live, op_invalid, op_calls;
static int op_fail_after = -1;

static int op_find(const void *p) {
    for (int i = 0; i < op_live; i++) {
        if (op_blocks[i] == p) return i;
    }
    return -1;
}

static size_t op_size(const void *p) {
    int i = op_find(p);
    return i < 0 ? 0 : op_sizes[i];
}

static int op_fail(void) {
    op_calls++;
    if (op_fail_after < 0) return 0;
    return op_fail_after-- == 0;
}

static void *op_record(void *p, size_t bytes) {
    if (p) {
        op_blocks[op_live] = p;
        op_sizes[op_live++] = bytes;
    }
    return p;
}

static void *op_malloc(size_t bytes) {
    if (op_live == 128 || op_fail()) return NULL;
    return op_record(malloc(bytes), bytes);
}

static void *op_calloc(size_t count, size_t size) {
    if (op_live == 128 || op_fail()) return NULL;
    return op_record(calloc(count, size), count * size);
}

static void op_free(void *p) {
    if (!p) return;
    int i = op_find(p);
    if (i < 0) {
        op_invalid++;
        return;
    }
    op_live--;
    op_blocks[i] = op_blocks[op_live];
    op_sizes[i] = op_sizes[op_live];
    free(p);
}

static void *op_realloc(void *p, size_t bytes) {
    if (!p) return op_malloc(bytes);
    int i = op_find(p);
    if (i < 0 || !bytes) {
        op_invalid++;
        return NULL;
    }
    if (op_fail()) return NULL;
    void *next = realloc(p, bytes);
    if (next) {
        op_blocks[i] = next;
        op_sizes[i] = bytes;
    }
    return next;
}

#define malloc op_malloc
#define calloc op_calloc
#define realloc op_realloc
#define free op_free
#line 1 "main.c"
