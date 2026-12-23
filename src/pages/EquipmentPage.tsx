import React, { useState } from 'react';
import { Armchair, Monitor, Plus, Projector, Search, Trash2, X } from 'lucide-react';
import { StatusText } from '../components/StatusText';
import { useLabSync } from '../context/LabSyncContext';
import { EquipmentCategory, EquipmentCondition } from '../types/models';

const CATEGORIES: Array<'All' | EquipmentCategory> = ['All', 'Computers', 'Chairs', 'Multimedia'];
const CONDITIONS: EquipmentCondition[] = [
  'Operational',
  'Needs Repair',
  'Under Maintenance',
  'Retired',
];

export function EquipmentPage() {
  const {
    labs,
    equipment,
    addEquipmentItem,
    updateEquipmentCondition,
    deleteEquipmentItem,
  } = useLabSync();

  const [categoryFilter, setCategoryFilter] = useState<'All' | EquipmentCategory>('All');
  const [labFilter, setLabFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showAddModal, setShowAddModal] = useState<boolean>(false);

  const [assetTag, setAssetTag] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [category, setCategory] = useState<EquipmentCategory>('Computers');
  const [labId, setLabId] = useState<string>(labs[0]?.id ?? 'LAB-A101');
  const [quantity, setQuantity] = useState<number>(1);
  const [locationCode, setLocationCode] = useState<string>('');
  const [condition, setCondition] = useState<EquipmentCondition>('Operational');
  const [notes, setNotes] = useState<string>('');

  const countByCategory = (cat: EquipmentCategory) => {
    const items = equipment.filter((e) => e.category === cat);
    const total = items.reduce((s, i) => s + i.quantity, 0);
    const operational = items
      .filter((i) => i.condition === 'Operational')
      .reduce((s, i) => s + i.quantity, 0);
    return { total, operational };
  };

  const computersStats = countByCategory('Computers');
  const chairsStats = countByCategory('Chairs');
  const multimediaStats = countByCategory('Multimedia');

  const filteredEquipment = equipment.filter((item) => {
    const matchesCat = categoryFilter === 'All' || item.category === categoryFilter;
    const matchesLab = labFilter === 'All' || item.labId === labFilter;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      item.assetTag.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q) ||
      item.notes.toLowerCase().includes(q);
    return matchesCat && matchesLab && matchesSearch;
  });

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetTag.trim() || !name.trim()) return;
    addEquipmentItem({
      assetTag,
      name,
      category,
      labId,
      quantity: Number(quantity),
      locationCode: locationCode || 'Main Floor',
      condition,
      notes,
    });
    setAssetTag('');
    setName('');
    setQuantity(1);
    setLocationCode('');
    setNotes('');
    setShowAddModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Category Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Computers & Workstations</span>
            <Monitor className="w-4 h-4 text-violet-700" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {computersStats.total}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {computersStats.operational} operational ·{' '}
            {computersStats.total - computersStats.operational} requiring attention
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Lab Chairs & Seating</span>
            <Armchair className="w-4 h-4 text-violet-700" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {chairsStats.total}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {chairsStats.operational} operational · {chairsStats.total - chairsStats.operational}{' '}
            under service
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Multimedia & AV Systems</span>
            <Projector className="w-4 h-4 text-violet-700" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
            {multimediaStats.total}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {multimediaStats.operational} operational ·{' '}
            {multimediaStats.total - multimediaStats.operational} needs repair
          </p>
        </div>
      </section>

      {/* Equipment Registry Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    categoryFilter === cat
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter by Laboratory"
              value={labFilter}
              onChange={(e) => setLabFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-600"
            >
              <option value="All">All Laboratories</option>
              {labs.map((lab) => (
                <option key={lab.id} value={lab.id}>
                  {lab.code} — {lab.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search asset tag or model..."
                className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-600"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Equipment</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Asset Tag</th>
                <th className="py-3 px-4">Item & Notes</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Lab</th>
                <th className="py-3 px-4 text-right">Qty</th>
                <th className="py-3 px-4">Condition</th>
                <th className="py-3 px-4 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredEquipment.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-slate-500">
                    No equipment matches the selected filters.
                  </td>
                </tr>
              ) : (
                filteredEquipment.map((item) => {
                  const lab = labs.find((l) => l.id === item.labId);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-violet-900 whitespace-nowrap">
                        {item.assetTag}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-900">{item.name}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {item.locationCode} · Inspected {item.lastInspected}
                          {item.notes ? ` · ${item.notes}` : ''}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700">{item.category}</td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-700">
                        {lab?.code ?? item.labId}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {item.quantity}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusText status={item.condition} />
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <select
                            aria-label={`Condition for ${item.name}`}
                            value={item.condition}
                            onChange={(e) =>
                              updateEquipmentCondition(
                                item.id,
                                e.target.value as EquipmentCondition
                              )
                            }
                            className="text-xs bg-white border border-slate-200 rounded-md px-2 py-1 text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-600"
                          >
                            {CONDITIONS.map((cond) => (
                              <option key={cond} value={cond}>
                                {cond}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => deleteEquipmentItem(item.id)}
                            title="Remove equipment record"
                            className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add Equipment Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 shadow-lg">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">Register New Equipment</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Asset Tag</label>
                  <input
                    type="text"
                    value={assetTag}
                    onChange={(e) => setAssetTag(e.target.value)}
                    placeholder="MMD-C108-03"
                    required
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as EquipmentCategory)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-violet-600"
                  >
                    <option value="Computers">Computers</option>
                    <option value="Chairs">Chairs</option>
                    <option value="Multimedia">Multimedia</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Equipment Name / Model
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="BenQ 4K Laser Projector"
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Laboratory</label>
                  <select
                    value={labId}
                    onChange={(e) => setLabId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-violet-600"
                  >
                    {labs.map((lab) => (
                      <option key={lab.id} value={lab.id}>
                        {lab.code}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Quantity</label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    required
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-violet-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Condition</label>
                  <select
                    value={condition}
                    onChange={(e) => setCondition(e.target.value as EquipmentCondition)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-violet-600"
                  >
                    {CONDITIONS.map((cond) => (
                      <option key={cond} value={cond}>
                        {cond}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Location in Lab
                </label>
                <input
                  type="text"
                  value={locationCode}
                  onChange={(e) => setLocationCode(e.target.value)}
                  placeholder="Front Ceiling / Row 2"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Specifications or maintenance remarks"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-600"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg"
                >
                  Save Equipment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
