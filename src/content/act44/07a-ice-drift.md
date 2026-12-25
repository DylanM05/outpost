---
id: skiff-ice-drift
kind: code
language: python
title: Pilot the rescue skiff
system: Rescue crossing
symbol: controller
scene: arcade
skills: python-game, python-motion, python-pygame
assessment: true
---

## Briefing

The last rescue run before the thaw is yours. Assemble the game from the parts you tested and pilot it through the channel.

## Objective

Finish `Game.update(dt, axis)` and `Game.draw(surface)` in the supplied program. The constructor, physics, painters and desktop loop are ready. Make the following happen on each update with 0 to 0.05 elapsed seconds.

1. Leave a finished game frozen. Otherwise steer the skiff and scroll the water by 36 pixels per second, wrapping every 40 pixels.
2. Preserve the spawn clock remainder. Every 0.75 seconds append a drift using the game’s random generator and current count, then increment the count.
3. Move all objects including new arrivals. Discard departed objects. Resolve every contact after movement, keeping survivors and adding five points per collected buoy even on the frame that ends the run. Ice ends the game.
4. Draw water, remaining objects in order and finally the skiff. Drawing must work even after a loss and must leave the simulation unchanged.

Pass the visible checks to play. Steer with the arrow keys or the on-screen controls. To run locally, save the full program as `ice_drift.py` and run `python ice_drift.py` in your pygame-ce environment. Press R after a loss to restart or Escape to close.

## Concept

The game has two hosts. Outpost supplies time and direction and displays the surface in the page. Desktop Python runs the code guarded by `if __name__ == "__main__"`. Keep host-specific details there so the same simulation works on either display. A seed gives you a way to replay the exact same course while you diagnose a bug.

## Setup

```text
python-arcade
```

## Hints

1. Look for class Game near the end of the file. Trace the first frame where the timer crosses its threshold.
2. Use the two return values from advance_clock and all three from resolve. Separate changing positions from drawing them.

## Starter

