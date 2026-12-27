import { useRef, type MouseEvent, type PointerEvent, type RefObject } from 'react'

/**
 * Closes a dialog on a click beside it. The dialog's own padding and border are the dialog too, and a press that
 * began inside, such as marking text, does not count.
 */
export function useBackdropClose(ref: RefObject<HTMLDialogElement | null>, onClose: () => void) {
  const pressed = useRef(false)
  const beside = (e: MouseEvent<HTMLDialogElement>) => {
    if (e.target !== ref.current) return false
    const box = ref.current!.getBoundingClientRect()
    return e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom
  }
  return {
    onPointerDown: (e: PointerEvent<HTMLDialogElement>) => {
      pressed.current = beside(e)
    },
    onClick: (e: MouseEvent<HTMLDialogElement>) => {
      if (pressed.current && beside(e)) onClose()
      pressed.current = false
    },
  }
}
