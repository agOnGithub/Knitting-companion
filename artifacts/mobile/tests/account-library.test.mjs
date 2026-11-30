import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { createElement } from 'react';
import { act, create } from 'react-test-renderer';
import {
  appDataSyncBaseStorageKey,
  appDataStorageKey,
  APP_DATA_SAVE_ERROR,
  emptyAppData,
  loadUserAppData,
  loadUserAppDataSyncBase,
  mergeAppData,
  persistUserAppData,
  reduceAppData,
  saveUserAppData,
  saveUserAppDataSyncBase,
} from '../context/app-data-core.ts';
import {
  beginUsernameSignUp,
  canSubmitPasswordReset,
  canSubmitSignUpCode,
  canSubmitSignUpDetails,
  requestPasswordReset,
  submitPasswordReset,
  usernameValidationError,
  verifyPasswordResetCode,
  verifySignUpEmail,
} from '../auth/auth-flows.ts';
import { patternFormError } from '../patterns/pattern-validation.ts';
import {
  milestoneFormError,
  submitProjectForm,
  updateProjectForm,
} from '../app/projects/project-form.ts';
import { submitYarnForm } from '../app/yarn/yarn-form.ts';
import { filterYarns } from '../utils/yarn-filter.ts';

mock.module('@react-native-async-storage/async-storage', {
  exports: { default: { getItem: async () => null, setItem: async () => {} } },
});
mock.module('expo-file-system', {
  exports: { File: class {} },
});
mock.module('@workspace/api-client-react', {
  exports: {
    useGetKnittingLibrary: () => ({
      data: undefined,
      isLoading: true,
      isError: false,
    }),
    useSyncKnittingLibrary: () => ({
      mutateAsync: async () => {
        throw new Error('The provider test does not perform server syncs.');
      },
      isPending: false,
    }),
    useRequestPdfUploadUrl: () => ({
      mutateAsync: async () => {
        throw new Error('The provider test does not upload PDFs.');
      },
    }),
    useCompletePdfUpload: () => ({
      mutateAsync: async () => {
        throw new Error('The provider test does not upload PDFs.');
      },
    }),
  },
});
const { AppDataProvider, useAppData } = await import('../context/app-data.tsx');

function createMemoryStorage() {
  const values = new Map();
  return {
    values,
    async getItem(key) {
      return values.get(key) ?? null;
    },
    async setItem(key, value) {
      values.set(key, value);
    },
  };
}

function sampleLibrary() {
  return {
    patterns: [
      {
        id: 'pattern-1',
        title: 'Weekend Cardigan',
        designer: 'A. Maker',
        source: 'ravelry',
        ravelryUrl: 'https://www.ravelry.com/patterns/library/weekend-cardigan',
        createdAt: 10,
      },
    ],
    yarns: [
      {
        id: 'yarn-1',
        brand: 'North Wool',
        name: 'Merino DK',
        colourway: 'Moss',
        weight: 'DK',
        skeins: 4,
        patternId: 'pattern-1',
        createdAt: 20,
      },
    ],
    projects: [
      {
        id: 'project-1',
        title: 'Green cardigan',
        patternId: 'pattern-1',
        yarnId: 'yarn-1',
        status: 'in_progress',
        targetFinishDate: null,
        notes: '',
        milestones: [],
        createdAt: 30,
      },
    ],
  };
}

function accountLibrary(account) {
  const library = sampleLibrary();
  const patternId = `${account}-pattern`;
  const yarnId = `${account}-yarn`;
  return {
    patterns: [{ ...library.patterns[0], id: patternId, title: `${account} pattern` }],
    yarns: [
      {
        ...library.yarns[0],
        id: yarnId,
        name: `${account} yarn`,
        patternId,
      },
    ],
    projects: [
      {
        ...library.projects[0],
        id: `${account}-project`,
        title: `${account} project`,
        patternId,
        yarnId,
      },
    ],
  };
}

function createDelayedStorage(libraries) {
  const values = new Map();
  const pendingReads = new Map();
  const writes = [];
  for (const [userId, library] of Object.entries(libraries)) {
    values.set(appDataStorageKey(userId), JSON.stringify(library));
    values.set(appDataSyncBaseStorageKey(userId), JSON.stringify(library));
  }

  return {
    values,
    pendingReads,
    writes,
    getItem(key) {
      return new Promise((resolve) => pendingReads.set(key, resolve));
    },
    async setItem(key, value) {
      writes.push({ key, value });
      values.set(key, value);
    },
    resolveRead(key) {
      const resolve = pendingReads.get(key);
      assert.ok(resolve, `Expected a pending read for ${key}`);
      pendingReads.delete(key);
      resolve(values.get(key) ?? null);
    },
  };
}

