const scenarios = [
  { id:'slow', title:'Slow computer', causes:['Too many startup programs','Insufficient RAM','Old HDD'], upgrades:['Add RAM (check compatibility)','Replace HDD with NVMe SSD','Clean startup'], compat:'Check motherboard RAM slots and storage interface (SATA vs NVMe)', whenNot:'If CPU is very old, upgrade may have limited benefit', products:['RAM','SSD'], service:'Diagnostics' },
  { id:'ram', title:'Insufficient RAM', causes:['Many browser tabs','Heavy apps'], upgrades:['Increase RAM to 16GB or 32GB'], compat:'Check DDR4 vs DDR5 and max capacity', whenNot:'If storage is the bottleneck, RAM alone may not help', products:['RAM'], service:'RAM upgrade' },
  { id:'storage', title:'Limited storage', causes:['Large files','Many apps'], upgrades:['Add larger SSD or secondary drive'], compat:'Check 2.5" vs M.2, SATA vs NVMe', whenNot:'If cloud storage is sufficient, local upgrade may not be needed', products:['SSD'], service:'Storage upgrade' },
  { id:'startup', title:'Slow startup', causes:['HDD','Many startup apps'], upgrades:['Migrate to NVMe SSD','Disable startup apps'], compat:'Check BIOS/UEFI boot order', whenNot:'If CPU is bottleneck', products:['SSD'], service:'OS optimization' },
  { id:'graphics', title:'Poor graphics performance', causes:['Integrated GPU','Old GPU'], upgrades:['Add dedicated GPU if desktop allows'], compat:'Check PSU wattage, PCIe slot, case size', whenNot:'Laptops often cannot upgrade GPU', products:['GPU'], service:'GPU consultation' },
  { id:'overheating', title:'Overheating', causes:['Dust','Poor airflow','Old thermal paste'], upgrades:['Clean fans','Replace thermal paste','Add cooling'], compat:'Check fan size and case airflow', whenNot:'If ambient temperature is high', products:['Cooling'], service:'Cleaning' },
  { id:'battery', title:'Poor battery life', causes:['Aged battery','High brightness','Background apps'], upgrades:['Replace battery','Reduce brightness'], compat:'Check battery model compatibility', whenNot:'If battery health shows good, check software', products:['Battery'], service:'Battery replacement' },
]
export default function UpgradeGuidance(){
  return (
    <div className="space-y-4">
      {scenarios.map(s=>(
        <div key={s.id} className="bg-white rounded-2xl border border-[#E7E9E7] p-4">
          <h3 className="font-medium text-[#17191C]">{s.title}</h3>
          <div className="mt-2 text-sm">
            <div className="font-medium text-xs text-[#17191C]/60">Possible causes</div><ul className="list-disc list-inside text-xs text-[#17191C]/70">{s.causes.map(c=> <li key={c}>{c}</li>)}</ul>
            <div className="font-medium text-xs text-[#17191C]/60 mt-2">Potential upgrades</div><ul className="list-disc list-inside text-xs text-[#17191C]/70">{s.upgrades.map(c=> <li key={c}>{c}</li>)}</ul>
            <div className="text-xs mt-2"><span className="font-medium">Compatibility:</span> {s.compat}</div>
            <div className="text-xs"><span className="font-medium">When not helpful:</span> {s.whenNot}</div>
            <div className="text-xs mt-1">Relevant: {s.products.join(', ')} • Service: {s.service} <span className="text-[#B9BEC5]">— linked to verified SCORPTEC products/services where available</span></div>
          </div>
        </div>
      ))}
      <p className="text-xs text-[#B9BEC5] text-center">Educational guidance only — not a replacement for professional inspection. Link relevant suggestions to actual products where verified.</p>
    </div>
  )
}
