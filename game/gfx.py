"""Drawing helpers: palette, pixel text, sprites from text art."""
import pygame

from . import font

W, H = 256, 240  # the game screen, in 8-bit pixels

# Our own small palette (named so sprite art can use one letter per pixel).
PAL = {
    "k": (0, 0, 0),
    "K": (24, 24, 48),
    "w": (252, 252, 252),
    "g": (124, 124, 124),
    "G": (188, 188, 188),
    "d": (60, 60, 60),
    "r": (216, 40, 0),
    "R": (252, 120, 108),
    "o": (248, 120, 0),
    "y": (248, 216, 0),
    "Y": (255, 240, 160),
    "b": (0, 88, 248),
    "B": (104, 176, 252),
    "n": (0, 40, 120),
    "c": (60, 188, 252),
    "e": (0, 168, 0),
    "E": (184, 248, 24),
    "t": (0, 88, 0),
    "s": (252, 196, 160),
    "S": (200, 124, 80),
    "h": (40, 28, 20),
    "H": (140, 84, 24),
    "m": (100, 52, 0),
    "p": (176, 72, 192),
    "P": (248, 184, 248),
    "v": (92, 100, 116),
}

BLACK = PAL["k"]
WHITE = PAL["w"]


def col(c):
    if isinstance(c, str):
        return PAL[c]
    return c


# --- text -----------------------------------------------------------------

_glyph_cache = {}


def _glyph_surface(ch, color):
    key = (ch, color)
    s = _glyph_cache.get(key)
    if s is None:
        rows = font.glyph(ch)
        s = pygame.Surface((len(rows[0]), 7), pygame.SRCALPHA)
        for y, row in enumerate(rows):
            for x, px in enumerate(row):
                if px == "#":
                    s.set_at((x, y), color)
        _glyph_cache[key] = s
    return s


def text_width(s, scale=1):
    return len(s) * font.CELL_W * scale - scale


def text(surf, s, x, y, color="w", scale=1, align="left", shadow=None):
    """Draw pixel text. align is left, center or right around x."""
    color = col(color)
    if align == "center":
        x = x - text_width(s, scale) // 2
    elif align == "right":
        x = x - text_width(s, scale)
    if shadow is not None:
        text(surf, s, x + scale, y + scale, shadow, scale)
    cx = x
    for ch in s:
        if ch != " ":
            g = _glyph_surface(ch, color)
            if scale != 1:
                g = pygame.transform.scale(g, (g.get_width() * scale, 7 * scale))
            surf.blit(g, (cx, y))
        cx += font.CELL_W * scale
    return cx


def wrap(s, max_chars):
    """Split text into lines no longer than max_chars, keeping words whole."""
    out = []
    for para in s.split("\n"):
        line = ""
        for word in para.split(" "):
            if not line:
                line = word
            elif len(line) + 1 + len(word) <= max_chars:
                line += " " + word
            else:
                out.append(line)
                line = word
        out.append(line)
    return out


def text_box(surf, s, x, y, w, color="w", bg="k", border="w", pad=4):
    """A boxed, word-wrapped speech or info box. Returns its height."""
    max_chars = max(1, (w - pad * 2 + 1) // font.CELL_W)
    lines = wrap(s, max_chars)
    h = len(lines) * font.CELL_H + pad * 2 - 2
    pygame.draw.rect(surf, col(bg), (x, y, w, h))
    if border:
        pygame.draw.rect(surf, col(border), (x, y, w, h), 1)
    for i, line in enumerate(lines):
        text(surf, line, x + pad, y + pad + i * font.CELL_H, color)
    return h


# --- shapes ---------------------------------------------------------------

def rect(surf, c, x, y, w, h):
    pygame.draw.rect(surf, col(c), (int(x), int(y), int(w), int(h)))


def frame(surf, c, x, y, w, h):
    pygame.draw.rect(surf, col(c), (int(x), int(y), int(w), int(h)), 1)


def disc(surf, c, x, y, r):
    pygame.draw.circle(surf, col(c), (int(x), int(y)), int(r))


def ellipse(surf, c, x, y, w, h):
    pygame.draw.ellipse(surf, col(c), (int(x), int(y), int(w), int(h)))


# --- sprites --------------------------------------------------------------

_sprites = {}
_sprite_cache = {}


def define(name, rows, remap=None):
    """Register a sprite from rows of palette letters ('.' is clear)."""
    width = max(len(r) for r in rows)
    s = pygame.Surface((width, len(rows)), pygame.SRCALPHA)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch == "." or ch == " ":
                continue
            if remap and ch in remap:
                ch = remap[ch]
            s.set_at((x, y), PAL[ch])
    _sprites[name] = s
    return s


def get(name):
    return _sprites[name]


def sprite(surf, name, x, y, flip=False, scale=1, alpha=255, center=False):
    key = (name, flip, scale, alpha)
    s = _sprite_cache.get(key)
    if s is None:
        s = _sprites[name]
        if flip:
            s = pygame.transform.flip(s, True, False)
        if scale != 1:
            s = pygame.transform.scale(s, (int(s.get_width() * scale), int(s.get_height() * scale)))
        if alpha != 255:
            s = s.copy()
            s.set_alpha(alpha)
        _sprite_cache[key] = s
    if center:
        x -= s.get_width() // 2
        y -= s.get_height() // 2
    surf.blit(s, (int(x), int(y)))
    return s


def icon(surf, name, x, y, size):
    """Draw a sprite shrunk (if needed) to fit a size x size box."""
    s = _sprites[name]
    w, h = s.get_size()
    k = min(1.0, size / max(w, h))
    key = ("icon", name, size)
    img = _sprite_cache.get(key)
    if img is None:
        img = pygame.transform.scale(s, (max(1, int(w * k)), max(1, int(h * k)))) if k < 1 else s
        _sprite_cache[key] = img
    surf.blit(img, (int(x + (size - img.get_width()) / 2), int(y + (size - img.get_height()) / 2)))