test('patterns, yarn, and project status persist only under the signed-in user key', async () => {
  const storage = createMemoryStorage();
  let aliceData = emptyAppData();
  const sample = sampleLibrary();

  aliceData = reduceAppData(aliceData, { type: 'pattern/add', pattern: sample.patterns[0] });
  aliceData = reduceAppData(aliceData, { type: 'yarn/add', yarn: sample.yarns[0] });
  aliceData = reduceAppData(aliceData, { type: 'project/add', project: sample.projects[0] });
  aliceData = reduceAppData(aliceData, {
    type: 'project/update',
    id: 'project-1',
    changes: { status: 'on_hold' },
  });
  await saveUserAppData(storage, 'alice', aliceData);

  assert.deepEqual(await loadUserAppData(storage, 'bob'), emptyAppData());
  assert.equal(storage.values.has(appDataStorageKey('alice')), true);
  assert.equal(storage.values.has(appDataStorageKey('bob')), false);
  assert.deepEqual(await loadUserAppData(storage, 'alice'), {
    ...sample,
    projects: [{ ...sample.projects[0], status: 'on_hold' }],
  });

  const bobData = reduceAppData(emptyAppData(), {
    type: 'pattern/add',
    pattern: { ...sample.patterns[0], id: 'bob-pattern', title: 'Bob’s pattern' },
  });
  await saveUserAppData(storage, 'bob', bobData);
  assert.deepEqual(await loadUserAppData(storage, 'alice'), {
    ...sample,
    projects: [{ ...sample.projects[0], status: 'on_hold' }],
  });
});

test('a delayed library read from the previous account cannot replace or save over the current account', async () => {
  const aliceLibrary = accountLibrary('Alice');
  const bobLibrary = accountLibrary('Bob');
  const storage = createDelayedStorage({ alice: aliceLibrary, bob: bobLibrary });
  let currentLibrary;
  let root;
  const previousActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;

  function LibraryProbe() {
    currentLibrary = useAppData();
    return null;
  }

  const renderFor = (userId) =>
    createElement(
      AppDataProvider,
      { userId, storage },
      createElement(LibraryProbe),
    );
  const exposedData = () => ({
    patterns: currentLibrary.patterns,
    yarns: currentLibrary.yarns,
    projects: currentLibrary.projects,
  });

  try {
    await act(async () => {
      root = create(renderFor('alice'));
    });
    assert.ok(storage.pendingReads.has(appDataStorageKey('alice')));
    assert.ok(storage.pendingReads.has(appDataSyncBaseStorageKey('alice')));

    await act(async () => {
      root.update(renderFor('bob'));
    });
    assert.equal(currentLibrary.isReady, false);
    assert.deepEqual(exposedData(), emptyAppData());
    assert.ok(storage.pendingReads.has(appDataStorageKey('bob')));
    assert.ok(storage.pendingReads.has(appDataSyncBaseStorageKey('bob')));

    await act(async () => {
      storage.resolveRead(appDataStorageKey('bob'));
      storage.resolveRead(appDataSyncBaseStorageKey('bob'));
      await new Promise((resolve) => setImmediate(resolve));
    });
    assert.equal(currentLibrary.isReady, true);
    assert.deepEqual(exposedData(), bobLibrary);
    const bobSave = storage.writes.find(
      ({ key }) => key === appDataStorageKey('bob'),
    );
    assert.ok(bobSave, 'The current account library should be saved under Bob’s key.');
    assert.deepEqual(JSON.parse(bobSave.value), bobLibrary);

    await act(async () => {
      storage.resolveRead(appDataStorageKey('alice'));
      storage.resolveRead(appDataSyncBaseStorageKey('alice'));
      await new Promise((resolve) => setImmediate(resolve));
    });
    assert.equal(currentLibrary.isReady, true);
    assert.deepEqual(exposedData(), bobLibrary);
    assert.equal(
      storage.writes.some(({ key }) => key.includes(':alice')),
      false,
      'The delayed Alice read must not cause a save to Alice’s key.',
    );
  } finally {
    if (root) {
      await act(async () => {
        root.unmount();
      });
    }
    if (previousActEnvironment === undefined) {
      delete globalThis.IS_REACT_ACT_ENVIRONMENT;
    } else {
      globalThis.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
    }
  }
});

test('sync checkpoints are stored separately for each signed-in account', async () => {
  const storage = createMemoryStorage();
  const baseline = sampleLibrary();
  await saveUserAppDataSyncBase(storage, 'alice', baseline);

  assert.deepEqual(await loadUserAppDataSyncBase(storage, 'alice'), baseline);
  assert.deepEqual(await loadUserAppDataSyncBase(storage, 'bob'), emptyAppData());
  assert.equal(storage.values.has(appDataSyncBaseStorageKey('alice')), true);
});

