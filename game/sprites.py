"""Placeholder pixel art, all original. One letter per pixel (see gfx.PAL)."""
from . import gfx

_MINU_TOP = [
    ".....hhhhhh.....",
    "...hhhhhhhhh....",
    "..hhhhhhhhhhh...",
    "..hhhhssshhhh...",
    "..hhssssssssh...",
    "..hssskssskss...",
    "...ssssssssss...",
    "...ssssrrrsss...",
    "....ssssssss....",
    ".....bbbbbb.....",
    "...bbbbbbbbbb...",
    "..sbbbbbbbbbbs..",
    "..sbbbbwwbbbbs..",
    "..sbbbbbbbbbbs..",
    "...bbbbbbbbbb...",
    "....nnnnnnnn....",
    "....nnnnnnnn....",
]
_LEGS_A = [
    "....nnn..nnn....",
    "....nnn..nnn....",
    "....nnn..nnn....",
    "....nnn..nnn....",
    "...kkkk..kkkk...",
    "...kkkk..kkkk...",
]
_LEGS_B = [
    "....nnn..nnn....",
    "...nnn....nnn...",
    "...nnn....nnn...",
    "..nnn......nnn..",
    "..kkkk....kkkk..",
    ".kkk........kkk.",
]

# Jinu: smaller, orange shirt.
_JINU = [
    "....hhhhhh....",
    "...hhhhhhhh...",
    "..hhhhhhhhhh..",
    "..hsssssssh...",
    "..sskssskss...",
    "..ssssssssss..",
    "...ssrrrsss...",
    "....oooooo....",
    "..sooooooooos.",
    "..soooooooos..",
    "...oooooooo...",
    "...nnn..nnn...",
    "...nnn..nnn...",
    "..kkkk..kkkk..",
]

BOB = [
    "................",
    "..g.........g...",
    "..gg.......gg...",
    "..ggggggggggg...",
    ".ggggggggggggg..",
    ".ggkgggggkgggg..",
    ".ggggggPggggggg.",
    ".gggggwwwggggg..",
    "..ggggggggggg...",
    ".ggggggggggggg..",
    "gggggggggrrybb..",
    "ggggggggggyybe..",
    "gggggggggbbree..",
    ".gggggggggggg...",
    "..gg......gg....",
    "................",
]

YELLOWY = [
    ".....yy.....",
    ".....yy.....",
    "....yyyy....",
    "yyyyyyyyyyyy",
    ".yyyyyyyyyy.",
    "..ykyyyykyy.",
    "..yyyyyyyy..",
    "..yyyrryyy..",
    ".yyyy..yyyy.",
    ".yyy....yyy.",
    "yy........yy",
]

RHINO = [
    "..............v.....",
    ".............vv.....",
    "......vvvvvvvvv.v...",
    "....vvvvvvvvvvvvvv..",
    "...vvvvvvvvvvvvkvvv.",
    "..vvvvvvvvvvvvvvvvvw",
    "..vvvvvvvvvvvvvvvvww",
    "..vvvvvvvvvvvvvvvvv.",
    "..vvvvvvvvvvvvvvvv..",
    "...vv.vv....vv.vv...",
    "...vv.vv....vv.vv...",
    "...dd.dd....dd.dd...",
]