```python
import random
import pygame


class Skiff:
    def __init__(self, x=160):
        self.x = float(x)
        self.y = 166
        self.radius = 8

    def move(self, dt, axis):
        self.x = max(24, min(296, self.x + 140 * axis * dt))


class Drift:
    def __init__(self, kind, x, y, speed):
        self.kind = kind
        self.x = x
        self.y = float(y)
        self.speed = speed
        self.radius = 5 if kind == "buoy" else 12

    def advance(self, dt):
        self.y += self.speed * dt
        return self.y - self.radius < 200


def touches(a, b):
    dx, dy = a.x - b.x, a.y - b.y
    return dx * dx + dy * dy <= (a.radius + b.radius) ** 2


def spawn(rng, count):
    kind = "buoy" if count % 3 == 0 else "ice"
    x = rng.randint(30, 290)
    speed = min(125, 70 + 2 * count)
    return Drift(kind, x, -12, speed)


def advance_clock(elapsed, dt):
    elapsed += dt
    if elapsed >= 0.75:
        return elapsed - 0.75, True
    return elapsed, False


def drift_step(objects, dt):
    return [obj for obj in objects if obj.advance(dt)]


def resolve(skiff, objects):
    survivors = []
    points = 0
    lost = False
    for obj in objects:
        if not touches(skiff, obj):
            survivors.append(obj)
        elif obj.kind == "buoy":
            points += 5
        else:
            lost = True
    return survivors, points, lost


def paint_water(surface, scroll):
    surface.fill((12, 36, 53))
    for row in range(-1, 6):
        y = row * 40 + int(scroll)
        for x in range(30, 300, 37):
            offset = (x * 11) % 30
            pygame.draw.line(surface, (27, 65, 81), (x, y + offset), (x + 2, y + offset + 8))
        for edge, side in [(0, 1), (319, -1)]:
            def coast(width, color):
                points = [(edge, y), (edge + side * width, y),
                          (edge + side * (width-4), y+12),
                          (edge + side * (width+1), y+23),
                          (edge + side * width, y+40), (edge, y+40)]
                pygame.draw.polygon(surface, color, points)
            coast(15, (64, 132, 154))
            coast(12, (182, 226, 229))
            coast(6, (230, 246, 240))


def paint_drift(surface, obj):
    x, y = round(obj.x), round(obj.y)
    if obj.kind == "buoy":
        pygame.draw.circle(surface, (155, 98, 28), (x, y), 8, 1)
        pygame.draw.circle(surface, (255, 185, 54), (x, y), 5)
        pygame.draw.circle(surface, (255, 249, 193), (x-2, y-2), 1)
    else:
        rim = [(-12, 1), (-7, -10), (4, -12), (12, -3), (8, 10), (-5, 12)]
        pygame.draw.polygon(surface, (84, 158, 184), [(x+i, y+j) for i,j in rim])
        pygame.draw.polygon(surface, (187, 231, 242), [(x+i, y+j-2) for i,j in rim])
        pygame.draw.polygon(surface, (234, 251, 249), [(x-9,y-2),(x-6,y-10),(x+4,y-12),(x+2,y-5)])


def paint_skiff(surface, player):
    x, y = round(player.x), round(player.y)
    for side in [-1, 1]:
        pygame.draw.line(surface, (63, 136, 156), (x+side*4, y+7), (x+side*10, y+19), 2)
    pygame.draw.polygon(surface, (223, 243, 225), [(x,y-10),(x-8,y+8),(x+8,y+8)])
    pygame.draw.polygon(surface, (232, 81, 40), [(x,y-7),(x-5,y+6),(x+5,y+6)])
    pygame.draw.rect(surface, (25, 48, 56), (x-2,y,5,4))


def steering(keys):
    return int(keys[pygame.K_RIGHT]) - int(keys[pygame.K_LEFT])


def closing(events):
    return any(e.type == pygame.QUIT or
               (e.type == pygame.KEYDOWN and e.key == pygame.K_ESCAPE)
               for e in events)


def seconds(clock):
    ms = clock.tick(60)
    return min(ms / 1000, 0.05)


def frame(pg, game, window, surface, clock):
    if closing(pg.event.get()):
        return False
    dt = seconds(clock)
    keys = pg.key.get_pressed()
    game.update(dt, steering(keys))
    game.draw(surface)
    pg.transform.scale(surface, window.get_size(), window)
    pg.display.flip()
    return True


class Game:
    def __init__(self, seed=7):
        self.rng = random.Random(seed)
        self.player = Skiff()
        self.objects = []
        self.elapsed = 0.0
        self.count = 0
        self.score = 0
        self.over = False
        self.scroll = 0.0

    def update(self, dt, axis):
        pass

    def draw(self, surface):
        pass


def run(pg):
    pg.init()
    try:
        window = pg.display.set_mode((960, 600))
        surface = pg.Surface((320, 200))
        clock = pg.time.Clock()
        game = Game()
        while frame(pg, game, window, surface, clock):
            suffix = " | R to restart" if game.over else ""
            pg.display.set_caption(f"Ice drift | Score {game.score}{suffix}")
            if game.over and pg.key.get_pressed()[pg.K_r]:
                game = Game()
    finally:
        pg.quit()


if __name__ == "__main__":
    run(pygame)
```

## Checks

```python
import pygame
Game, Drift = get("Game"), get("Drift")
g = Game()
g.elapsed = 0.73
g.update(0.05, -1)
check("Helm and current", lambda: g.player.x == 153 and abs(g.scroll - 1.8) < 1e-8)
check("First buoy underway", lambda: g.count == 1 and len(g.objects) == 1 and g.objects[0].kind == "buoy" and abs(g.objects[0].y + 8.5) < 1e-8 and abs(g.elapsed - 0.03) < 1e-8)
g.objects = [Drift("buoy",153,166,10), Drift("ice",70,60,20)]
g.update(0.05, 0)
check("Collect once", lambda: g.score == 5 and not g.over and len(g.objects) == 1)
surface = pygame.Surface((320,200))
g.draw(surface)
expect("Ice painted", lambda: surface.get_at((70,61))[:3], (187,231,242))
expect("Window painted", lambda: surface.get_at((153,166))[:3], (25,48,56))
expect("Blue water", lambda: surface.get_at((50,80))[:3], (12,36,53))
```

