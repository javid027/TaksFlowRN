package expo.modules.taskflowandroid.shortcuts

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.core.content.pm.ShortcutInfoCompat
import androidx.core.content.pm.ShortcutManagerCompat
import androidx.core.graphics.drawable.IconCompat
import expo.modules.taskflowandroid.R

/**
 * Launcher shortcuts via ShortcutManagerCompat (AndroidX, works back to API 21;
 * on API 25+ it maps to the platform ShortcutManager).
 *
 * Every shortcut is a VIEW intent with a TaskFlow deep link, scoped to our
 * package. The launcher starts MainActivity with it, and Expo Router resolves
 * the URL to a route exactly like a link from anywhere else. Native code never
 * needs to know about screens.
 */
internal object LauncherShortcuts {
  private const val NEW_TASK_ID = "new-task"
  private const val TASK_PREFIX = "task:"

  /** Rank 0 sorts first; task shortcuts use rank 1 so pushes never evict "New task". */
  private const val NEW_TASK_RANK = 0
  private const val TASK_RANK = 1

  fun installNewTask(context: Context) {
    val shortcut = ShortcutInfoCompat.Builder(context, NEW_TASK_ID)
      .setShortLabel(context.getString(R.string.taskflow_shortcut_new_task))
      .setLongLabel(context.getString(R.string.taskflow_shortcut_new_task_long))
      .setIcon(IconCompat.createWithResource(context, R.drawable.taskflow_shortcut_add))
      .setIntent(deepLink(context, "taskflow://task/new"))
      .setRank(NEW_TASK_RANK)
      .build()
    ShortcutManagerCompat.pushDynamicShortcut(context, shortcut)
  }

  fun pushTask(context: Context, id: String, title: String) {
    val shortcut = ShortcutInfoCompat.Builder(context, TASK_PREFIX + id)
      .setShortLabel(title.take(25)) // launchers truncate around 10–25 chars
      .setLongLabel(title)
      .setIcon(IconCompat.createWithResource(context, R.drawable.taskflow_shortcut_task))
      .setIntent(deepLink(context, "taskflow://task/" + Uri.encode(id)))
      .setRank(TASK_RANK)
      .build()
    // push = add-or-update + report usage + evict the lowest-ranked shortcut
    // when the per-app limit (getMaxShortcutCountPerActivity) is reached.
    ShortcutManagerCompat.pushDynamicShortcut(context, shortcut)
  }

  fun updateTitles(context: Context, titles: Map<String, String>) {
    val existing = ShortcutManagerCompat.getShortcuts(
      context,
      ShortcutManagerCompat.FLAG_MATCH_DYNAMIC or ShortcutManagerCompat.FLAG_MATCH_PINNED,
    ).map { it.id }.toSet()
    val updates = titles
      .filterKeys { (TASK_PREFIX + it) in existing }
      .map { (id, title) ->
        ShortcutInfoCompat.Builder(context, TASK_PREFIX + id)
          .setShortLabel(title.take(25))
          .setLongLabel(title)
          .build()
      }
    if (updates.isNotEmpty()) ShortcutManagerCompat.updateShortcuts(context, updates)
  }

  fun remove(context: Context, ids: List<String>) {
    val shortcutIds = ids.map { TASK_PREFIX + it }
    ShortcutManagerCompat.removeDynamicShortcuts(context, shortcutIds)
    // A shortcut the user pinned to the home screen can't be removed by the app,
    // only disabled; tapping it then shows this message instead of a dead link.
    ShortcutManagerCompat.disableShortcuts(
      context,
      shortcutIds,
      context.getString(R.string.taskflow_shortcut_task_gone),
    )
  }

  private fun deepLink(context: Context, url: String): Intent =
    Intent(Intent.ACTION_VIEW, Uri.parse(url)).setPackage(context.packageName)
}
