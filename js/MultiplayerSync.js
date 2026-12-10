// Wraps the `db` runtime capability so multiple people who open this same
// published link can race on the same challenge: whoever's client claims
// the shared lease first and confirms it (via the documented
// acquire-then-set claim pattern) wins credit for that stage. Everyone
// else's world still advances once ANY player wins, via onSnapshot.
//
// Falls back to solo/local-only mode gracefully (isShared: false) when the
// db capability isn't available in this view (e.g. running outside a
// claude.ai published page), so the game still works standalone.

class MultiplayerSync {
    constructor() {
        this.sessionId = 'p_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36).slice(-4);
        this.dbPromise = this.init();
    }

    async init() {
        try {
            if (typeof window !== 'undefined' && window.claude && typeof window.claude.use === 'function') {
                return await window.claude.use('db');
            }
        } catch (e) {
            // fall through to null
        }
        return null;
    }

    async getDb() {
        return this.dbPromise;
    }

    async isShared() {
        return !!(await this.getDb());
    }

    // Attempts to claim credit for solving `key` (e.g. 'c0', 'c1').
    // Returns { won, winner, shared }. In solo/no-db mode, always wins locally.
    async claimSolve(key) {
        const db = await this.getDb();
        if (!db) return { won: true, winner: this.sessionId, shared: false };

        const ref = db.doc('challenges/' + key);
        try {
            const { acquired } = await ref.acquire({ holder: this.sessionId, ttlMs: 5000 });

            if (acquired) {
                const snap = await ref.get();
                const data = snap.exists ? snap.data() : null;
                if (!data || !data.solvedBy) {
                    await ref.set({ solvedBy: this.sessionId, solvedAt: Date.now() });
                    return { won: true, winner: this.sessionId, shared: true };
                }
                return { won: data.solvedBy === this.sessionId, winner: data.solvedBy, shared: true };
            }

            // Someone else is mid-claim — briefly wait, then read the settled result.
            await new Promise(resolve => setTimeout(resolve, 400));
            const snap = await ref.get();
            const data = snap.exists ? snap.data() : null;
            const winner = data ? data.solvedBy : null;
            return { won: winner === this.sessionId, winner, shared: true };
        } catch (e) {
            // Any store error: don't block solo play on it.
            return { won: true, winner: this.sessionId, shared: false };
        }
    }

    // Fires onChange(data) whenever anyone's claim for `key` changes,
    // so every viewer's world advances once someone wins that stage.
    subscribeChallenge(key, onChange) {
        this.getDb().then(db => {
            if (!db) return;
            const ref = db.doc('challenges/' + key);
            ref.onSnapshot(snap => {
                if (snap.exists) {
                    const data = snap.data();
                    if (data) onChange(data);
                }
            }, () => { /* terminal subscription error — ignore, degrade to local-only */ });
        });
    }

    isMe(sessionId) {
        return sessionId === this.sessionId;
    }
}

export default MultiplayerSync;
