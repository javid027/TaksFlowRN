/**
 * Pin the time zone for every test worker. Date logic is local-time by
 * design (a task "due today" depends on where you are), so tests must not
 * depend on the developer's machine. New York has DST, so DST edge cases run too.
 * Runs once in the parent process; workers inherit process.env.
 */
module.exports = () => {
  process.env.TZ = 'America/New_York';
};
