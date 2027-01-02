'use client'

export function DateInput({selected, min, max}: {selected: string, min: string, max: string}) {
  return <input aria-label="이력 날짜" type="date" name="day" defaultValue={selected} min={min} max={max}
    required onChange={event => {
      const input = event.currentTarget
      if (input.validity.valid) input.form?.requestSubmit()
    }}/>
}
