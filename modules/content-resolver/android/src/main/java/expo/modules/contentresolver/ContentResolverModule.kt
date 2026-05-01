package expo.modules.contentresolver

import android.net.Uri
import android.provider.OpenableColumns
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ContentResolverModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ContentResolver")

    Function("getFileName") { uriString: String ->
      try {
        val uri = Uri.parse(uriString)
        val context = appContext.reactContext ?: return@Function null
        
        context.contentResolver.query(uri, null, null, null, null)?.use { cursor ->
          val nameIndex = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
          if (nameIndex != -1 && cursor.moveToFirst()) {
            return@Function cursor.getString(nameIndex)
          }
        }
      } catch (e: Exception) {
        e.printStackTrace()
      }
      return@Function null
    }
  }
}
