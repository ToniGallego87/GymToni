package expo.modules.pagerlock

import android.content.Context
import android.view.MotionEvent
import android.view.ViewParent
import androidx.viewpager2.widget.ViewPager2
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.views.ExpoView

class PagerLockModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("PagerLock")

    View(PagerLockView::class) {}
  }
}

// Mientras el dedo está dentro, el pager de pestañas no responde. Sin esto, un
// tirón rápido sobre un scroll horizontal cambiaba de pestaña: el pager mira el
// gesto antes que sus hijos. Desde JS llegaría tarde (el aviso es asíncrono).
//
// Apaga el pager en vez de pedir `requestDisallowInterceptTouchEvent`, que sube
// hasta la raíz y cancelaría el scroll vertical de la pantalla.
class PagerLockView(context: Context, appContext: AppContext) :
  ExpoView(context, appContext) {
  private var lockedPager: ViewPager2? = null

  override fun dispatchTouchEvent(event: MotionEvent): Boolean {
    when (event.actionMasked) {
      MotionEvent.ACTION_DOWN -> lock()
      MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> unlock()
    }
    return super.dispatchTouchEvent(event)
  }

  override fun onDetachedFromWindow() {
    unlock()
    super.onDetachedFromWindow()
  }

  private fun lock() {
    var ancestor: ViewParent? = parent
    while (ancestor != null && ancestor !is ViewPager2) ancestor = ancestor.parent
    val pager = ancestor as? ViewPager2 ?: return
    if (!pager.isUserInputEnabled) return
    pager.isUserInputEnabled = false
    lockedPager = pager
  }

  private fun unlock() {
    lockedPager?.isUserInputEnabled = true
    lockedPager = null
  }
}