test('sync merges independent changes made on two devices', () => {
  const base = sampleLibrary();
  const local = reduceAppData(base, {
    type: 'project/update',
    id: 'project-1',
    changes: { status: 'on_hold' },
  });
  const remote = {
    ...base,
    patterns: [
      { ...base.patterns[0], id: 'pattern-2', title: 'Ribbed Hat', createdAt: 40 },
      ...base.patterns,
    ],
    yarns: [{ ...base.yarns[0], skeins: 5 }],
    projects: [{ ...base.projects[0], notes: 'Use a longer cable.' }],
  };

  const merged = mergeAppData(base, local, remote);

  assert.equal(merged.projects[0].status, 'on_hold');
  assert.equal(merged.projects[0].notes, 'Use a longer cable.');
  assert.equal(merged.yarns[0].skeins, 5);
  assert.deepEqual(merged.patterns.map((pattern) => pattern.id), ['pattern-2', 'pattern-1']);
});

test('sync preserves deletions but keeps a record edited on the other device', () => {
  const base = sampleLibrary();
  const localDelete = reduceAppData(base, { type: 'pattern/delete', id: 'pattern-1' });
  const unchangedRemote = mergeAppData(base, localDelete, base);
  assert.deepEqual(unchangedRemote.patterns, []);

  const remoteEdit = {
    ...base,
    patterns: [{ ...base.patterns[0], title: 'Revised Cardigan' }],
  };
  const merged = mergeAppData(base, localDelete, remoteEdit);
  assert.equal(merged.patterns[0].title, 'Revised Cardigan');
  assert.equal(merged.yarns[0].patternId, null);
});

test('a local write failure is surfaced through the app data storage-error state', async () => {
  const storage = {
    async getItem() {
      return null;
    },
    async setItem() {
      throw new Error('device storage is full');
    },
  };
  let storageError = null;
  const reportWriteError = (message) => {
    storageError = message;
  };

  await persistUserAppData(storage, 'alice', sampleLibrary(), reportWriteError);

  assert.equal(storageError, APP_DATA_SAVE_ERROR);
  assert.match(storageError, /could not be saved on this device/);
});

test('deleting a pattern unlinks it without deleting the project or its status', () => {
  const result = reduceAppData(sampleLibrary(), { type: 'pattern/delete', id: 'pattern-1' });

  assert.equal(result.patterns.length, 0);
  assert.equal(result.yarns[0].patternId, null);
  assert.equal(result.projects.length, 1);
  assert.equal(result.projects[0].patternId, null);
  assert.equal(result.projects[0].yarnId, 'yarn-1');
  assert.equal(result.projects[0].status, 'in_progress');
});

test('deleting yarn unlinks it without deleting its project', () => {
  const result = reduceAppData(sampleLibrary(), { type: 'yarn/delete', id: 'yarn-1' });

  assert.equal(result.yarns.length, 0);
  assert.equal(result.projects.length, 1);
  assert.equal(result.projects[0].yarnId, null);
  assert.equal(result.projects[0].patternId, 'pattern-1');
  assert.equal(result.projects[0].status, 'in_progress');
});

test('deleting a project leaves its pattern and yarn in their libraries', () => {
  const original = sampleLibrary();
  const result = reduceAppData(original, {
    type: 'project/delete',
    id: 'project-1',
  });

  assert.deepEqual(result.projects, []);
  assert.deepEqual(result.patterns, original.patterns);
  assert.deepEqual(result.yarns, original.yarns);
});

test('project deletion persists without removing the linked pattern or yarn', async () => {
  const storage = createMemoryStorage();
  const original = sampleLibrary();
  const afterDelete = reduceAppData(original, {
    type: 'project/delete',
    id: 'project-1',
  });
  await saveUserAppData(storage, 'alice', afterDelete);

  const reloaded = await loadUserAppData(storage, 'alice');
  assert.deepEqual(reloaded.projects, []);
  assert.deepEqual(reloaded.patterns, original.patterns);
  assert.deepEqual(reloaded.yarns, original.yarns);
});

test('updating yarn details preserves its identity and linked projects', () => {
  const original = sampleLibrary();
  const result = reduceAppData(original, {
    type: 'yarn/update',
    id: 'yarn-1',
    changes: {
      brand: 'New Wool',
      name: 'Merino Worsted',
      colourway: 'River',
      weight: 'Worsted',
      skeins: 6,
      patternId: null,
    },
  });

  assert.deepEqual(result.yarns[0], {
    ...original.yarns[0],
    brand: 'New Wool',
    name: 'Merino Worsted',
    colourway: 'River',
    weight: 'Worsted',
    skeins: 6,
    patternId: null,
  });
  assert.equal(result.yarns[0].id, original.yarns[0].id);
  assert.equal(result.yarns[0].createdAt, original.yarns[0].createdAt);
  assert.deepEqual(result.projects, original.projects);
});