## Hidden checks

```python
g.scroll = 39
g.objects = [Drift("ice",160,145,50), Drift("buoy",160,152,40), Drift("ice",41,211,30), Drift("buoy",90,33,80)]
g.update(0.05, 1)
check("Last collection before loss", lambda: g.over and g.score == 10 and abs(g.scroll-0.8) < 1e-8 and len(g.objects) == 1 and g.objects[0].y == 37)
g.draw(surface)
expect("Final pose", lambda: surface.get_at((160,166))[:3], (25,48,56))
def snapshot():
    return (g.score, g.player.x, g.scroll, g.elapsed, g.count, g.over, [(o.x,o.y) for o in g.objects])
before = snapshot()
g.update(0.05, 1)
g.draw(surface)
expect("Frozen after loss", snapshot, before)
def route(seed):
    game = Game(seed)
    for _ in range(40):
        game.update(0.04, 0)
    return [(obj.kind, obj.x) for obj in game.objects]
import random
r = random.Random(42)
expect("Follow the supplied seed", lambda: route(42), [("buoy", r.randint(30,290)), ("ice", r.randint(30,290))])
late = Game()
late.count, late.elapsed = 5, 0.74
late.update(0.02, 0)
check("Later arrival", lambda: late.count == 6 and len(late.objects) == 1 and late.objects[0].speed == 80, "Use the current count for the new object, then add one to it.")
```

## Solution

