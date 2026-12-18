/**
 * Store actions with persistence mocked out.
 *
 * What's under test: the in-memory state transitions AND what gets handed to
 * the repository, not SQLite itself (the repository is a thin SQL layer; its
 * integration test would need a real database: see the Phase 13 guide).
 */
import { iso, makeTask } from '@/test/factories';

// jest.mock calls are hoisted above imports by babel-jest.
jest.mock('@/core/database/database', () => ({ migrateDatabase: jest.fn() }));
jest.mock('@/core/database/writeQueue', () => ({
  // Run writes immediately so tests can assert on the repository calls.
  enqueueWrite: jest.fn((write: () => Promise<void>) => write()),
  onWriteError: jest.fn(),
}));
jest.mock('@/features/tasks/data/taskRepository', () => ({
  saveTasks: jest.fn(async () => undefined),
  deleteTask: jest.fn(async () => undefined),
  saveProject: jest.fn(async () => undefined),
  deleteProject: jest.fn(async () => undefined),
  loadAll: jest.fn(),
  seed: jest.fn(),
}));

/* eslint-disable import/first -- imports must come after the jest.mock calls they depend on (style only; babel-jest hoists mocks anyway) */
import * as repo from '@/features/tasks/data/taskRepository';
import { taskActions, useTaskStore } from '@/features/tasks/store/taskStore';
/* eslint-enable import/first */

const saveTasks = jest.mocked(repo.saveTasks);
const tasks = () => useTaskStore.getState().tasks;

beforeEach(() => {
  jest.clearAllMocks();
  useTaskStore.setState({ status: 'ready', error: null, tasks: [], projects: [] });
});

describe('toggleComplete', () => {
  it('completes a plain task and persists it', () => {
    const task = makeTask();
    useTaskStore.setState({ tasks: [task] });
    taskActions.toggleComplete(task.id);
    expect(tasks()[0]?.completedAt).not.toBeNull();
    expect(saveTasks).toHaveBeenCalledWith([expect.objectContaining({ id: task.id })]);
  });

  it('un-completes', () => {
    const task = makeTask({ completedAt: iso(2026, 12, 17) });
    useTaskStore.setState({ tasks: [task] });
    taskActions.toggleComplete(task.id);
    expect(tasks()[0]?.completedAt).toBeNull();
  });

  it('repeating task: completes this one and creates the next, in ONE save', () => {
    const task = makeTask({
      dueAt: iso(2026, 12, 17, 9),
      hasDueTime: true,
      repeat: 'daily',
      subtasks: [{ id: 's1', title: 'step', done: true }],
    });
    useTaskStore.setState({ tasks: [task] });
    taskActions.toggleComplete(task.id);

    const [done, next] = tasks();
    expect(done?.completedAt).not.toBeNull();
    expect(next).toMatchObject({ dueAt: iso(2026, 12, 18, 9), completedAt: null, repeat: 'daily' });
    // Regression (Phase 6): reused subtask ids collided on the primary key.
    expect(next?.id).not.toBe(task.id);
    expect(next?.subtasks[0]).toMatchObject({ title: 'step', done: false });
    expect(next?.subtasks[0]?.id).not.toBe('s1');
    expect(saveTasks).toHaveBeenCalledTimes(1);
    expect(saveTasks.mock.calls[0]?.[0]).toHaveLength(2);
  });
});

describe('moveToTomorrow', () => {
  beforeAll(() => {
    jest.useFakeTimers({ now: new Date(2026, 11, 17, 15, 0) });
  });
  afterAll(() => {
    jest.useRealTimers();
  });

  it('overdue timed task → tomorrow, same time (Phase 10 bug: it went to today)', () => {
    const task = makeTask({ dueAt: iso(2026, 12, 16, 15), hasDueTime: true });
    useTaskStore.setState({ tasks: [task] });
    taskActions.moveToTomorrow(task.id);
    expect(tasks()[0]?.dueAt).toBe(iso(2026, 12, 18, 15));
  });

  it('undated task → all-day tomorrow', () => {
    const task = makeTask();
    useTaskStore.setState({ tasks: [task] });
    taskActions.moveToTomorrow(task.id);
    expect(tasks()[0]).toMatchObject({ dueAt: iso(2026, 12, 18), hasDueTime: false });
  });
});

describe('other actions', () => {
  it('addQuickTask ignores blank input', () => {
    taskActions.addQuickTask('   ');
    expect(tasks()).toHaveLength(0);
    taskActions.addQuickTask('  Milk ');
    expect(tasks()[0]?.title).toBe('Milk');
  });

  it('duplicateTask copies with fresh task and subtask ids', () => {
    const task = makeTask({ title: 'Plan', subtasks: [{ id: 's9', title: 'a', done: false }] });
    useTaskStore.setState({ tasks: [task] });
    const copyId = taskActions.duplicateTask(task.id);
    const copy = tasks().find((t) => t.id === copyId);
    expect(copy?.title).toBe('Plan (copy)');
    expect(copy?.subtasks[0]?.id).not.toBe('s9');
  });

  it('deleteProject unassigns its tasks', () => {
    const task = makeTask({ projectId: 'p1' });
    useTaskStore.setState({ tasks: [task], projects: [{ id: 'p1', name: 'Work', color: 'indigo' }] });
    taskActions.deleteProject('p1');
    expect(useTaskStore.getState().projects).toHaveLength(0);
    expect(tasks()[0]?.projectId).toBeNull();
    expect(repo.deleteProject).toHaveBeenCalledWith('p1');
  });

  it('upsertTasks replaces by id instead of duplicating', () => {
    const task = makeTask({ title: 'v1' });
    useTaskStore.setState({ tasks: [task] });
    taskActions.upsertTasks([{ ...task, title: 'v2' }, makeTask({ title: 'new' })]);
    expect(tasks().map((t) => t.title).sort()).toEqual(['new', 'v2']);
  });
});
