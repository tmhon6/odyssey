"""Switching between this 8-bit version and the smooth 3D one while playing.

The site puts the 3D version at ../3d/ (Level 1) and ../3d/levelN.html (other
levels, as they are made). The 3D version links back here with #level=N, and
the game then starts at that level.
"""
import json
import sys

WEB = sys.platform == "emscripten"
CONFIRM_SECS = 3.0   # a tap on the 3D button asks "SURE?" for this long


def level_of(scene):
    """The level number a scene belongs to, or None (title, menus, credits)."""
    n = getattr(scene, "n", None)
    if type(scene).__name__ == "CardScene" and isinstance(n, int):
        return n
    mod = type(scene).__module__.rsplit(".", 1)[-1]
    if mod.startswith("level") and mod[5:].isdigit():
        return int(mod[5:])
    return None


def url_3d(level):
    """Where the same level lives in 3D, plus a fallback if it isn't there yet."""
    if level in (None, 1):
        return "../3d/", "../3d/"
    return "../3d/level%d.html" % level, "../3d/"


def level_from_hash(hash_text, known):
    """Read '#level=12' (sent by the 3D version) into 12, if it is a known level."""
    text = (hash_text or "").lstrip("#")
    for part in text.split("&"):
        key, _, val = part.partition("=")
        if key == "level" and val.isdigit() and int(val) in known:
            return int(val)
    return None


def start_level_hint(known):
    """On the web, the level the 3D version asked for (and clear it from the address)."""
    if not WEB:
        return None
    try:
        import platform
        n = level_from_hash(str(platform.window.location.hash), known)
        if n is not None:
            platform.window.eval("history.replaceState(null, '', location.pathname + location.search)")
        return n
    except Exception:
        return None


def go(url, fallback):
    """Open the 3D page; if that level isn't in 3D yet, open 3D Level 1."""
    if not WEB:
        return False
    import platform
    platform.window.eval(
        "(function(u, f){fetch(u, {method: 'HEAD'})"
        ".then(function(r){location.href = r.ok ? u : f;})"
        ".catch(function(){location.href = f;});})(%s, %s)" % (json.dumps(url), json.dumps(fallback)))
    return True