test('edited yarn details survive saving and reloading the local library', async () => {
  const storage = createMemoryStorage();
  const original = sampleLibrary();
  const changes = {
    brand: 'New Wool',
    name: 'Merino Worsted',
    colourway: 'River',
    weight: 'Worsted',
    skeins: 6,
    patternId: null,
  };
  const edited = reduceAppData(original, {
    type: 'yarn/update',
    id: 'yarn-1',
    changes,
  });

  await saveUserAppData(storage, 'alice', edited);
  const reloaded = await loadUserAppData(storage, 'alice');

  assert.deepEqual(reloaded.yarns[0], {
    ...original.yarns[0],
    ...changes,
  });
  assert.equal(reloaded.yarns[0].id, original.yarns[0].id);
  assert.equal(reloaded.yarns[0].createdAt, original.yarns[0].createdAt);
});

test('stored library data rejects malformed persisted content', async () => {
  const storage = createMemoryStorage();
  await storage.setItem(appDataStorageKey('alice'), '{"patterns":[]}');
  await assert.rejects(loadUserAppData(storage, 'alice'), /unexpected format/);
});

test('stored library data rejects malformed yarn records separately from top-level format errors', async () => {
  const storage = createMemoryStorage();
  const validData = sampleLibrary();
  const missingName = { ...validData.yarns[0] };
  delete missingName.name;
  const malformedYarns = [
    { ...validData.yarns[0], id: '' },
    { ...validData.yarns[0], name: '' },
    missingName,
    { ...validData.yarns[0], skeins: '4' },
    { ...validData.yarns[0], skeins: 0 },
    { ...validData.yarns[0], patternId: 42 },
    { ...validData.yarns[0], createdAt: '20' },
    null,
  ];

  for (const yarn of malformedYarns) {
    await storage.setItem(
      appDataStorageKey('alice'),
      JSON.stringify({ ...validData, yarns: [yarn] }),
    );
    await assert.rejects(
      loadUserAppData(storage, 'alice'),
      /Saved yarn records have an unexpected format/,
    );
  }
});

test('saved yarn accepts blank optional details and an unlinked pattern', async () => {
  const storage = createMemoryStorage();
  const yarn = { ...sampleLibrary().yarns[0], brand: '', colourway: '', patternId: null };
  await storage.setItem(
    appDataStorageKey('alice'),
    JSON.stringify({ patterns: [], yarns: [yarn], projects: [] }),
  );

  const loaded = await loadUserAppData(storage, 'alice');
  assert.deepEqual(loaded.yarns, [yarn]);
});

test('projects saved before notes and milestones load with empty defaults', async () => {
  const storage = createMemoryStorage();
  const legacyProject = { ...sampleLibrary().projects[0] };
  delete legacyProject.notes;
  delete legacyProject.milestones;
  await storage.setItem(
    appDataStorageKey('alice'),
    JSON.stringify({ patterns: [], yarns: [], projects: [legacyProject] }),
  );

  const loaded = await loadUserAppData(storage, 'alice');
  assert.deepEqual(loaded.projects[0], {
    ...legacyProject,
    notes: '',
    milestones: [],
    targetFinishDate: null,
  });
});

test('project notes and dated milestones persist when the library is saved and reloaded', async () => {
  const storage = createMemoryStorage();
  const project = sampleLibrary().projects[0];
  const withNotes = reduceAppData(
    { ...emptyAppData(), projects: [project] },
    {
      type: 'project/update',
      id: project.id,
      changes: { notes: 'Block the sleeves before seaming.' },
    },
  );
  const milestone = {
    id: 'milestone-1',
    title: 'Cast on',
    date: '2026-10-14',
  };
  const withMilestone = reduceAppData(withNotes, {
    type: 'project/milestone/add',
    projectId: project.id,
    milestone,
  });
  await saveUserAppData(storage, 'alice', withMilestone);

  const reloaded = await loadUserAppData(storage, 'alice');
  assert.equal(reloaded.projects[0].notes, 'Block the sleeves before seaming.');
  assert.deepEqual(reloaded.projects[0].milestones, [milestone]);
});

