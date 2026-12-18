package expo.modules.taskflowandroid.widget

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.ColorFilter
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.GlanceTheme
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.appWidgetBackground
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.lazy.LazyColumn
import androidx.glance.appwidget.lazy.items
import androidx.glance.appwidget.provideContent
import androidx.glance.appwidget.updateAll
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.semantics.contentDescription
import androidx.glance.semantics.semantics
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import expo.modules.taskflowandroid.R
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import android.text.format.DateFormat
import java.util.Date

/**
 * "Today" home-screen widget.
 *
 * Kind: (4) custom native Android UI that React Native cannot provide. A widget
 * is drawn by the LAUNCHER process from RemoteViews; there is no JS, no React
 * and no RN view there. Glance lets us write it as composables, which it
 * translates to RemoteViews.
 *
 * GlanceTheme = Material You dynamic colors on Android 12+ (from the
 * wallpaper), a Material 3 baseline below, so it matches the launcher.
 */
class TodayWidget : GlanceAppWidget() {
  override suspend fun provideGlance(context: Context, id: GlanceId) {
    provideContent {
      // While a Glance session is alive (it lingers after each update), the
      // content is a live composition: provideGlance isn't called again, and it
      // only recomposes when Compose STATE it reads changes. So: collect the
      // snapshot version as state, and read the data inside the composition.
      // (Two emulator findings: data read before provideContent, then a prefs
      // read without state, both left the widget stale.)
      @Suppress("UNUSED_VARIABLE")
      val version by WidgetSnapshot.version.collectAsState()
      val rows = todayRows(WidgetSnapshot.read(context))
      GlanceTheme { TodayContent(rows) }
    }
  }

  companion object {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    suspend fun updateAll(context: Context) = TodayWidget().updateAll(context)

    /** Fire-and-forget variant for non-suspending callers (lifecycle hooks). */
    fun updateAllAsync(context: Context) {
      WidgetSnapshot.invalidate() // recompose a live session with the current time
      scope.launch { updateAll(context) }
    }
  }
}

/** The manifest-registered entry point: the launcher talks to this BroadcastReceiver. */
class TodayWidgetReceiver : GlanceAppWidgetReceiver() {
  override val glanceAppWidget: GlanceAppWidget = TodayWidget()
}

private fun open(context: Context, url: String) =
  actionStartActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)).setPackage(context.packageName))

@Composable
private fun TodayContent(rows: List<TodayRow>) {
  val context = androidx.glance.LocalContext.current
  Column(
    modifier = GlanceModifier
      .fillMaxSize()
      .appWidgetBackground()
      .background(GlanceTheme.colors.widgetBackground)
      .cornerRadius(24.dp)
      .padding(horizontal = 16.dp, vertical = 12.dp),
  ) {
    Row(modifier = GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
      Column(modifier = GlanceModifier.defaultWeight().clickable(open(context, "taskflow://"))) {
        Text(
          text = context.getString(R.string.taskflow_widget_title),
          style = TextStyle(color = GlanceTheme.colors.onSurface, fontSize = 18.sp, fontWeight = FontWeight.Medium),
        )
        Text(
          text = summary(context, rows),
          style = TextStyle(color = GlanceTheme.colors.onSurfaceVariant, fontSize = 13.sp),
        )
      }
      Box(
        modifier = GlanceModifier
          .size(40.dp)
          .cornerRadius(20.dp)
          .background(GlanceTheme.colors.primaryContainer)
          .clickable(open(context, "taskflow://task/new"))
          .semantics { contentDescription = context.getString(R.string.taskflow_shortcut_new_task) },
        contentAlignment = Alignment.Center,
      ) {
        Image(
          provider = ImageProvider(R.drawable.taskflow_shortcut_add),
          contentDescription = null,
          colorFilter = ColorFilter.tint(GlanceTheme.colors.onPrimaryContainer),
          modifier = GlanceModifier.size(24.dp),
        )
      }
    }
    Spacer(GlanceModifier.height(8.dp))
    if (rows.isEmpty()) {
      Box(modifier = GlanceModifier.fillMaxSize(), contentAlignment = Alignment.Center) {
        Text(
          text = context.getString(R.string.taskflow_widget_empty),
          style = TextStyle(color = GlanceTheme.colors.onSurfaceVariant, fontSize = 14.sp),
        )
      }
    } else {
      // LazyColumn = a RemoteViews ListView: the launcher scrolls it, not us.
      LazyColumn {
        items(rows, itemId = { it.task.id.hashCode().toLong() }) { row -> TaskRow(context, row) }
      }
    }
  }
}

@Composable
private fun TaskRow(context: Context, row: TodayRow) {
  Row(
    modifier = GlanceModifier
      .fillMaxWidth()
      .padding(vertical = 6.dp)
      .clickable(open(context, "taskflow://task/" + Uri.encode(row.task.id))),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    // Priority / overdue marker: a small dot, color + text label carry the meaning.
    Box(
      modifier = GlanceModifier
        .size(8.dp)
        .cornerRadius(4.dp)
        .background(if (row.overdue) GlanceTheme.colors.error else GlanceTheme.colors.primary),
    ) {}
    Spacer(GlanceModifier.width(10.dp))
    Text(
      text = row.task.title,
      maxLines = 1,
      modifier = GlanceModifier.defaultWeight(),
      style = TextStyle(color = GlanceTheme.colors.onSurface, fontSize = 15.sp),
    )
    Spacer(GlanceModifier.width(8.dp))
    Text(
      text = dueLabel(context, row),
      maxLines = 1,
      style = TextStyle(
        color = if (row.overdue) GlanceTheme.colors.error else GlanceTheme.colors.onSurfaceVariant,
        fontSize = 13.sp,
      ),
    )
  }
}

private fun summary(context: Context, rows: List<TodayRow>): String {
  val overdue = rows.count { it.overdue }
  val base = context.resources.getQuantityString(R.plurals.taskflow_widget_count, rows.size, rows.size)
  return if (overdue == 0) base else base + " · " + context.getString(R.string.taskflow_widget_overdue, overdue)
}

private fun dueLabel(context: Context, row: TodayRow): String {
  val due = row.task.dueAt
  val isToday = startOfDay(due) == startOfDay(System.currentTimeMillis())
  return when {
    // getTimeFormat follows the user's 12/24-hour system setting.
    row.task.hasDueTime && isToday -> DateFormat.getTimeFormat(context).format(Date(due))
    isToday -> context.getString(R.string.taskflow_widget_today)
    // Same wording as the app's formatDueLabel.
    startOfDay(due) == startOfDay(System.currentTimeMillis(), plusDays = -1) -> context.getString(R.string.taskflow_widget_yesterday)
    else -> DateFormat.format(DateFormat.getBestDateTimePattern(java.util.Locale.getDefault(), "MMMd"), due).toString()
  }
}
