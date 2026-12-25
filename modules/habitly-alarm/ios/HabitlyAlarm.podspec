Pod::Spec.new do |s|
  s.name           = 'HabitlyAlarm'
  s.version        = '1.0.0'
  s.summary        = 'Native alarm support for Habitly'
  s.description    = 'Schedules native habit alarms using AlarmKit where available.'
  s.license        = { :type => 'MIT' }
  s.author         = 'Habitly'
  s.homepage       = 'https://github.com/saieswar06/habitly'
  s.platforms      = { :ios => '15.1' }
  s.source         = { :git => 'https://github.com/saieswar06/habitly.git' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.{h,m,mm,swift}'
  s.swift_version = '5.9'
end
