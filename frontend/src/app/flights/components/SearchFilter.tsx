'use client';

type SearchFilterProps = {
  cabinClass: string;
  setCabinClass: (value: string) => void;
  minPrice: string;
  setMinPrice: (value: string) => void;
  maxPrice: string;
  setMaxPrice: (value: string) => void;
  maxStops: string;
  setMaxStops: (value: string) => void;
  sortBy: string;
  setSortBy: (value: string) => void;
  order: string;
  setOrder: (value: string) => void;
  onApply: () => void;
  onReset: () => void;
};

const controlClass = 'mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-100';

export default function SearchFilter(props: SearchFilterProps) {
  return (
    <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-900">Refine your search</h2>
        <button type="button" onClick={props.onReset} className="text-xs font-semibold text-sky-700 hover:text-sky-900">Reset</button>
      </div>
      <div className="mt-5 space-y-5">
        <label className="block text-sm font-semibold text-slate-700">
          Cabin class
          <select className={controlClass} value={props.cabinClass} onChange={(event) => props.setCabinClass(event.target.value)}>
            <option value="">Any cabin</option><option value="economy">Economy</option><option value="premium_economy">Premium economy</option><option value="business">Business</option><option value="first">First class</option>
          </select>
        </label>
        <fieldset>
          <legend className="text-sm font-semibold text-slate-700">Price per seat</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <label className="sr-only" htmlFor="min-price">Minimum price</label>
            <input id="min-price" type="number" min="0" placeholder="Min" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100" value={props.minPrice} onChange={(event) => props.setMinPrice(event.target.value)} />
            <label className="sr-only" htmlFor="max-price">Maximum price</label>
            <input id="max-price" type="number" min="0" placeholder="Max" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100" value={props.maxPrice} onChange={(event) => props.setMaxPrice(event.target.value)} />
          </div>
        </fieldset>
        <label className="block text-sm font-semibold text-slate-700">
          Stops
          <select className={controlClass} value={props.maxStops} onChange={(event) => props.setMaxStops(event.target.value)}>
            <option value="">Any number of stops</option><option value="0">Nonstop</option><option value="1">1 stop or fewer</option><option value="2">2 stops or fewer</option>
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-semibold text-slate-700">
            Sort by
            <select className={controlClass} value={props.sortBy} onChange={(event) => props.setSortBy(event.target.value)}>
              <option value="price">Price</option><option value="duration">Duration</option><option value="departure">Departure</option><option value="arrival">Arrival</option>
            </select>
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Order
            <select className={controlClass} value={props.order} onChange={(event) => props.setOrder(event.target.value)}>
              <option value="asc">Lowest first</option><option value="desc">Highest first</option>
            </select>
          </label>
        </div>
        <button type="button" onClick={props.onApply} className="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-slate-700 focus:outline-none focus:ring-4 focus:ring-slate-200">Apply filters</button>
      </div>
    </aside>
  );
}
