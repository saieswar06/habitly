const { withMainActivity } = require('@expo/config-plugins');

module.exports = function withHabitlyAlarm(config) {
  return withMainActivity(config, (config) => {
    const source = config.modResults.contents;
    if (source.includes('updateAlarmWindowVisibility')) {
      return config;
    }

    config.modResults.contents = source
      .replace(
        'import android.os.Build',
        'import android.content.Intent\nimport android.os.Build\nimport android.view.WindowManager'
      )
      .replace(
        '    SplashScreenManager.registerOnActivity(this)\n',
        '    SplashScreenManager.registerOnActivity(this)\n    updateAlarmWindowVisibility(intent)\n'
      )
      .replace(
        '  /**\n   * Returns the name of the main component registered from JavaScript.',
        `  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    updateAlarmWindowVisibility(intent)
  }

  private fun updateAlarmWindowVisibility(intent: Intent?) {
    val isAlarm = intent?.data?.host == "alarm"
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
      setShowWhenLocked(isAlarm)
      setTurnScreenOn(isAlarm)
    } else {
      val flags = WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
        WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
      if (isAlarm) window.addFlags(flags) else window.clearFlags(flags)
    }
  }

  /**
   * Returns the name of the main component registered from JavaScript.`
      );

    return config;
  });
};
