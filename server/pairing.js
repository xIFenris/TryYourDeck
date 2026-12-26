import { randomBytes } from "node:crypto";

const key = () => randomBytes(32).toString("base64url");

// One table, one sender. A desktop heartbeat revokes abandoned sessions.
export function createPairing(now = Date.now) {
  let session;

  function active() {
    if (session && (now() >= session.deadline || now() - session.seen >= 6000)) session = null;
    return session;
  }

  return {
    open() {
      session = { viewer: key(), invite: key(), seen: now(), deadline: now() + 120000, serial: 0 };
      return { viewer: session.viewer, invite: session.invite };
    },
    claim(invite) {
      if (!invite || active()?.invite !== invite) return null;
      delete session.invite;
      session.deadline = now() + 10000;
      session.sender = key();
      return session.sender;
    },
    accepts(sender) {
      return Boolean(sender && active()?.sender === sender);
    },
    publish(sender, bytes) {
      if (!this.accepts(sender)) return false;
      session.frame = bytes;
      session.serial++;
      session.deadline = now() + 10000;
      return true;
    },
    poll(viewer, serial) {
      if (!viewer || active()?.viewer !== viewer) return null;
      session.seen = now();
      return { serial: session.serial, frame: session.serial === serial ? null : session.frame };
    },
    close(token) {
      if (token && (active()?.viewer === token || session?.sender === token)) session = null;
    },
    expire() { active(); }
  };
}
