export default function Settings({ preferences, onChange }) {
  const choice = (key, value) => onChange({ ...preferences, [key]: value })
  const radios = (key, title, options) => <fieldset className="card space-y-2 p-4 sm:p-5">
    <legend className="px-1 font-bold">{title}</legend>
    {options.map(([value, label]) => <label key={value} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2">
      <input className="settings-input" type="radio" name={key} checked={preferences[key] === value} onChange={() => choice(key, value)} />
      <span>{label}</span>
    </label>)}
  </fieldset>
  return <section className="space-y-4" aria-labelledby="settings-title">
    <div><h2 id="settings-title" className="text-2xl font-bold">Settings</h2>
      <p className="text-mute">Choices are saved on this device.</p></div>
    {radios('appearance','Appearance',[['system','System'],['light','Light'],['dark','Dark']])}
    {radios('textSize','Text size',[['normal','Default'],['large','Large'],['larger','Extra large']])}
    <fieldset className="card space-y-2 p-4 sm:p-5">
      <legend className="px-1 font-bold">Accessibility and sound</legend>
      {[['contrast','Increase contrast'],['reducedMotion','Reduce motion'],['sounds','Sounds']].map(([key,label]) =>
        <label key={key} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2">
          <input className="settings-input" type="checkbox" checked={preferences[key]} onChange={e => choice(key, e.target.checked)} />
          <span>{label}</span>
        </label>)}
      <p className="text-sm text-mute">System contrast and reduced-motion preferences are also respected.</p>
    </fieldset>
  </section>
}