ITEMS = {
    "waffle": [
        "..oooooooo..",
        ".oyoyoyoyoo.",
        "oyyyyyyyyyyo",
        "ooyoyoyoyoyo",
        "oyyyyyyyyyyo",
        "ooyoyoyoyoyo",
        ".oyyyyyyyyo.",
        "..oooooooo..",
    ],
    "frozen": [
        "BBBBBBBBBBBB",
        "BwwwwwwwwwwB",
        "BwoooooooowB",
        "BwoyoyoyoowB",
        "BwooooooowwB",
        "BwwwwwwwwwwB",
        "BBBBBBBBBBBB",
    ],
    "milk": [
        "...wwww...",
        "..wwwwww..",
        ".wwwwwwww.",
        ".wBBBBBBw.",
        ".wBwwwwBw.",
        ".wBwBBwBw.",
        ".wBBBBBBw.",
        ".wwwwwwww.",
        ".wwwwwwww.",
    ],
    "cup": [
        "BBBBBBBB..",
        "B......BBB",
        "B......B.B",
        "B......B.B",
        "B......BBB",
        ".B....B...",
        "..BBBB....",
    ],
    "glass": [
        "GwwwwwwG..",
        "GwwwwwwGGG",
        "GwwwwwwG.G",
        "GwwwwwwG.G",
        "GwwwwwwGGG",
        ".GwwwwG...",
        "..GGGG....",
    ],
    "shirt": [
        "..oo....oo..",
        ".oooo..oooo.",
        "oooooooooooo",
        "oo.oowwoo.oo",
        "...oowwoo...",
        "...oooooo...",
        "...oowwoo...",
        "...oooooo...",
    ],
    "sneakers": [
        "...rrr....rrr..",
        "..rrwr...rrwr..",
        "rrrrrr.rrrrrr..",
        "wwwwww.wwwwww..",
    ],
    "socks": [
        ".ee..ee.",
        ".ee..ee.",
        ".Ee..Ee.",
        ".ee..ee.",
        ".eee.eee",
        ".eee.eee",
    ],
    "lunchbox": [
        "...rrrr...",
        "...r..r...",
        "rrrrrrrrrr",
        "rwwwwwwwwr",
        "rrrrrrrrrr",
        "rrrrrrrrrr",
        "rrrrrrrrrr",
    ],
    "homework": [
        "bbbbbbbbb.",
        "bwwwwwwwbb",
        "bwkkkkkwbb",
        "bwwwwwwwbb",
        "bwkkkkwwbb",
        "bwwwwwwwbb",
        "bbbbbbbbbb",
    ],
    "treat": [
        ".HH..HH.",
        "HHHHHHHH",
        ".HH..HH.",
    ],
    "toothbrush": [
        "w.w.w.......",
        "wwwwwBBBBBBB",
        "....BBBBBBBB",
    ],
    "bus": [
        "yyyyyyyyyyyyyyyy",
        "yBByBByBByBByyyy",
        "yBByBByBByBByBBy",
        "yyyyyyyyyyyyyBBy",
        "yyyyyyyyyyyyyyyy",
        "kkk.yyyyyyyy.kkk",
        ".k...........k..",
    ],
    "visor": [
        "..dddddddddd..",
        ".dddrrrrrrddd.",
        "dddrRRRRRRrddd",
        ".dddrrrrrrddd.",
        "..dddddddddd..",
    ],
    "door": [
        "HHHHHHHH",
        "HmmmmmmH",
        "HmHHHHmH",
        "HmmmmmmH",
        "HmmmmmyH",
        "HmHHHHmH",
        "HmmmmmmH",
        "HHHHHHHH",
    ],
}

CERBERUS = [
    "..hh..............",
    ".hhhh.............",
    "hhhhhhh...........",
    "hhkhhhhhhhhhhhh..h",
    "hhhhhhhhhhhhhhhhhh",
    ".hRhhhhhhhhhhhhh..",
    "...hhhhhhhhhhhhh..",
    "...hh.hh...hh.hh..",
    "...hh.hh...hh.hh..",
]

CERBERUS_SIT = [
    "..hh..........",
    ".hhhh.........",
    "hhhhhhh.......",
    "hhkhhhhh......",
    "hhhhhhhhh...h.",
    ".hRhhhhhhh.h..",
    "...hhhhhhhhh..",
    "...hhhhhhhh...",
    "...hh.hhhhh...",
]


def load():
    gfx.define("minu_a", _MINU_TOP + _LEGS_A)
    gfx.define("minu_b", _MINU_TOP + _LEGS_B)
    gfx.define("jinu", _JINU)
    gfx.define("bob", BOB)
    gfx.define("yellowy", YELLOWY)
    gfx.define("rhino", RHINO)
    gfx.define("cerberus", CERBERUS)
    gfx.define("cerberus_sit", CERBERUS_SIT)
    gfx.define("star_small", [".y.", "yyy", ".y."])
    for name, rows in ITEMS.items():
        gfx.define(name, rows)
    # Hot waffle: the same waffle with steam on top.
    gfx.define("hotwaffle", ["..w..w..w...", ".w..w..w....", "............"] + ITEMS["waffle"])
