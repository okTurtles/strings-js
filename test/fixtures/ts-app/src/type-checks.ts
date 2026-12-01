import { L, LTags, setTranslationLoaders, useTranslation } from '@okturtles/strings'

// `tsc` fails on an unused `@ts-expect-error`, so each line below must be a type error. That proves that the
// package ships real types, not `any`. This file only needs to type-check; it never runs.

declare const key: string

// @ts-expect-error The key is a string.
L(42)
// @ts-expect-error The arguments are an object or an array.
L(key, 'Ana')
// @ts-expect-error The tags are strings.
LTags('a', 1)
// @ts-expect-error A loader returns a promise.
setTranslationLoaders({ fr: () => ({ Logout: 'Déconnexion' }) })
// @ts-expect-error A translator returns a string.
export const count: number = useTranslation('fr')(key)
