import { useEffect, useId, useMemo, useRef, useState } from 'react'

export default function YearDropdown({ value, years, onChange, label, allLabel }) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const rootRef = useRef(null)
  const triggerRef = useRef(null)
  const optionRefs = useRef([])
  const returnFocusRef = useRef(false)
  const menuId = useId()
  const labelId = useId()
  const valueId = useId()

  const items = useMemo(
    () => [
      { value: 'all', label: allLabel },
      ...years.map((year) => ({ value: String(year), label: String(year) })),
    ],
    [years, allLabel],
  )

  const selectedIndex = Math.max(
    0,
    items.findIndex((item) => item.value === String(value)),
  )
  const selected = items[selectedIndex] || items[0]

  useEffect(() => {
    if (!open) return undefined
    const handlePointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) {
        returnFocusRef.current = false
        setOpen(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        returnFocusRef.current = true
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  useEffect(() => {
    if (open) {
      const option = optionRefs.current[activeIndex]
      if (option && document.activeElement !== option) option.focus()
      return
    }
    if (returnFocusRef.current) {
      returnFocusRef.current = false
      triggerRef.current?.focus()
    }
  }, [open, activeIndex])

  const openMenu = (index = selectedIndex) => {
    returnFocusRef.current = false
    setActiveIndex(index)
    setOpen(true)
  }

  const closeMenu = () => {
    returnFocusRef.current = true
    setOpen(false)
  }

  const selectItem = (item) => {
    onChange(item.value)
    closeMenu()
  }

  const focusOption = (index) => {
    if (index < 0 || index >= items.length) return
    setActiveIndex(index)
    optionRefs.current[index]?.focus()
  }

  const handleTriggerKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (open) focusOption((activeIndex + 1) % items.length)
      else openMenu(Math.min(selectedIndex + 1, items.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (open) focusOption((activeIndex - 1 + items.length) % items.length)
      else openMenu(Math.max(selectedIndex - 1, 0))
    } else if (event.key === 'Home') {
      event.preventDefault()
      if (open) focusOption(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      if (open) focusOption(items.length - 1)
    }
  }

  const handleOptionKeyDown = (event, index) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      focusOption((index + 1) % items.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      focusOption((index - 1 + items.length) % items.length)
    } else if (event.key === 'Home') {
      event.preventDefault()
      focusOption(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      focusOption(items.length - 1)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      selectItem(items[index])
    }
  }

  return (
    <div
      className="year-select"
      ref={rootRef}
      onBlur={(event) => {
        if (open && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
          returnFocusRef.current = false
          setOpen(false)
        }
      }}
    >
      <span id={labelId} className="year-filter-label">
        {label}
      </span>
      <button
        type="button"
        ref={triggerRef}
        className="year-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-labelledby={`${labelId} ${valueId}`}
        onClick={() => {
          if (open) setOpen(false)
          else openMenu()
        }}
        onKeyDown={handleTriggerKeyDown}
      >
        <span id={valueId}>{selected?.label}</span>
        <i className="fa-solid fa-chevron-down" aria-hidden="true" />
      </button>
      {open ? (
        <div className="year-menu" role="listbox" id={menuId} aria-labelledby={labelId}>
          {items.map((item, index) => {
            const isSelected = item.value === selected?.value
            return (
              <button
                key={item.value}
                ref={(node) => {
                  optionRefs.current[index] = node
                }}
                type="button"
                role="option"
                aria-selected={isSelected}
                tabIndex={-1}
                className={`year-option ${isSelected ? 'is-selected' : ''}`}
                onClick={() => selectItem(item)}
                onKeyDown={(event) => handleOptionKeyDown(event, index)}
              >
                <span>{item.label}</span>
                {isSelected ? <i className="fa-solid fa-check" aria-hidden="true" /> : null}
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}
