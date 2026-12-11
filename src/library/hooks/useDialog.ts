import { nextTick, onBeforeUnmount, provide, useId, useTemplateRef, watch } from 'vue'
import { createFocusTrap, type FocusTrap } from 'focus-trap'
import { DialogTitleId } from '@/library/components/dialog'

export function useDialog(
  props: Readonly<{ open: boolean; persistent?: boolean }>,
  onClose: () => void,
) {
  const titleId = useId()
  const panelRef = useTemplateRef<HTMLElement>('panelRef')
  let focusTrap: FocusTrap | null = null
  let returnFocus: HTMLElement | null = null

  provide(DialogTitleId, titleId)

  function requestClose(): void {
    if (props.open && !props.persistent) onClose()
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && !event.defaultPrevented) requestClose()
  }

  function releaseFocus(): void {
    document.removeEventListener('keydown', handleKeydown)
    focusTrap?.deactivate()
    focusTrap = null
    if (returnFocus?.isConnected) returnFocus.focus()
    returnFocus = null
  }

  function activateFocusTrap(panel: HTMLElement): void {
    focusTrap?.deactivate()
    let shouldFocusInitialElement = true

    focusTrap = createFocusTrap(panel, {
      escapeDeactivates: false,
      clickOutsideDeactivates: false,
      allowOutsideClick: true,
      returnFocusOnDeactivate: false,
      delayInitialFocus: false,
      fallbackFocus: panel,
      initialFocus: () => {
        if (!shouldFocusInitialElement) return false
        shouldFocusInitialElement = false

        return panel.querySelector<HTMLElement>('[data-autofocus]') ?? panel
      },
    })

    focusTrap.activate()
  }

  watch(
    () => props.open,
    async (open) => {
      if (!open) return
      returnFocus ??= document.activeElement as HTMLElement | null
      document.addEventListener('keydown', handleKeydown)

      await nextTick()
      if (props.open && panelRef.value) activateFocusTrap(panelRef.value)
    },
    { immediate: true },
  )

  onBeforeUnmount(releaseFocus)

  return { titleId, requestClose, releaseFocus }
}
