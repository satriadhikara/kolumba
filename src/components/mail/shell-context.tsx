import { createContext, useContext } from 'react'

/** Opens the folder drawer, which stands in for the rail below 1280px */
export const ShellContext = createContext<{ openFolders: () => void }>({
  openFolders: () => {},
})

export function useShell() {
  return useContext(ShellContext)
}
