// ARIA tabs: click, arrow keys, Home and End. Panels are found through aria-controls.
export function setUpTabs(list: Element, onSelect?: (tab: HTMLElement) => void) {
  const tabs = [...list.querySelectorAll<HTMLElement>('[role=tab]')]

  function select(tab: HTMLElement) {
    for (const other of tabs) {
      const isSelected = other === tab
      other.setAttribute('aria-selected', String(isSelected))
      other.tabIndex = isSelected ? 0 : -1
      document.getElementById(other.getAttribute('aria-controls')!)!.hidden = !isSelected
    }
    reveal(tab, 'smooth')
    onSelect?.(tab)
  }

  // Centers the tab in an overflowing strip, without scrolling the page.
  function reveal(tab: HTMLElement, behavior: ScrollBehavior) {
    const offset = tab.getBoundingClientRect().left - list.getBoundingClientRect().left
    list.scrollBy({ left: offset - (list.clientWidth - tab.clientWidth) / 2, behavior })
  }
  reveal(
    tabs.find((tab) => tab.ariaSelected === 'true')!,
    'instant',
  )

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab))
    tab.addEventListener('keydown', (event) => {
      // Leave browser shortcuts such as Alt+Left (back) alone.
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      const target = {
        ArrowRight: tabs[(i + 1) % tabs.length],
        ArrowLeft: tabs[(i - 1 + tabs.length) % tabs.length],
        Home: tabs[0],
        End: tabs[tabs.length - 1],
      }[event.key]
      if (!target) return
      event.preventDefault()
      select(target)
      target.focus()
    })
  })
}