test('editing a milestone changes only the selected milestone in the selected project', () => {
  const original = sampleLibrary();
  const project = {
    ...original.projects[0],
    notes: 'Keep the shaping notes.',
    milestones: [
      { id: 'milestone-1', title: 'Cast on', date: '2026-10-14' },
      { id: 'milestone-2', title: 'Finish sleeves', date: '2026-11-02' },
    ],
  };
  const otherProject = {
    ...project,
    id: 'project-2',
    title: 'Blue cardigan',
    milestones: [{ id: 'milestone-3', title: 'Start swatch', date: '2026-10-01' }],
  };
  const data = { ...original, projects: [project, otherProject] };
  const updated = reduceAppData(data, {
    type: 'project/milestone/update',
    projectId: project.id,
    milestoneId: 'milestone-1',
    changes: { title: 'Cast on body', date: '2026-10-15' },
  });

  assert.deepEqual(updated.projects[0], {
    ...project,
    milestones: [
      { id: 'milestone-1', title: 'Cast on body', date: '2026-10-15' },
      project.milestones[1],
    ],
  });
  assert.deepEqual(updated.projects[1], otherProject);
  assert.deepEqual(project.milestones[0], {
    id: 'milestone-1',
    title: 'Cast on',
    date: '2026-10-14',
  });
});

test('removing a milestone preserves other rows and edits after saving and reloading', async () => {
  const storage = createMemoryStorage();
  const project = {
    ...sampleLibrary().projects[0],
    notes: 'Track the sleeve length before blocking.',
    milestones: [
      { id: 'milestone-1', title: 'Cast on', date: '2026-10-14' },
      { id: 'milestone-2', title: 'Finish sleeves', date: '2026-11-02' },
    ],
  };
  const data = { ...sampleLibrary(), projects: [project] };
  const edited = reduceAppData(data, {
    type: 'project/milestone/update',
    projectId: project.id,
    milestoneId: 'milestone-1',
    changes: { title: 'Cast on the body', date: '2026-10-15' },
  });
  const removed = reduceAppData(edited, {
    type: 'project/milestone/delete',
    projectId: project.id,
    milestoneId: 'milestone-2',
  });

  assert.deepEqual(removed.projects[0], {
    ...project,
    milestones: [
      { id: 'milestone-1', title: 'Cast on the body', date: '2026-10-15' },
    ],
  });
  await saveUserAppData(storage, 'alice', removed);
  const reloaded = await loadUserAppData(storage, 'alice');

  assert.deepEqual(reloaded.projects[0], removed.projects[0]);
});

test('sign-up validation checks usernames, required fields, and verification code length', () => {
  assert.equal(usernameValidationError('  knit_user  '), null);
  assert.match(usernameValidationError('ab'), /3–24/);
  assert.match(usernameValidationError('bad-name'), /3–24/);
  assert.match(usernameValidationError('x'.repeat(25)), /3–24/);
  assert.equal(canSubmitSignUpDetails('knitter', 'knitter@example.com', 'password'), true);
  assert.equal(canSubmitSignUpDetails('', 'knitter@example.com', 'password'), false);
  assert.equal(canSubmitSignUpDetails('knitter', 'knitter@example.com', 'short'), false);
  assert.equal(canSubmitSignUpCode(' 1234 '), true);
  assert.equal(canSubmitSignUpCode('12'), false);
});

test('sign-up submits a normalized username and advances only after verification is sent', async () => {
  const calls = [];
  const result = await beginUsernameSignUp(
    { username: ' knit_user ', emailAddress: ' person@example.com ', password: 'password1' },
    {
      async create(input) {
        calls.push(['create', input]);
        return {};
      },
      async sendVerification() {
        calls.push(['send']);
        return {};
      },
    },
  );

  assert.deepEqual(result, { ok: true });
  assert.deepEqual(calls, [
    ['create', { username: 'knit_user', emailAddress: 'person@example.com', password: 'password1' }],
    ['send'],
  ]);
});

test('sign-up does not call auth for invalid usernames and displays mocked auth errors', async () => {
  let createCalls = 0;
  let sendCalls = 0;
  const invalid = await beginUsernameSignUp(
    { username: 'x!', emailAddress: 'a@example.com', password: 'password1' },
    {
      async create() {
        createCalls += 1;
        return {};
      },
      async sendVerification() {
        sendCalls += 1;
        return {};
      },
    },
  );
  assert.equal(invalid.ok, false);
  assert.equal(createCalls, 0);
  assert.equal(sendCalls, 0);

  const createRejected = await beginUsernameSignUp(
    { username: 'valid_user', emailAddress: 'a@example.com', password: 'password1' },
    {
      async create() {
        return { error: { message: 'Username already taken' } };
      },
      async sendVerification() {
        sendCalls += 1;
        return {};
      },
    },
  );
  assert.deepEqual(createRejected, { ok: false, error: 'Username already taken' });
  assert.equal(sendCalls, 0);

  const sendRejected = await beginUsernameSignUp(
    { username: 'valid_user', emailAddress: 'a@example.com', password: 'password1' },
    {
      async create() {
        return {};
      },
      async sendVerification() {
        return { error: { message: 'Email service unavailable' } };
      },
    },
  );
  assert.deepEqual(sendRejected, { ok: false, error: 'Email service unavailable' });
});

