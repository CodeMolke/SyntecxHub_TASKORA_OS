'use strict';
(() => {
  const base = 'https://www.gstatic.com/firebasejs/11.10.0/firebase-';
  let auth, db, identity, store, ready, message = '', busy = false;
  async function initialize() {
    const [app, a, f, config] = await Promise.all([
      import(base+'app.js'), import(base+'auth.js'), import(base+'firestore.js'),
      fetch('./firebase-config.json').then(r => r.json())
    ]);
    const client = app.initializeApp(config);
    identity = a;
    store = f;
    auth = a.getAuth(client);
    await a.setPersistence(auth, a.browserSessionPersistence);
    db = f.getFirestore(client);
    await auth.authStateReady();
  }

  function paint() {
    const label = sync ? sync.status : 'Saved on this device';
    $('.local').textContent = label;
    $('#workspaceBtn small').textContent = sync ? 'Personal · Cloud' : 'Personal · Local';
    if (!$('#cloudPanel')) return;
    $('#cloudStatus').textContent = sync ? sync.email+' · '+label :
      message || 'Sign in to sync tasks, collections, focus sessions and settings. Local data stays separate.';
    const actions = $('#cloudActions');
    actions.replaceChildren();
    function button(title, action) {
      const b = document.createElement('button');
      b.className = 'secondary';
      b.textContent = title;
      b.disabled = busy;
      b.onclick = action;
      actions.append(b, ' ');
    }
    if (!sync) button('Sign in with Google', () => connect(false));
    else {
      if (sync.failed) button('Retry sync', sync.flush);
      if (sync.conflict) button('Load cloud version', sync.reload);
      button('Sign out', disconnect);
    }
  }
  globalThis.paintCloud = paint;

  async function connect(restore) {
    if (busy || sync) return;
    busy = true;
    message = 'Connecting…';
    paint();
    try {
      await (ready ||= initialize());
      if (!auth.currentUser && restore) { message = ''; return; }
      const user = (restore && auth.currentUser) ||
        (await identity.signInWithPopup(auth, new identity.GoogleAuthProvider())).user;
      const ref = store.doc(db, 'workspaces', user.uid);
      const snap = await store.getDocFromServer(ref);
      let data = snap.data();
      if (!snap.exists()) {
        const copy = window.confirm('Copy this device’s tasks, sessions and settings to '+user.email+'? Choose Cancel to start with an empty cloud workspace. Your local workspace stays on this device.');
        const initial = copy ? state : {...seed(), tasks:[], name:user.displayName || 'My workspace'};
        data = {payload:encode(initial), revision:1};
        await store.runTransaction(db, async tx => {
          if ((await tx.get(ref)).exists()) throw Error('Workspace already created. Please retry.');
          tx.set(ref, data);
        });
      }
      const next = decode(data);
      sessionStorage.setItem('taskora.cloud', '1');
      closeModal();
      $('#modalBody').replaceChildren();
      $('#toasts').replaceChildren();
      state = next;
      sync = workspace(ref, user.email, data.revision);
      navigate('overview');
      sync.listen();
      toast('Cloud workspace connected');
    } catch (e) {
      ready = auth && db ? ready : null;
      message = e.code === 'auth/configuration-not-found' || e.code === 'auth/operation-not-allowed'
        ? 'Google sign-in is not enabled yet. You can keep working locally.'
        : 'Cloud unavailable ('+(e.code || e.message)+'). Your local workspace is still available.';
      toast(message);
    } finally {busy = false; paint();}
  }

  function encode(value) {
    const payload = JSON.stringify(value);
    if (new Blob([payload]).size > 950000) throw Error('Workspace too large. Export a backup.');
    return payload;
  }
  function decode(data) {
    const value = JSON.parse(data.payload);
    if (!validData(value)) throw Error('Invalid cloud backup');
    return value;
  }

  function workspace(ref, email, revision) {
    let writing = false, remote, timer, unsubscribe;
    const session = {
      email, status:'Synced', dirty:false, conflict:false, failed:false,
      save() {
        session.dirty = true;
        if (!session.conflict) {
          status('Saving…');
          clearTimeout(timer);
          timer = setTimeout(flush, 300);
        }
        return true;
      },
      listen() {
        unsubscribe?.();
        unsubscribe = store.onSnapshot(ref, snap => {
          if (sync !== session || snap.metadata.hasPendingWrites || !snap.exists()) return;
          const incoming = snap.data();
          if (!remote || incoming.revision > remote.revision) remote = incoming;
          reconcile();
        }, () => { if (sync === session) {session.failed = true; status('Sync stopped · Retry in Settings');} });
      },
      stop() {clearTimeout(timer); unsubscribe?.();},
      reload() {
        if (window.confirm('Discard unsynced changes and load the cloud copy? Export a backup first to keep both.')) {
          closeModal();
          session.dirty = session.conflict = false;
          reconcile();
        }
      },
      flush
    };
    function status(text) {
      session.status = text;
      if (sync === session) paint();
    }
    function reconcile() {
      if (writing || !remote || remote.revision <= revision || sync !== session) return;
      if (session.dirty || !modal.hidden || document.activeElement?.matches('input,textarea,select')) {
        if (!session.conflict) toast('Cloud changes detected. Review in Settings.');
        session.conflict = true;
        status('Conflict · Open Settings');
        return;
      }
      try {
        state = decode(remote);
        revision = remote.revision;
        session.failed = session.conflict = false;
        status('Synced');
        render();
      } catch {status('Invalid cloud data');}
    }
    async function flush() {
      if (writing || sync !== session || session.conflict) return;
      if (session.failed) {session.failed = false; session.listen();}
      if (!session.dirty) {status('Connected'); return;}
      writing = true;
      try {
        const payload = encode(state);
        const result = await store.runTransaction(db, async tx => {
          const latest = (await tx.get(ref)).data();
          if (latest.revision !== revision) return latest;
          tx.set(ref, {payload, revision:revision+1});
          return null;
        });
        if (result) {
          if (!remote || result.revision > remote.revision) remote = result;
        }
        else {
          revision++;
          session.dirty = JSON.stringify(state) !== payload;
          status(session.dirty ? 'Saving…' : 'Synced');
        }
      } catch (e) {
        session.failed = true;
        status('Unsaved · Retry in Settings');
        toast(e.code || e.message);
      } finally {
        writing = false;
        reconcile();
        if (session.dirty && !session.failed && !session.conflict) session.save();
      }
    }
    return session;
  }

  async function disconnect() {
    if (sync.dirty && !window.confirm('Unsaved changes will be lost. Sign out anyway?')) return;
    sync.stop();
    sync = null;
    $('#modalBody').replaceChildren();
    $('#toasts').replaceChildren();
    sessionStorage.removeItem('taskora.cloud');
    state = load();
    message = '';
    navigate('settings');
    try {await identity.signOut(auth);} catch {toast('Could not finish sign-out. Close this tab.');}
  }
  window.addEventListener('beforeunload', e => {
    if (sync?.dirty) {e.preventDefault(); e.returnValue = true;}
  });
  window.addEventListener('online', () => sync?.flush());
  paint();
  if (sessionStorage.getItem('taskora.cloud')) connect(true);
})();
