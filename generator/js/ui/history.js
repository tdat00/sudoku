/**
 * Puzzle history `SG.history`: every generated puzzle is added to a list kept in `localStorage` (key
 * `sg.history.v2`, newest first, at most 100) and shown in the left panel (`#history-root`). A list an older
 * version kept under `sg.history.v1` is read once, when no version-2 list exists, written as version 2 and
 * never written back or removed; an empty version-2 list stays empty. Entries that enter or leave the list
 * are copies. An entry holds what the list and the export picker show (variant, level, seed, clues, score)
 * and the configuration that rebuilds the puzzle; its `id` is derived from its fields when the list is read,
 * not stored. An entry may also hold `ratingVersion`, the `rating.ratingVersion` of the result it was made
 * from (a positive integer, never the current version; it is display data, not part of the recipe). The panel
 * says "made by an earlier version" for every recipe, never for a stored puzzle. Picking a recipe
 * regenerates it from its settings with the current generator and rating model (the result cache serves it
 * at once when it holds a compatible one); it may give another puzzle, and a result that comes back as a
 * stored puzzle replaces the recipe in place. Picking a stored puzzle shows `restore(entry)` through
 * `app.showResult` (never generated, never cached) with `app.markTraceUnavailable()`; an entry that cannot
 * be restored is removed.
 * There are two kinds of entry. A recipe has no `kind` (every entry of the version-1 list becomes one): its
 * `id` is `keyOf`. A stored puzzle (`kind: 'stored'`, made by `entryOf` from every result that records its
 * generator version) adds `generatorVersion`, `mode` (`canonical`, or `timed` for a result returned at the
 * time limit), `digest` and `data`, the compact result wire (version 2 without `digLog`, `timings` and
 * `work`) encoded with `SG.cache.encodeData`; its `id` joins the recipe key, both versions, the mode and the
 * digest, so the same seed made by another generator, or at the time limit, is another entry. The digest is
 * a 64-bit FNV-1a hash of a canonical text of the givens, the solution and the complete model.
 * `snapshotProblem` checks every claim of a stored entry against its decoded data without building a model
 * or running a solver; an entry that fails, or is malformed in any way, is dropped alone when the list is
 * read. Stored data is copied when it enters or leaves the list. `restore(entry)` rebuilds the result of a
 * stored entry (validated, owned, no `digLog`, `timings` or `work`) and never generates, rates or counts
 * solutions.
 * `entryOf`, `keyOf` and `createList` are pure data/storage (no DOM; storage access is guarded, memory-only
 * when blocked). `init(app)` fills the panel and follows the app's 'result' and 'locale' events; `destroy()`
 * undoes it. Loads in Node: the DOM and `localStorage` are touched only inside functions.
 */
