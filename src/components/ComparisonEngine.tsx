import { useState } from 'react'
type Item = { id:string; label:string; ram?: string; storage?: string; cpu?: any; gpu?: any; display?: any; battery?: any; networking?: any }
const ramOptions = ["4GB","8GB","16GB","32GB","64GB"]
const storageOptions = ["256GB","512GB","1TB","2TB"]
const storageType = ["HDD","SATA SSD","NVMe SSD"]
function ramGB(s:string){ return Number(s.replace('GB','')) }
function storageGB(s:string){ if(s.includes('TB')) return Number(s.replace('TB',''))*1000; return Number(s.replace('GB','')) }

export default function ComparisonEngine(){
  const [aRam,setARam]=useState("8GB")
  const [bRam,setBRam]=useState("16GB")
  const [aStore,setAStore]=useState("512GB")
  const [bStore,setBStore]=useState("1TB")
  const [aType,setAType]=useState("NVMe SSD")
  const [bType,setBType]=useState("NVMe SSD")
  const [aCores,setACores]=useState(4)
  const [bCores,setBCores]=useState(8)
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#E7E9E7] p-4">
        <h3 className="font-medium text-[#17191C]">RAM Comparison</h3>
        <p className="text-xs text-[#17191C]/60">More RAM means greater capacity for multitasking, not guaranteed faster performance for single tasks.</p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div><label className="text-xs">Option A</label><select value={aRam} onChange={e=>setARam(e.target.value)} className="w-full border border-[#E7E9E7] rounded-xl px-3 py-2 text-sm">{ramOptions.map(o=> <option key={o}>{o}</option>)}</select></div>
          <div><label className="text-xs">Option B</label><select value={bRam} onChange={e=>setBRam(e.target.value)} className="w-full border border-[#E7E9E7] rounded-xl px-3 py-2 text-sm">{ramOptions.map(o=> <option key={o}>{o}</option>)}</select></div>
        </div>
        <div className="mt-3 space-y-2">
          <div className="flex items-center gap-2 text-xs"><span className="w-16">A: {aRam}</span><div className="flex-1 h-2 bg-[#F6F7F5] rounded-full overflow-hidden"><div className="h-2 bg-[#123B2C]" style={{width:`${ramGB(aRam)/64*100}%`}} /></div></div>
          <div className="flex items-center gap-2 text-xs"><span className="w-16">B: {bRam}</span><div className="flex-1 h-2 bg-[#F6F7F5] rounded-full overflow-hidden"><div className="h-2 bg-[#123B2C]" style={{width:`${ramGB(bRam)/64*100}%`}} /></div></div>
        </div>
        <div className="mt-2 text-xs text-[#17191C]/60">{ramGB(bRam)>ramGB(aRam) ? `B offers ${ramGB(bRam)-ramGB(aRam)}GB more capacity — better for heavy multitasking.` : ramGB(aRam)>ramGB(bRam) ? `A offers more capacity.` : `Equal capacity.`} <span className="text-[#B9BEC5]">Illustrative — actual benefit depends on workload.</span></div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E7E9E7] p-4">
        <h3 className="font-medium">Storage</h3>
        <p className="text-xs text-[#17191C]/60">More storage means more space, not necessarily higher speed. NVMe is faster than SATA, which is faster than HDD.</p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div><label className="text-xs">Capacity A</label><select value={aStore} onChange={e=>setAStore(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-sm">{storageOptions.map(o=> <option key={o}>{o}</option>)}</select><select value={aType} onChange={e=>setAType(e.target.value)} className="mt-1 w-full border rounded-xl px-3 py-2 text-sm">{storageType.map(o=> <option key={o}>{o}</option>)}</select></div>
          <div><label className="text-xs">Capacity B</label><select value={bStore} onChange={e=>setBStore(e.target.value)} className="w-full border rounded-xl px-3 py-2 text-sm">{storageOptions.map(o=> <option key={o}>{o}</option>)}</select><select value={bType} onChange={e=>setBType(e.target.value)} className="mt-1 w-full border rounded-xl px-3 py-2 text-sm">{storageType.map(o=> <option key={o}>{o}</option>)}</select></div>
        </div>
        <div className="mt-3 text-xs">{storageGB(bStore)>storageGB(aStore) ? `B has ${storageGB(bStore)-storageGB(aStore)}GB more space.` : `A has more space.`} {aType!==bType && `Type difference: ${aType} vs ${bType} — NVMe typically 3-5x faster than SATA in verified benchmarks.`}</div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E7E9E7] p-4">
        <h3 className="font-medium">CPU</h3>
        <p className="text-xs text-[#17191C]/60">Compare cores, threads, base/boost frequency, cache, generation. More cores helps multitasking, not single-thread speed alone.</p>
        <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
          <div className="space-y-2">
            <label>Cores A <input type="range" min={2} max={16} value={aCores} onChange={e=>setACores(Number(e.target.value))} className="w-full" /></label><div className="text-xs">{aCores} cores</div>
          </div>
          <div className="space-y-2">
            <label>Cores B <input type="range" min={2} max={16} value={bCores} onChange={e=>setBCores(Number(e.target.value))} className="w-full" /></label><div className="text-xs">{bCores} cores</div>
          </div>
        </div>
        <div className="mt-2 text-xs">{bCores>aCores? `B has ${bCores-aCores} more cores — advantage for heavy parallel workloads.` : `A has more cores.`} <span className="text-[#B9BEC5]">Threads approx cores x2, boost frequency and cache also matter.</span></div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E7E9E7] p-4">
        <h3 className="font-medium">GPU, Display, Battery, Networking</h3>
        <p className="text-xs text-[#17191C]/60">Integrated vs dedicated, VRAM is not the only measure of GPU capability. More VRAM helps with textures, but architecture and benchmarks matter. Display brightness and panel type affect experience. Battery capacity vs measured runtime.</p>
        <ul className="mt-2 text-xs list-disc list-inside text-[#17191C]/70">
          <li>GPU: Integrated shares RAM, dedicated has VRAM — check verified benchmarks where available.</li>
          <li>Display: Resolution, refresh rate, panel type (IPS vs TN), brightness (nits).</li>
          <li>Battery: Capacity (Wh) vs measured runtime, health percentage where recorded.</li>
          <li>Networking: Wi-Fi 5 vs 6, theoretical bandwidth, interface (PCIe, USB), compatibility.</li>
        </ul>
        <p className="text-xs text-[#B9BEC5] mt-2">All comparisons use verified facts; illustrative examples are labeled as such and are not product benchmarks.</p>
      </div>
    </div>
  )
}
