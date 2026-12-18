# Local Expo module: autolinking finds it via ../expo-module.config.json and adds
# this pod to the app's Podfile during `pod install` (run by prebuild / expo run:ios).
Pod::Spec.new do |s|
  s.name           = 'TaskflowIOS'
  s.version        = '1.0.0'
  s.summary        = 'TaskFlow iOS integrations: Home Screen quick actions.'
  s.description    = 'Local Expo module with the iOS-only platform features Expo does not ship.'
  s.license        = 'MIT'
  s.author         = 'TaskFlow'
  s.homepage       = 'https://example.invalid/taskflow'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = '**/*.{h,m,swift}'
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
