"""Phone-to-phone links for the Level 12 bout.

In the browser this uses WebRTC through PeerJS: player 1's phone registers a
room code with the free PeerJS matchmaking server, the other phones look the
code up, and from then on the game data goes straight between the phones.

Messages are small dicts sent as JSON. Every link has the same methods:
host(code), join(code), status(), poll(), send(cid, msg), broadcast(msg),
close(). poll() returns events: {"ev": "joined"|"data"|"left"|"closed",
"cid": n, "data": msg}. On a guest, the host is cid 0.
"""
import json
import os
import sys

WEB = sys.platform == "emscripten"

_SHIM = r"""
window.odyNet = (function () {
  let peer = null, conns = {}, hostConn = null, q = [], st = 'idle', nextId = 1;
  function opts() {
    const m = location.search.match(/[?&]peer=([^&]+)/);
    if (!m) return { debug: 0 };
    const hp = decodeURIComponent(m[1]).split(':');
    return { host: hp[0], port: +(hp[1] || 9000), path: '/', secure: false, debug: 0 };
  }
  function push(o) { q.push(o); }
  return {
    host(code) {
      this.close(); st = 'connecting'; this.code = code;
      peer = new Peer('odyssey-room-' + code, opts());
      peer.on('open', () => { st = 'hosting'; });
      peer.on('connection', c => {
        const id = nextId++; conns[id] = c;
        c.on('open', () => push({ ev: 'joined', cid: id }));
        c.on('data', d => push({ ev: 'data', cid: id, data: d }));
        c.on('close', () => { push({ ev: 'left', cid: id }); delete conns[id]; });
        c.on('error', () => {});
      });
      peer.on('error', e => { st = (e.type === 'unavailable-id') ? 'taken' : 'error:' + e.type; });
      peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
    },
    join(code) {
      this.close(); st = 'connecting';
      peer = new Peer(undefined, opts());
      peer.on('open', () => {
        hostConn = peer.connect('odyssey-room-' + code);
        hostConn.on('open', () => { st = 'joined'; });
        hostConn.on('data', d => push({ ev: 'data', cid: 0, data: d }));
        hostConn.on('close', () => { st = 'closed'; push({ ev: 'closed', cid: 0 }); });
      });
      peer.on('error', e => { st = (e.type === 'peer-unavailable') ? 'nohost' : 'error:' + e.type; });
    },
    send(cid, s) {
      if (cid === 0) { if (hostConn && hostConn.open) hostConn.send(s); }
      else { const c = conns[cid]; if (c && c.open) c.send(s); }
    },
    broadcast(s) { for (const id in conns) { const c = conns[id]; if (c.open) c.send(s); } },
    poll() { const s = JSON.stringify(q); q = []; return s; },
    status() { return st; },
    close() {
      try { if (peer) peer.destroy(); } catch (e) {}
      peer = null; conns = {}; hostConn = null; q = []; st = 'idle';
    }
  };
})();
"""


class WebLink:
    _loaded = False

    def __init__(self):
        import platform  # pygbag's bridge to the browser
        self.w = platform.window
        if not WebLink._loaded:
            path = os.path.join(os.path.dirname(__file__), "web", "peerjs.min.js")
            with open(path) as f:
                self.w.eval(f.read())
            self.w.eval(_SHIM)
            WebLink._loaded = True

    def host(self, code):
        self.w.eval("odyNet.host(%s)" % json.dumps(str(code)))

    def join(self, code):
        self.w.eval("odyNet.join(%s)" % json.dumps(str(code)))

    def status(self):
        return str(self.w.eval("odyNet.status()"))

    def poll(self):
        events = json.loads(str(self.w.eval("odyNet.poll()")))
        for e in events:
            if isinstance(e.get("data"), str):
                try:
                    e["data"] = json.loads(e["data"])
                except ValueError:
                    e["data"] = {}
        return events

    def send(self, cid, msg):
        self.w.eval("odyNet.send(%d, %s)" % (cid, json.dumps(json.dumps(msg))))

    def broadcast(self, msg):
        self.w.eval("odyNet.broadcast(%s)" % json.dumps(json.dumps(msg)))

    def close(self):
        try:
            self.w.eval("odyNet.close()")
        except Exception:
            pass


class LoopHub:
    """An in-memory stand-in for the network, so the multiplayer code can be
    tested on one computer without a browser."""
    rooms = {}


class LoopLink:
    def __init__(self):
        self.q = []
        self.st = "idle"
        self.peers = {}      # cid -> LoopLink (host side) / {0: host} (guest side)
        self.code = None
        self.cid_on_host = None

    def host(self, code):
        if code in LoopHub.rooms:
            self.st = "taken"
            return
        LoopHub.rooms[code] = self
        self.code = code
        self.st = "hosting"
        self._next = 1

    def join(self, code):
        h = LoopHub.rooms.get(code)
        if not h:
            self.st = "nohost"
            return
        cid = h._next
        h._next += 1
        h.peers[cid] = self
        self.peers = {0: h}
        self.cid_on_host = cid
        self.st = "joined"
        h.q.append({"ev": "joined", "cid": cid})

    def status(self):
        return self.st

    def poll(self):
        q, self.q = self.q, []
        return [dict(e, data=json.loads(json.dumps(e.get("data")))) for e in q]

    def send(self, cid, msg):
        p = self.peers.get(cid)
        if p is not None:
            src = 0 if cid != 0 else self.cid_on_host
            p.q.append({"ev": "data", "cid": src, "data": msg})

    def broadcast(self, msg):
        for cid in list(self.peers):
            self.send(cid, msg)

    def close(self):
        if self.code and LoopHub.rooms.get(self.code) is self:
            del LoopHub.rooms[self.code]
            for p in self.peers.values():
                p.q.append({"ev": "closed", "cid": 0})
                p.st = "closed"
        elif self.cid_on_host is not None:
            for p in self.peers.values():
                p.q.append({"ev": "left", "cid": self.cid_on_host})
                p.peers.pop(self.cid_on_host, None)
        self.peers = {}
        self.st = "idle"


# Tests set this to LoopLink to play multiplayer without a browser.
LINK_CLASS = None


def available():
    return WEB or LINK_CLASS is not None


def make_link():
    if LINK_CLASS is not None:
        return LINK_CLASS()
    return WebLink()
