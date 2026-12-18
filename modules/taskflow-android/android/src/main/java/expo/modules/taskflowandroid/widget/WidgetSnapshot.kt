package expo.modules.taskflowandroid.widget

import android.content.Context
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar

/** One incomplete task the widget may show. JS decides the candidates; see widgetSync.android.ts. */
data class WidgetTask(
  val id: String,
  val title: String,
  /** Epoch millis. (java.time would need core-library desugaring below API 26; minSdk is 24.) */
  val dueAt: Long,
  val hasDueTime: Boolean,
  val priority: String,
)

/**
 * The widget's data: a small JSON snapshot pushed by JS, kept in SharedPreferences.
 *
 * Why not read taskflow.db directly? The widget runs in the app's process but
 * can be drawn when JS isn't running. Opening the WAL-mode database with the
 * framework's SQLite (a second engine on the same file) during an expo-sqlite
 * write is fragile, and it would couple Kotlin to the schema and migrations.
 * A snapshot is the same pattern iOS widgets use (App Group storage).
 */
internal object WidgetSnapshot {
  private const val PREFS = "taskflow_widget"
  private const val KEY = "snapshot"

  /**
   * Bumped on every write/invalidate. The widget composition collects it as
   * Compose state: that is what makes a live Glance session RECOMPOSE.
   * update() alone does not re-run content whose inputs (here, a prefs read)
   * aren't Compose state. Found on the emulator: snapshot changed, widget didn't.
   */
  private val versionFlow = MutableStateFlow(0L)
  val version: StateFlow<Long> = versionFlow.asStateFlow()

  /** Re-evaluate time-based rows (today/overdue) without new data. */
  fun invalidate() {
    versionFlow.value += 1
  }

  fun write(context: Context, tasks: List<WidgetTask>) {
    val array = JSONArray()
    tasks.forEach {
      array.put(
        JSONObject()
          .put("id", it.id)
          .put("title", it.title)
          .put("dueAt", it.dueAt)
          .put("hasDueTime", it.hasDueTime)
          .put("priority", it.priority),
      )
    }
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, array.toString()).apply()
    invalidate()
  }

  fun read(context: Context): List<WidgetTask> {
    val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, null) ?: return emptyList()
    return runCatching {
      val array = JSONArray(raw)
      List(array.length()) { i ->
        val o = array.getJSONObject(i)
        WidgetTask(o.getString("id"), o.getString("title"), o.getLong("dueAt"), o.getBoolean("hasDueTime"), o.getString("priority"))
      }
    }.getOrDefault(emptyList())
  }
}

/**
 * "Today" as the widget renders it, evaluated at DRAW time, so it stays right
 * across midnight and as timed tasks become overdue, without JS running.
 *
 * Mirrors `isOverdue` / `selectTodayTasks` in src/features/tasks/model/selectors.ts.
 * This is the one rule duplicated in Kotlin; keep the two in step.
 */
internal data class TodayRow(val task: WidgetTask, val overdue: Boolean)

internal fun todayRows(tasks: List<WidgetTask>, now: Long = System.currentTimeMillis()): List<TodayRow> {
  val startOfToday = startOfDay(now)
  val endOfToday = startOfDay(now, plusDays = 1)
  return tasks
    .filter { it.dueAt < endOfToday }
    .map { TodayRow(it, overdue = if (it.hasDueTime) it.dueAt < now else it.dueAt < startOfToday) }
}

/** Local midnight of the day containing [millis], shifted by [plusDays]. DST-safe: calendar math, not 24 h. */
internal fun startOfDay(millis: Long, plusDays: Int = 0): Long =
  Calendar.getInstance().apply {
    timeInMillis = millis
    set(Calendar.HOUR_OF_DAY, 0)
    set(Calendar.MINUTE, 0)
    set(Calendar.SECOND, 0)
    set(Calendar.MILLISECOND, 0)
    add(Calendar.DAY_OF_MONTH, plusDays)
  }.timeInMillis
