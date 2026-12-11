import type { InjectionKey } from 'vue'

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl'
export type OffcanvasSide = 'left' | 'right' | 'top' | 'bottom'
export type OffcanvasSize = ModalSize | 'full'

export const DialogTitleId: InjectionKey<string> = Symbol('DialogTitleId')