(function (root) {
  'use strict';

  const SG = root.SG = root.SG || {};

  if (SG.history && typeof SG.history.init === 'function') return;

  const STORAGE_KEY = 'sg.history.v2';
  const LEGACY_STORAGE_KEY = 'sg.history.v1';
  const VERSION = 2;
  const LEGACY_VERSION = 1;
  const LIMIT = 100;
  const STORED = 'stored';
  const MODES = Object.freeze(['canonical', 'timed']);
  const DIGEST = /^[0-9a-f]{16}$/;
  const STORED_FIELDS = Object.freeze(['variantId', 'requested', 'level', 'seed', 'clues', 'score',
    'symbolMode', 'symmetry', 'digOrder', 'maxAttempts', 'variantOptions', 'ratingVersion']);

  function isNum(x) {
    return typeof x === 'number' && isFinite(x);
  }

  // A rating version is a positive integer; anything else is no marker (it is never coerced or rounded).
  function isVersion(x) {
    return Number.isInteger(x) && x > 0;
  }

  function countClues(givens) {
    let n = 0;
    if (givens) for (let i = 0; i < givens.length; i++) if (givens[i] > 0) n++;
    return n;
  }

  function plainOptions(options) {
    const out = {};
    if (options !== null && typeof options === 'object') {
      Object.keys(options).forEach(function (name) {
        const value = options[name];
        if (typeof value === 'string' || typeof value === 'boolean' || isNum(value)) out[name] = value;
      });
    }
    return out;
  }

  /**
   * What makes a puzzle the same puzzle: variant and options, level, seed and dig settings (not the symbol
   * set).
   */
  function keyOf(config, seed) {
    const c = config || {};
    const options = plainOptions(c.variantOptions);
    const optionText = Object.keys(options).sort().map(function (name) {
      return name + '=' + options[name];
    });
    return [c.variantId, c.difficulty, String(seed), c.symmetry, c.digOrder, c.maxAttempts,
      optionText.join('&')].join('|');
  }

  // The text a digest is taken over: object keys sorted, typed arrays as arrays, a key whose value is
  // undefined left out (as JSON does), a non-finite number as a string.
  function canonicalText(value) {
    if (value === undefined || value === null) return 'null';
    if (typeof value === 'boolean' || typeof value === 'string' ||
        (typeof value === 'number' && isFinite(value))) {
      return JSON.stringify(value);
    }
    if (typeof value === 'number') return JSON.stringify(String(value));
    if (Array.isArray(value) || ArrayBuffer.isView(value)) {
      return '[' + Array.from(value, function (item) { return canonicalText(item); }).join(',') + ']';
    }
    const keys = Object.keys(value).filter(function (k) { return value[k] !== undefined; });
    return '{' + keys.sort().map(function (k) {
      return JSON.stringify(k) + ':' + canonicalText(value[k]);
    }).join(',') + '}';
  }

  function fnv1a(text, offset) {
    let h = offset;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h.toString(16).padStart(8, '0');
  }

  // Sixteen hex digits over the givens, the solution and the complete plain model of the wire.
  function digestOf(wire) {
    const text = canonicalText({ givens: wire.givens, solution: wire.solution, model: wire.model });
    return fnv1a(text, 0x811c9dc5) + fnv1a(text, 0x2f6b1d3a);
  }

  // The wire of a result without what a stored puzzle does not keep.
  function compactWireOf(result) {
    const wire = SG.pipeline.toWire(result);
    delete wire.digLog;
    delete wire.timings;
    delete wire.work;
    return wire;
  }

  /**
   * Null for a result that cannot be rebuilt (no seed or configuration). Otherwise the recipe of a result:
   * what the list shows and what rebuilds the puzzle, no `id`.
   */
  function recipeOf(result) {
    if (result === null || typeof result !== 'object' || !result.config) return null;
    const config = result.config;
    if (result.seed === undefined || result.seed === null || typeof config.variantId !== 'string') {
      return null;
    }
    const rating = result.rating || {};
    const requested = typeof config.difficulty === 'string' ? config.difficulty : rating.level;
    if (typeof requested !== 'string') return null;
    const entry = {
      variantId: config.variantId,
      requested: requested,
      level: typeof rating.level === 'string' ? rating.level : requested,
      seed: String(result.seed),
      clues: countClues(result.givens),
      score: isNum(rating.score) ? Math.round(rating.score) : 0,
      symbolMode: typeof config.symbolMode === 'string' ? config.symbolMode : undefined,
      symmetry: config.symmetry,
      digOrder: config.digOrder,
      maxAttempts: config.maxAttempts,
      variantOptions: plainOptions(config.variantOptions)
    };
    // The producer as the result states it: a missing or malformed version stays missing, never today's.
    if (isVersion(rating.ratingVersion)) entry.ratingVersion = rating.ratingVersion;
    return entry;
  }

  /**
   * Null for a result that cannot be rebuilt. A result that records its generator and rating versions, its
   * mode, a model and a solution gives a stored puzzle; any other gives a recipe (no `kind`). `id` is derived
   * when read (`idOf`).
   */
  function entryOf(result) {
    const recipe = recipeOf(result);
    if (recipe === null) return null;
    if (isVersion(result.generatorVersion) && isVersion(recipe.ratingVersion) &&
        typeof result.timed === 'boolean' && result.model && result.solution) {
      const wire = compactWireOf(result);
      recipe.kind = STORED;
      recipe.generatorVersion = result.generatorVersion;
      recipe.mode = result.timed ? 'timed' : 'canonical';
      recipe.digest = digestOf(wire);
      recipe.data = SG.cache.encodeData(wire);
    }
    return withId(recipe);
  }

  function recipeId(e) {
    return keyOf({ variantId: e.variantId, difficulty: e.requested, symmetry: e.symmetry,
      digOrder: e.digOrder, maxAttempts: e.maxAttempts, variantOptions: e.variantOptions }, e.seed);
  }

  // A field the opened recipe never recorded was filled by `app.generate` from the current settings, so it
  // matches any value.
  function sameRecipe(recipe, entry) {
    const asked = {};
    ['symmetry', 'digOrder', 'maxAttempts'].forEach(function (name) {
      asked[name] = recipe[name] !== undefined && recipe[name] !== null ? recipe[name] : entry[name];
    });
    return recipeId(Object.assign({}, recipe, asked)) === recipeId(entry);
  }

  function idOf(e) {
    if (e.kind !== STORED) return recipeId(e);
    return [STORED, recipeId(e), 'g' + e.generatorVersion, 'r' + e.ratingVersion, e.mode, e.digest].join('|');
  }

  function withId(e) {
    return Object.assign({ id: idOf(e) }, e);
  }

  // What is written: the entry without its `id` (derived when read); older `at` and `cells` fields go too,
  // and a rating version that is not a positive integer (the recipe stays). A stored puzzle writes its own
  // copy of the snapshot.
  function storedEntry(e) {
    const out = {};
    STORED_FIELDS.forEach(function (name) {
      if (e[name] === undefined || (name === 'ratingVersion' && !isVersion(e[name]))) return;
      out[name] = name === 'variantOptions' && e[name] !== null && typeof e[name] === 'object' ?
        Object.assign({}, e[name]) : e[name];
    });
    if (e.kind === STORED) {
      out.kind = STORED;
      out.generatorVersion = e.generatorVersion;
      out.mode = e.mode;
      out.digest = e.digest;
      out.data = JSON.parse(JSON.stringify(e.data));
    }
    return out;
  }

  /**
   * The name of the first claim of a stored entry that its decoded data does not bear out, or null. It reads
   * the data only: no model is built and no solver runs. Malformed data of any kind is 'data'.
   */
  function snapshotProblem(e) {
    try {
      const wire = SG.cache.decodeData(e.data);
      if (wire === null || typeof wire !== 'object') return 'data';
      if (wire.v !== SG.pipeline.WIRE_VERSION) return 'v';
      if (wire.generatorVersion !== e.generatorVersion) return 'generatorVersion';
      if (wire.timed !== (e.mode === 'timed')) return 'timed';
      if (typeof wire.exact !== 'boolean') return 'exact';
      const model = wire.model;
      if (model === null || typeof model !== 'object' || !Number.isInteger(model.cellCount) ||
          model.cellCount < 1 || typeof model.variantId !== 'string' || model.layout === null ||
          typeof model.layout !== 'object') {
        return 'model';
      }
      const isCells = function (a) { return ArrayBuffer.isView(a) && a.length === model.cellCount; };
      if (!isCells(wire.givens)) return 'givens';
      if (!isCells(wire.solution)) return 'solution';
      if (wire.rating === null || typeof wire.rating !== 'object' ||
          wire.rating.ratingVersion !== e.ratingVersion) {
        return 'rating';
      }
      const shown = recipeOf({ config: wire.config, seed: wire.seed, rating: wire.rating,
        givens: wire.givens });
      if (shown === null) return 'config';
      if (model.variantId !== shown.variantId) return 'model.variantId';
      for (let i = 0; i < STORED_FIELDS.length; i++) {
        const name = STORED_FIELDS[i];
        if (canonicalText(shown[name]) !== canonicalText(e[name])) return 'recipe.' + name;
      }
      if (digestOf(wire) !== e.digest) return 'digest';
      return null;
    } catch (err) {
      return 'data';
    }
  }

  function validEntry(e) {
    try {
      if (e === null || typeof e !== 'object' || typeof e.variantId !== 'string' ||
          typeof e.requested !== 'string' || typeof e.level !== 'string' || typeof e.seed !== 'string') {
        return false;
      }
      if (e.kind === undefined) return true;
      return e.kind === STORED && isVersion(e.generatorVersion) && isVersion(e.ratingVersion) &&
        MODES.indexOf(e.mode) !== -1 && DIGEST.test(e.digest) && snapshotProblem(e) === null;
    } catch (err) {
      return false;
    }
  }

  /**
   * The result of a stored entry, rebuilt from its snapshot: null for anything else; 'unexpected' for a
   * snapshot that is damaged or does not hold together. It never generates, rates or counts solutions.
   */
  function restore(entry) {
    if (entry === null || typeof entry !== 'object' || entry.kind !== STORED) return null;
    const damaged = function () {
      return new SG.errors.GenerationError('unexpected', { message: 'damaged saved puzzle' });
    };
    if (snapshotProblem(entry) !== null) throw damaged();
    const result = SG.pipeline.fromWire(SG.cache.decodeData(entry.data));
    if (!SG.model.validate(result.model, { solve: false }).ok) throw damaged();
    if (!SG.model.isSolution(result.model, result.solution)) throw damaged();
    for (let i = 0; i < result.givens.length; i++) {
      if (result.givens[i] !== 0 && result.givens[i] !== result.solution[i]) throw damaged();
    }
    return result;
  }

  /** The store state that rebuilds the entry's puzzle (for `SG.app.generate`). */
  function overridesOf(entry) {
    const out = {
      variantId: entry.variantId,
      difficulty: entry.requested,
      seed: entry.seed,
      variantOptions: Object.assign({}, entry.variantOptions)
    };
    ['symbolMode', 'symmetry', 'digOrder', 'maxAttempts'].forEach(function (name) {
      if (entry[name] !== undefined && entry[name] !== null) out[name] = entry[name];
    });
    return out;
  }

  /**
   * Entries newest first, persisted as `{ version, entries }` under one storage key. Every operation re-reads
   * the stored list first (another tab may have changed it). Nothing throws; an unusable `storage` means
   * memory only.
   */
  function createList(options) {
    const o = options || {};
    const limit = Number.isInteger(o.limit) && o.limit > 0 ? o.limit : LIMIT;
    const key = typeof o.key === 'string' ? o.key : STORAGE_KEY;
    const legacyKey = typeof o.key !== 'string' ? LEGACY_STORAGE_KEY :
      (typeof o.legacyKey === 'string' ? o.legacyKey : null);
    let memory = [];
    let persistent = false;
    let failed = false;

    const copyOf = function (e) { return withId(storedEntry(e)); };

    function storage() {
      if (o.storage !== undefined) return o.storage;
      try {
        return root.localStorage || null;
      } catch (err) {
        return null;
      }
    }

    // The valid entries of an envelope of `version`, as copies, each id once; null for any other envelope. An
    // entry of the version-1 list is a recipe whatever it holds.
    function entriesOf(text, version) {
      const value = JSON.parse(text);
      if (value === null || typeof value !== 'object' || value.version !== version ||
          !Array.isArray(value.entries)) {
        return null;
      }
      const copy = version === LEGACY_VERSION ? function (e) {
        return copyOf(Object.assign({}, e, { kind: undefined }));
      } : copyOf;
      const seen = new Set();
      return value.entries.filter(validEntry).map(copy).filter(function (e) {
        if (seen.has(e.id)) return false;
        seen.add(e.id);
        return true;
      });
    }

    // An unreadable or unwritable storage leaves the list in memory for the rest of the session. A list under
    // `legacyKey` is read only while none exists under `key`; it is written as `key` at once, kept as it was.
    function read() {
      const st = storage();
      if (st === null || st === undefined || failed) {
        persistent = false;
        return memory.map(copyOf);
      }
      try {
        const text = st.getItem(key);
        persistent = true;
        if (typeof text === 'string') return entriesOf(text, VERSION) || [];
        const legacyText = legacyKey === null ? null : st.getItem(legacyKey);
        if (typeof legacyText !== 'string') return [];
        const converted = entriesOf(legacyText, LEGACY_VERSION);
        if (converted === null) return [];
        write(converted);
        return converted;
      } catch (err) {
        persistent = false;
        return memory.map(copyOf);
      }
    }

    function write(entries) {
      memory = entries.map(copyOf);
      const st = storage();
      if (st === null || st === undefined) {
        persistent = false;
        return;
      }
      try {
        st.setItem(key, JSON.stringify({ version: VERSION, entries: entries.map(storedEntry) }));
        persistent = true;
      } catch (err) {
        persistent = false;
        failed = true;
      }
    }

    return {
      list: function list() {
        const entries = read();
        memory = entries.map(copyOf);
        return entries;
      },

      /**
       * An entry already in the list is replaced; `touch: false` keeps its place (opening one does not move
       * it up). `replaces` (an id found in the list) puts the new entry where that one was, and removes it
       * and any other entry with the new entry's id.
       */
      add: function add(entry, opts) {
        if (!validEntry(entry)) return read();
        const item = withId(storedEntry(entry));
        const entries = read();
        const replaces = opts && typeof opts.replaces === 'string' ? opts.replaces : null;
        if (replaces !== null && entries.some(function (e) { return e.id === replaces; })) {
          const swapped = [];
          entries.forEach(function (e) {
            if (e.id === replaces) swapped.push(item);
            else if (e.id !== item.id) swapped.push(e);
          });
          const placed = swapped.slice(0, limit);
          write(placed);
          return placed;
        }
        const at = entries.findIndex(function (e) { return e.id === item.id; });
        if (at !== -1 && opts && opts.touch === false) {
          entries[at] = item;
        } else {
          if (at !== -1) entries.splice(at, 1);
          entries.unshift(item);
        }
        const kept = entries.slice(0, limit);
        write(kept);
        return kept;
      },

      remove: function remove(id) {
        const entries = read().filter(function (e) { return e.id !== id; });
        write(entries);
        return entries;
      },

      clear: function clear() {
        write([]);
        return [];
      },

      persistent: function isPersistent() {
        read();
        return persistent;
      }
    };
  }

  function t(key, args) {
    return SG.i18n && typeof SG.i18n.t === 'function' ? SG.i18n.t(key, args) : key;
  }

  function nameOf(prefix, id) {
    return SG.i18n && typeof SG.i18n.has === 'function' && SG.i18n.has(prefix + id) ? t(prefix + id)
      : String(id);
  }

  function make(doc, tag, attrs, children) {
    const node = doc.createElement(tag);
    Object.keys(attrs || {}).forEach(function (name) {
      const value = attrs[name];
      if (value === null || value === undefined || value === false) return;
      if (name === 'class') node.className = value;
      else if (name === 'text') node.textContent = value;
      else node.setAttribute(name, value === true ? '' : String(value));
    });
    (children || []).forEach(function (child) { node.appendChild(child); });
    return node;
  }

  function icon(doc, name) {
    const svgNs = 'http://www.w3.org/2000/svg';
    const use = doc.createElementNS(svgNs, 'use');
    use.setAttribute('href', '#ic-' + name);
    const svg = doc.createElementNS(svgNs, 'svg');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.appendChild(use);
    return svg;
  }

  let controller = null;
  let controllerApp = null;

  function createController(app, list) {
    const doc = root.document;
    const rootEl = doc.getElementById('history-root');
    const listEl = doc.getElementById('history-list');
    const emptyEl = doc.getElementById('history-empty');
    const clearBtn = doc.getElementById('history-clear');
    if (!rootEl || !listEl) return null;

    let entries = list.list();
    let currentId = null;
    let opening = null;
    const off = [];
    const listeners = [];

    function listen(el, type, fn) {
      if (!el) return;
      el.addEventListener(type, fn);
      listeners.push({ el: el, type: type, fn: fn });
    }

    function title(entry) {
      return t('history.item.title', {
        variant: nameOf('variant.', entry.variantId), level: nameOf('difficulty.', entry.level)
      });
    }

    function shortSeed(seed) {
      return seed.slice(-6);
    }

    function metaNodes(entry) {
      return [
        make(doc, 'strong', { class: 'history-item__level', text: nameOf('difficulty.', entry.level) }),
        doc.createTextNode(t('history.item.meta', { score: entry.score, seed: shortSeed(entry.seed) }))
      ];
    }

    // Only the recipe is stored: it is generated again by the current generator, which may give another
    // puzzle, so every recipe entry gets the note.
    function madeEarlier(entry) {
      return entry.kind !== STORED;
    }

    function open(entry) {
      if (entry.kind === STORED) {
        let result = null;
        try {
          result = restore(entry);
        } catch (err) {
          result = null;
        }
        if (result === null) {
          entries = list.remove(entry.id);
          render();
          return;
        }
        if (app.showResult(result)) {
          if (typeof app.markTraceUnavailable === 'function') app.markTraceUnavailable();
          currentId = entry.id;
          render();
        }
        return;
      }
      opening = entry.id;
      const run = app.generate(overridesOf(entry));
      if (run && typeof run.then === 'function') {
        run.then(function () { opening = null; }, function () { opening = null; });
      }
    }

    function item(entry) {
      const name = title(entry);
      const earlier = madeEarlier(entry);
      const lines = [
        make(doc, 'span', { class: 'history-item__title', text: nameOf('variant.', entry.variantId) }),
        make(doc, 'span', { class: 'history-item__meta' }, metaNodes(entry))
      ];
      if (earlier) {
        lines.push(make(doc, 'span', { class: 'history-item__meta history-item__note', 'data-role': 'earlier',
          text: t('history.item.earlier') }));
      }
      if (entry.mode === 'timed') {
        lines.push(make(doc, 'span', { class: 'history-item__meta history-item__note', 'data-role': 'timed',
          text: t('history.item.timed') }));
      }
      const main = make(doc, 'button', {
        type: 'button', class: 'history-item__open', 'data-role': 'open',
        'aria-current': entry.id === currentId ? 'true' : null,
        title: t(entry.kind === STORED ? 'history.open.stored.title' :
          (earlier ? 'history.item.earlier.title' : 'history.open.title'))
      }, lines);
      main.addEventListener('click', function () { open(entry); });
      const remove = make(doc, 'button', {
        type: 'button', class: 'btn btn--ghost btn--icon btn--sm history-item__remove', 'data-role': 'remove',
        'aria-label': t('history.remove', { name: name }), title: t('history.remove', { name: name })
      }, [icon(doc, 'x')]);
      remove.addEventListener('click', function () {
        const at = entries.findIndex(function (e) { return e.id === entry.id; });
        entries = list.remove(entry.id);
        render();
        const next = listEl.querySelectorAll('[data-role="open"]')[Math.min(at, entries.length - 1)];
        if (next) next.focus();
        else if (clearBtn) clearBtn.focus();
      });
      return make(doc, 'li', { class: 'history-item', 'data-id': entry.id }, [main, remove]);
    }

    function render() {
      listEl.textContent = '';
      entries.forEach(function (entry) { listEl.appendChild(item(entry)); });
      if (emptyEl) emptyEl.hidden = entries.length > 0;
      listEl.hidden = entries.length === 0;
      if (clearBtn) clearBtn.disabled = entries.length === 0;
    }

    function onResult(payload) {
      const result = payload && payload.result;
      if (!result || payload.imported === true) {
        currentId = null;
        render();
        return;
      }
      const entry = entryOf(result);
      if (entry === null) return;
      currentId = entry.id;
      const opened = opening === null ? null :
        entries.find(function (e) { return e.id === opening; }) || null;
      if (opened !== null && opened.id !== entry.id && sameRecipe(opened, entry)) {
        entries = list.add(entry, { touch: false, replaces: opened.id });
      } else {
        entries = list.add(entry, { touch: opening !== entry.id });
      }
      render();
    }

    listen(clearBtn, 'click', function () {
      entries = list.clear();
      render();
      if (typeof app.toast === 'function') app.toast('info', 'history.cleared');
    });
    off.push(app.on('result', onResult));
    off.push(app.on('locale', render));
    off.push(app.on('generate:start', function () { currentId = null; render(); }));

    // A reload brings back the list; the puzzle already on screen (an auto run) is added by its event.
    render();

    return {
      refresh: function refresh() {
        entries = list.list();
        render();
      },
      destroy: function destroy() {
        off.splice(0).forEach(function (fn) { if (typeof fn === 'function') fn(); });
        listeners.splice(0).forEach(function (l) { l.el.removeEventListener(l.type, l.fn); });
        listEl.textContent = '';
      }
    };
  }

  let shared = null;

  function sharedList() {
    if (shared === null) shared = createList({});
    return shared;
  }

  /** Idempotent; false without a DOM or without `#history-root`. */
  function init(app) {
    if (typeof document === 'undefined' || !app || typeof app.on !== 'function') return false;
    if (controller !== null && controllerApp === app) {
      controller.refresh();
      return true;
    }
    if (controller !== null) controller.destroy();
    controller = createController(app, sharedList());
    controllerApp = controller === null ? null : app;
    return controller !== null;
  }

  function destroy() {
    if (controller !== null) controller.destroy();
    controller = null;
    controllerApp = null;
  }

  SG.history = {
    STORAGE_KEY: STORAGE_KEY,
    LEGACY_STORAGE_KEY: LEGACY_STORAGE_KEY,
    VERSION: VERSION,
    LIMIT: LIMIT,
    keyOf: keyOf,
    entryOf: entryOf,
    restore: restore,
    overridesOf: overridesOf,
    createList: createList,
    list: function list() { return sharedList().list(); },
    clear: function clear() { return sharedList().clear(); },
    init: init,
    destroy: destroy
  };

  SG.localeFragments = SG.localeFragments || [];
  SG.localeFragments.push({
    en: {
      'history.title': 'Generated puzzles',
      'history.empty': 'The puzzles you generate are saved here, so you can open them again.',
      'history.clear': 'Remove all',
      'history.clear.title': 'Remove every puzzle from the list',
      'history.cleared': 'The list of puzzles was cleared.',
      'history.open.title': 'Generate this puzzle again',
      'history.open.stored.title': 'Open this saved puzzle',
      'history.item.earlier': 'Made by an earlier version; selecting this entry generates the puzzle again ' +
        'with the current generator and rating model.',
      'history.item.earlier.title': 'This entry stores the seed and settings, not the puzzle. Generating ' +
        'it again uses the current generator and rating model, so the puzzle, difficulty level or score ' +
        'may change. A compatible cached result may be reused.',
      'history.item.timed': 'Returned at the time limit; its seed may not give this puzzle again.',
      'history.item.title': '{variant} - {level}',
      'history.item.meta': ': score {score}, seed {seed}',
      'history.remove': 'Remove \u201c{name}\u201d from the list'
    },
    vi: {
      'history.title': 'Các đề đã tạo',
      'history.empty': 'Các đề bạn tạo sẽ được lưu ở đây để mở lại khi cần.',
      'history.clear': 'Xóa hết',
      'history.clear.title': 'Xóa mọi đề khỏi danh sách',
      'history.cleared': 'Đã xóa danh sách các đề.',
      'history.open.title': 'Tạo lại đề này',
      'history.open.stored.title': 'Mở đề đã lưu này',
      'history.item.earlier': 'Do phiên bản cũ hơn tạo; chọn mục này sẽ tạo lại đề bằng trình sinh đề và ' +
        'mô hình tính điểm hiện tại.',
      'history.item.earlier.title': 'Mục này lưu seed và các tùy chọn, không lưu đề. Khi tạo lại, trình ' +
        'sinh đề và mô hình tính điểm hiện tại được dùng, nên đề, mức độ khó hoặc điểm có thể thay đổi. ' +
        'Có thể dùng lại kết quả trong bộ nhớ đệm nếu còn phù hợp.',
      'history.item.timed': 'Được trả về khi hết thời gian; seed của đề có thể không tạo lại đúng đề này.',
      'history.item.title': '{variant} - {level}',
      'history.item.meta': ': điểm {score}, seed {seed}',
      'history.remove': 'Xóa \u201c{name}\u201d khỏi danh sách'
    }
  });
})(typeof self !== 'undefined' ? self : globalThis);