```python
import random
import pygame


class Skiff:
    def __init__(self, x=160):
        self.x = float(x)
        self.y = 166
        self.radius = 8

    def move(self, dt, axis):
        self.x = max(24, min(296, self.x + 140 * axis * dt))


class Drift:
    def __init__(self, kind, x, y, speed):
        self.kind = kind
        self.x = x
        self.y = float(y)
        self.speed = speed
        self.radius = 5 if kind == "buoy" else 12

    def advance(self, dt):
        self.y += self.speed * dt
        return self.y - self.radius < 200


def touches(a, b):
    dx, dy = a.x - b.x, a.y - b.y
    return dx * dx + dy * dy <= (a.radius + b.radius) ** 2


def spawn(rng, count):
    kind = "buoy" if count % 3 == 0 else "ice"
    x = rng.randint(30, 290)
    speed = min(125, 70 + 2 * count)
    return Drift(kind, x, -12, speed)


def advance_clock(elapsed, dt):
    elapsed += dt
    if elapsed >= 0.75:
        return elapsed - 0.75, True
    return elapsed, False


def drift_step(objects, dt):
    return [obj for obj in objects if obj.advance(dt)]


def resolve(skiff, objects):
    survivors = []
    points = 0
    lost = False
    for obj in objects:
        if not touches(skiff, obj):
            survivors.append(obj)
        elif obj.kind == "buoy":
            points += 5
        else:
            lost = True
    return survivors, points, lost


def paint_water(surface, scroll):
    surface.fill((12, 36, 53))
    for row in range(-1, 6):
        y = row * 40 + int(scroll)
        for x in range(30, 300, 37):
            offset = (x * 11) % 30
            pygame.draw.line(surface, (27, 65, 81), (x, y + offset), (x + 2, y + offset + 8))
        for edge, side in [(0, 1), (319, -1)]:
            def coast(width, color):
                points = [(edge, y), (edge + side * width, y),
                          (edge + side * (width-4), y+12),
                          (edge + side * (width+1), y+23),
                          (edge + side * width, y+40), (edge, y+40)]
                pygame.draw.polygon(surface, color, points)
            coast(15, (64, 132, 154))
            coast(12, (182, 226, 229))
            coast(6, (230, 246, 240))


def paint_drift(surface, obj):
    x, y = round(obj.x), round(obj.y)
    if obj.kind == "buoy":
        pygame.draw.circle(surface, (155, 98, 28), (x, y), 8, 1)
        pygame.draw.circle(surface, (255, 185, 54), (x, y), 5)
        pygame.draw.circle(surface, (255, 249, 193), (x-2, y-2), 1)
    else:
        rim = [(-12, 1), (-7, -10), (4, -12), (12, -3), (8, 10), (-5, 12)]
        pygame.draw.polygon(surface, (84, 158, 184), [(x+i, y+j) for i,j in rim])
        pygame.draw.polygon(surface, (187, 231, 242), [(x+i, y+j-2) for i,j in rim])
        pygame.draw.polygon(surface, (234, 251, 249), [(x-9,y-2),(x-6,y-10),(x+4,y-12),(x+2,y-5)])


def paint_skiff(surface, player):
    x, y = round(player.x), round(player.y)
    for side in [-1, 1]:
        pygame.draw.line(surface, (63, 136, 156), (x+side*4, y+7), (x+side*10, y+19), 2)
    pygame.draw.polygon(surface, (223, 243, 225), [(x,y-10),(x-8,y+8),(x+8,y+8)])
    pygame.draw.polygon(surface, (232, 81, 40), [(x,y-7),(x-5,y+6),(x+5,y+6)])
    pygame.draw.rect(surface, (25, 48, 56), (x-2,y,5,4))


def steering(keys):
    return int(keys[pygame.K_RIGHT]) - int(keys[pygame.K_LEFT])


def closing(events):
    return any(e.type == pygame.QUIT or
               (e.type == pygame.KEYDOWN and e.key == pygame.K_ESCAPE)
               for e in events)


def seconds(clock):
    ms = clock.tick(60)
    return min(ms / 1000, 0.05)


def frame(pg, game, window, surface, clock):
    if closing(pg.event.get()):
        return False
    dt = seconds(clock)
    keys = pg.key.get_pressed()
    game.update(dt, steering(keys))
    game.draw(surface)
    pg.transform.scale(surface, window.get_size(), window)
    pg.display.flip()
    return True


class Game:
    def __init__(self, seed=7):
        self.rng = random.Random(seed)
        self.player = Skiff()
        self.objects = []
        self.elapsed = 0.0
        self.count = 0
        self.score = 0
        self.over = False
        self.scroll = 0.0

    def update(self, dt, axis):
        if self.over:
            return
        self.player.move(dt, axis)
        self.scroll = (self.scroll + 36 * dt) % 40
        self.elapsed, due = advance_clock(self.elapsed, dt)
        if due:
            self.objects.append(spawn(self.rng, self.count))
            self.count += 1
        active = drift_step(self.objects, dt)
        self.objects, points, self.over = resolve(self.player, active)
        self.score += points

    def draw(self, surface):
        paint_water(surface, self.scroll)
        for obj in self.objects:
            paint_drift(surface, obj)
        paint_skiff(surface, self.player)


def run(pg):
    pg.init()
    try:
        window = pg.display.set_mode((960, 600))
        surface = pg.Surface((320, 200))
        clock = pg.time.Clock()
        game = Game()
        while frame(pg, game, window, surface, clock):
            suffix = " | R to restart" if game.over else ""
            pg.display.set_caption(f"Ice drift | Score {game.score}{suffix}")
            if game.over and pg.key.get_pressed()[pg.K_r]:
                game = Game()
    finally:
        pg.quit()


if __name__ == "__main__":
    run(pygame)
```

## Restored

The skiff is ready for another run. Keep the script and try changing the speed curve or the look of the water.