test('sign-up verification finalizes complete accounts and preserves incomplete/error states', async () => {
  const calls = [];
  const complete = await verifySignUpEmail({
    code: ' 4821 ',
    async verify(input) {
      calls.push(['verify', input]);
      return {};
    },
    isComplete: () => true,
    async finalize() {
      calls.push(['finalize']);
    },
  });
  assert.deepEqual(complete, { ok: true });
  assert.deepEqual(calls, [['verify', { code: '4821' }], ['finalize']]);

  const incomplete = await verifySignUpEmail({
    code: '4821',
    async verify() {
      return {};
    },
    isComplete: () => false,
    async finalize() {
      assert.fail('An incomplete account must not finalize.');
    },
  });
  assert.equal(incomplete.ok, false);
  assert.match(incomplete.error, /another step/);

  const rejected = await verifySignUpEmail({
    code: '4821',
    async verify() {
      return { error: { message: 'Invalid code' } };
    },
    isComplete: () => false,
    async finalize() {
      assert.fail('A rejected code must not finalize.');
    },
  });
  assert.deepEqual(rejected, { ok: false, error: 'Invalid code' });
});

test('password reset form enables only the fields required for each state', () => {
  assert.equal(canSubmitPasswordReset('email', '', '', ''), false);
  assert.equal(canSubmitPasswordReset('email', 'person@example.com', '', ''), true);
  assert.equal(canSubmitPasswordReset('code', '', '', ''), false);
  assert.equal(canSubmitPasswordReset('code', '', ' 7281 ', ''), true);
  assert.equal(canSubmitPasswordReset('password', '', '', 'short'), false);
  assert.equal(canSubmitPasswordReset('password', '', '', 'long-enough'), true);
});

test('password reset sends a code, verifies it, and handles mocked errors at each stage', async () => {
  const calls = [];
  const requested = await requestPasswordReset(' person@example.com ', {
    async create(input) {
      calls.push(['create', input]);
      return {};
    },
    async sendCode() {
      calls.push(['send']);
      return {};
    },
  });
  assert.deepEqual(requested, { ok: true });
  assert.deepEqual(calls, [
    ['create', { identifier: 'person@example.com' }],
    ['send'],
  ]);

  const createError = await requestPasswordReset('person@example.com', {
    async create() {
      return { error: { message: 'Account not found' } };
    },
    async sendCode() {
      assert.fail('Do not send a code if account creation failed.');
    },
  });
  assert.deepEqual(createError, { ok: false, error: 'Account not found' });

  const sendError = await requestPasswordReset('person@example.com', {
    async create() {
      return {};
    },
    async sendCode() {
      return { error: { message: 'Could not send code' } };
    },
  });
  assert.deepEqual(sendError, { ok: false, error: 'Could not send code' });

  const verified = await verifyPasswordResetCode(' 7281 ', async (input) => {
    assert.deepEqual(input, { code: '7281' });
    return {};
  });
  assert.deepEqual(verified, { ok: true });
  const invalidCode = await verifyPasswordResetCode('nope', async () => ({
    error: { message: 'Invalid reset code' },
  }));
  assert.deepEqual(invalidCode, { ok: false, error: 'Invalid reset code' });
});

test('password reset changes the password only on success and finalizes completed resets', async () => {
  const calls = [];
  const complete = await submitPasswordReset('new-password-123', {
    async submit(input) {
      calls.push(['submit', input]);
      return {};
    },
    isComplete: () => true,
    async finalize() {
      calls.push(['finalize']);
    },
  });
  assert.deepEqual(complete, { ok: true });
  assert.deepEqual(calls, [['submit', { password: 'new-password-123' }], ['finalize']]);

  const rejected = await submitPasswordReset('new-password-123', {
    async submit() {
      return { error: { message: 'Password is too weak' } };
    },
    isComplete: () => false,
    async finalize() {
      assert.fail('A rejected password must not finalize.');
    },
  });
  assert.deepEqual(rejected, { ok: false, error: 'Password is too weak' });

  const incomplete = await submitPasswordReset('new-password-123', {
    async submit() {
      return {};
    },
    isComplete: () => false,
    async finalize() {
      assert.fail('An incomplete password reset must not finalize.');
    },
  });
  assert.equal(incomplete.ok, false);
  assert.match(incomplete.error, /another step/);
});

