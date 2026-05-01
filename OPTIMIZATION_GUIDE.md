# PDF Reader - Optimization Guide

This document outlines the optimizations made to reduce APK size and improve performance.

## APK Size Optimizations

### 1. Architecture-Specific Build
- **Changed:** Build only for `arm64-v8a` architecture (production)
- **Impact:** ~40% size reduction by removing x86, x86_64, and armeabi-v7a binaries
- **File:** `android/gradle.properties`
- **Property:** `reactNativeArchitectures=arm64-v8a`

### 2. Minification & Obfuscation
- **Enabled:** R8 minification in release builds
- **Impact:** ~30-40% code size reduction
- **Files:** 
  - `android/gradle.properties`: `android.enableMinifyInReleaseBuilds=true`
  - `android/app/build.gradle`: Updated default to `true`
  - `android/app/proguard-rules.pro`: Enhanced with optimization rules

### 3. Resource Shrinking
- **Enabled:** Unused resource removal in release builds
- **Impact:** ~10-15% resource size reduction
- **File:** `android/gradle.properties`
- **Property:** `android.enableShrinkResourcesInReleaseBuilds=true`

### 4. Image Format Optimization
- **Disabled:** Unnecessary image format support
- **Changes:**
  - GIF support: `expo.gif.enabled=false` (-200B)
  - WebP support: `expo.webp.enabled=false` (-85KB)
  - Animated WebP: `expo.webp.animated=false` (-3.4MB)
- **File:** `android/gradle.properties`

### 5. Legacy Packaging for Native Libraries
- **Enabled:** Legacy packaging to compress native libraries
- **Impact:** ~5-10% native library compression
- **File:** `android/gradle.properties`
- **Property:** `expo.useLegacyPackaging=true`

### 6. Development Tools Disabled
- **Disabled:** Network inspector in release builds
- **File:** `android/gradle.properties`
- **Property:** `EX_DEV_CLIENT_NETWORK_INSPECTOR=false`

## Build Commands

### Release Build
```bash
# Build release APK
eas build --platform android --profile production

# Or locally with optimization
./gradlew clean
./gradlew :app:assembleRelease
```

### Check APK Size
```bash
# After building, check the APK size
ls -lh android/app/build/outputs/apk/release/
```

## Expected Size Reduction
- **Before:** ~180-200MB (typical with all architectures)
- **After:** ~120-150MB (with optimizations)
- **Percentage:** ~30-35% overall reduction

## Theme Implementation
- Full theme support in PDF viewer (HTML canvas rendering)
- Theme colors properly passed from React Native to WebView
- Dark and light mode colors applied to:
  - PDF page backgrounds
  - Placeholder loading states
  - Footer controls

## File Opening from Intent
- Improved error handling for files opened from external apps
- Better URI parsing and file copying
- Graceful error messages for user feedback

## Footer Controls Fix
- Fixed page controls styling in footer overlay
- Proper theme color application
- Better text visibility and touch targets

## Testing the Optimizations

1. **Theme Testing:**
   - Open a PDF file
   - Toggle dark/light mode using the switch in header
   - Verify theme applies immediately to viewer

2. **File Opening:**
   - Open a PDF from Files app
   - App should correctly load and display the PDF
   - File should be accessible in Library after opening

3. **Footer Controls:**
   - Open a PDF
   - Tap to show/hide controls
   - Footer should be visible and functional
   - Page navigation should work correctly

4. **APK Size:**
   - Build release version
   - Check APK size is under 150MB
   - Verify app functionality is intact
