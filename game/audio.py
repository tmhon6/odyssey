"""Sound effects and music. Sound never crashes the game: if the browser or
computer has no audio, every call quietly does nothing."""
import os

import pygame

_DIR = os.path.join(os.path.dirname(__file__), "..", "assets", "sfx")
_sounds = {}
_ok = False
_music_channel = None
_music_name = None
muted = False


def init():
    global _ok, _music_channel
    try:
        if not pygame.mixer.get_init():
            pygame.mixer.init(22050, -16, 2, 512)
        pygame.mixer.set_num_channels(12)
        _music_channel = pygame.mixer.Channel(0)
        pygame.mixer.set_reserved(1)
        _ok = True
    except Exception:
        _ok = False


def _load(name):
    s = _sounds.get(name)
    if s is None and _ok:
        for ext in (".ogg", ".wav"):
            path = os.path.join(_DIR, name + ext)
            if os.path.exists(path):
                try:
                    s = pygame.mixer.Sound(path)
                except Exception:
                    s = None
                break
        _sounds[name] = s
    return s


def preload():
    if not _ok:
        return
    for f in sorted(os.listdir(_DIR)):
        _load(os.path.splitext(f)[0])


def play(name, vol=1.0):
    if muted or not _ok:
        return
    s = _load(name)
    if s:
        try:
            s.set_volume(vol)
            s.play()
        except Exception:
            pass


def music(name, vol=0.6):
    """Loop a music track. music(None) stops it."""
    global _music_name
    if name == _music_name:
        return
    _music_name = name
    if not _ok or _music_channel is None:
        return
    try:
        _music_channel.stop()
        if name and not muted:
            s = _load(name)
            if s:
                s.set_volume(vol)
                _music_channel.play(s, loops=-1)
    except Exception:
        pass


def fade_music(ms=1500):
    global _music_name
    _music_name = None
    if _ok and _music_channel is not None:
        try:
            _music_channel.fadeout(ms)
        except Exception:
            pass