test('pattern form validation rejects missing details and unsafe or unrelated URLs', () => {
  assert.equal(
    patternFormError({ title: ' ', source: 'pdf', pdfUri: '', ravelryUrl: '' }),
    'Add a title for this pattern.',
  );
  assert.equal(
    patternFormError({ title: 'Cardigan', source: 'pdf', pdfUri: '', ravelryUrl: '' }),
    'Choose a PDF file before saving.',
  );
  assert.equal(
    patternFormError({
      title: 'Cardigan',
      source: 'ravelry',
      pdfUri: '',
      ravelryUrl: 'http://ravelry.com/patterns/123',
    }),
    'Enter a secure link from ravelry.com.',
  );
  assert.equal(
    patternFormError({
      title: 'Cardigan',
      source: 'ravelry',
      pdfUri: '',
      ravelryUrl: 'https://ravelry.com.attacker.example/patterns/123',
    }),
    'Enter a secure link from ravelry.com.',
  );
  assert.equal(
    patternFormError({
      title: 'Cardigan',
      source: 'ravelry',
      pdfUri: '',
      ravelryUrl: 'not a url',
    }),
    'Enter a valid Ravelry pattern URL.',
  );
  assert.equal(
    patternFormError({
      title: 'Cardigan',
      source: 'ravelry',
      pdfUri: '',
      ravelryUrl: 'https://www.ravelry.com/patterns/library/cardigan',
    }),
    null,
  );
});

test('yarn form rejects blank names and invalid skein counts without saving', () => {
  const invalidForms = [
    { name: '', skeinsInput: '1' },
    { name: '   ', skeinsInput: '1' },
    { name: 'Merino DK', skeinsInput: '' },
    { name: 'Merino DK', skeinsInput: '0' },
    { name: 'Merino DK', skeinsInput: '-1' },
    { name: 'Merino DK', skeinsInput: '1.5' },
    { name: 'Merino DK', skeinsInput: '2x' },
    { name: 'Merino DK', skeinsInput: '9007199254740992' },
  ];
  let saveCalls = 0;

  for (const invalid of invalidForms) {
    const result = submitYarnForm(
      {
        brand: '',
        name: invalid.name,
        colourway: '',
        weight: 'DK',
        skeinsInput: invalid.skeinsInput,
        patternId: 'none',
      },
      () => {
        saveCalls += 1;
      },
    );
    assert.equal(result.ok, false);
  }

  assert.equal(saveCalls, 0);
});

test('invalid yarn edits leave the saved stash entry unchanged', () => {
  const invalidForms = [
    { name: ' ', skeinsInput: '3' },
    { name: 'Merino DK', skeinsInput: '0' },
  ];

  for (const invalid of invalidForms) {
    const original = sampleLibrary();
    let current = original;
    const savedYarn = original.yarns[0];
    const result = submitYarnForm(
      {
        brand: 'New Wool',
        name: invalid.name,
        colourway: 'River',
        weight: 'Worsted',
        skeinsInput: invalid.skeinsInput,
        patternId: 'none',
      },
      (changes) => {
        current = reduceAppData(current, {
          type: 'yarn/update',
          id: savedYarn.id,
          changes,
        });
      },
    );

    assert.equal(result.ok, false);
    assert.deepEqual(current.yarns[0], savedYarn);
  }
});

test('yarn form saves a trimmed name and positive whole skein count', () => {
  const saved = [];
  const result = submitYarnForm(
    {
      brand: ' North Wool ',
      name: ' Merino DK ',
      colourway: ' Moss ',
      weight: 'DK',
      skeinsInput: ' 4 ',
      patternId: 'none',
    },
    (yarn) => saved.push(yarn),
  );

  assert.deepEqual(result, { ok: true });
  assert.deepEqual(saved, [
    {
      brand: 'North Wool',
      name: 'Merino DK',
      colourway: 'Moss',
      weight: 'DK',
      skeins: 4,
      patternId: null,
    },
  ]);
});

test('yarn stash search matches name, brand, and colourway without case sensitivity', () => {
  const yarns = [
    { id: '1', name: 'Merino DK', brand: 'North Wool', colourway: 'Moss Garden', weight: 'DK' },
    { id: '2', name: 'Sock Set', brand: 'River Mill', colourway: 'Bluebell', weight: 'Fingering' },
  ];

  assert.deepEqual(filterYarns(yarns, 'MERINO', 'all').map((yarn) => yarn.id), ['1']);
  assert.deepEqual(filterYarns(yarns, 'river', 'all').map((yarn) => yarn.id), ['2']);
  assert.deepEqual(filterYarns(yarns, 'BLUEBELL', 'all').map((yarn) => yarn.id), ['2']);
});

test('yarn stash search combines with the selected weight filter', () => {
  const yarns = [
    { id: '1', name: 'Merino DK', brand: 'North Wool', colourway: 'Moss Garden', weight: 'DK' },
    { id: '2', name: 'Merino Sport', brand: 'River Mill', colourway: 'Moss Garden', weight: 'Fingering' },
  ];

  assert.deepEqual(filterYarns(yarns, 'moss', 'DK').map((yarn) => yarn.id), ['1']);
  assert.deepEqual(filterYarns(yarns, '', 'Fingering').map((yarn) => yarn.id), ['2']);
  assert.deepEqual(filterYarns(yarns, 'missing', 'DK'), []);
});

test('project form rejects missing or unlinked entries without saving', () => {
  const patterns = [{ id: 'pattern-1' }];
  const yarns = [{ id: 'yarn-1' }];
  const invalidForms = [
    { title: ' ', patternId: 'pattern-1', yarnId: 'yarn-1' },
    { title: 'Cardigan', patternId: '', yarnId: 'yarn-1' },
    { title: 'Cardigan', patternId: 'deleted-pattern', yarnId: 'yarn-1' },
    { title: 'Cardigan', patternId: 'pattern-1', yarnId: '' },
    { title: 'Cardigan', patternId: 'pattern-1', yarnId: 'deleted-yarn' },
  ];
  let saveCalls = 0;

  for (const invalid of invalidForms) {
    const result = submitProjectForm(
      { ...invalid, status: 'new' },
      patterns,
      yarns,
      () => {
        saveCalls += 1;
      },
    );
    assert.equal(result.ok, false);
  }

  assert.equal(saveCalls, 0);
});

test('project form saves a trimmed title with selected library entries', () => {
  const saved = [];
  const result = submitProjectForm(
    {
      title: ' Green cardigan ',
      patternId: 'pattern-1',
      yarnId: 'yarn-1',
      status: 'in_progress',
    },
    [{ id: 'pattern-1' }],
    [{ id: 'yarn-1' }],
    (project) => saved.push(project),
  );

  assert.deepEqual(result, { ok: true });
  assert.deepEqual(saved, [
    {
      title: 'Green cardigan',
      patternId: 'pattern-1',
      yarnId: 'yarn-1',
      status: 'in_progress',
      notes: '',
      milestones: [],
      targetFinishDate: null,
    },
  ]);
});

test('project edits reject invalid titles and missing library entries without changing the saved project', () => {
  const invalidForms = [
    { title: ' ', patternId: 'pattern-1', yarnId: 'yarn-1' },
    { title: 'New cardigan', patternId: '', yarnId: 'yarn-1' },
    { title: 'New cardigan', patternId: 'deleted-pattern', yarnId: 'yarn-1' },
    { title: 'New cardigan', patternId: 'pattern-1', yarnId: '' },
    { title: 'New cardigan', patternId: 'pattern-1', yarnId: 'deleted-yarn' },
  ];

  for (const invalid of invalidForms) {
    const original = sampleLibrary();
    let current = original;
    const savedProject = original.projects[0];
    const result = updateProjectForm(
      invalid,
      original.patterns,
      original.yarns,
      (changes) => {
        current = reduceAppData(current, {
          type: 'project/update',
          id: savedProject.id,
          changes,
        });
      },
    );

    assert.equal(result.ok, false);
    assert.deepEqual(current.projects[0], savedProject);
  }
});

test('project edits save notes and library links without losing milestones or status', () => {
  const original = sampleLibrary();
  original.projects[0].notes = 'Use a longer cable for the sleeves.';
  original.projects[0].milestones = [
    { id: 'milestone-1', title: 'Cast on', date: '2026-10-14' },
  ];
  const nextPattern = { ...original.patterns[0], id: 'pattern-2' };
  const nextYarn = { ...original.yarns[0], id: 'yarn-2' };
  let current = original;
  const result = updateProjectForm(
    {
      title: '  Blue cardigan  ',
      patternId: nextPattern.id,
      yarnId: nextYarn.id,
      notes: '  Use 4 mm needles for the ribbing.  ',
    },
    [nextPattern],
    [nextYarn],
    (changes) => {
      current = reduceAppData(current, {
        type: 'project/update',
        id: original.projects[0].id,
        changes,
      });
    },
  );

  assert.deepEqual(result, { ok: true });
  assert.deepEqual(current.projects[0], {
    ...original.projects[0],
    title: 'Blue cardigan',
    patternId: 'pattern-2',
    yarnId: 'yarn-2',
    notes: 'Use 4 mm needles for the ribbing.',
  });
});

test('milestone form requires a title and a real calendar date', () => {
  assert.equal(milestoneFormError(' ', '2026-10-14'), 'Give this milestone a name.');
  assert.match(milestoneFormError('Cast on', '2026-02-30'), /valid date/);
  assert.match(milestoneFormError('Cast on', '14/10/2026'), /YYYY-MM-DD/);
  assert.equal(milestoneFormError('Cast on', '2026-10-14'), null);
});
