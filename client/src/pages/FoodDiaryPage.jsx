import { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Plus,
  Trash2,
  Pencil,
  Info,
  UtensilsCrossed,
} from 'lucide-react';
import { api } from '../lib/api';
import { todayKey } from '../lib/format';
import { PageHeader, Modal, Badge, ProgressBar, LoadingState } from '../components/ui/Primitives';
import { useToast } from '../context/ToastContext';

const MEALS = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'snacks', label: 'Snacks' },
];

export default function FoodDiaryPage() {
  const toast = useToast();
  const [date, setDate] = useState(todayKey());
  const [diary, setDiary] = useState(null);
  const [loading, setLoading] = useState(true);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);

  const [activeMeal, setActiveMeal] = useState('breakfast');
  const [query, setQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [foods, setFoods] = useState([]);
  const [selectedFood, setSelectedFood] = useState(null);
  const [inputMode, setInputMode] = useState('grams');
  const [quantity, setQuantity] = useState(100);
  const [prepState, setPrepState] = useState('cooked');
  const [notes, setNotes] = useState('');

  const [customFood, setCustomFood] = useState({
    name: '',
    category: 'Custom',
    state: 'cooked',
    servingSizeGrams: 100,
    servingLabel: '1 serving (100 g)',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
    fibre: '0',
  });

  const loadDiary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/food-logs?date=${date}`);
      setDiary(res);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [date, toast]);

  const searchFoods = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (sourceFilter !== 'all') params.set('source', sourceFilter);
      const res = await api.get(`/foods?${params.toString()}`);
      setFoods(res.foods || []);
    } catch (err) {
      toast.error(err.message);
    }
  }, [query, sourceFilter, toast]);

  useEffect(() => {
    loadDiary();
  }, [loadDiary]);

  useEffect(() => {
    if (addModalOpen) {
      const t = setTimeout(searchFoods, 200);
      return () => clearTimeout(t);
    }
  }, [addModalOpen, searchFoods]);

  const openLogModal = (mealId) => {
    setActiveMeal(mealId);
    setSelectedFood(null);
    setInputMode('grams');
    setQuantity(100);
    setPrepState('cooked');
    setNotes('');
    setAddModalOpen(true);
  };

  const handleSelectFood = (food) => {
    setSelectedFood(food);
    setPrepState(food.state || 'cooked');
    setInputMode('grams');
    setQuantity(food.servingSizeGrams || 100);
  };

  const handleLogSelectedFood = async (e) => {
    e.preventDefault();
    if (!selectedFood) return;
    try {
      await api.post('/food-logs', {
        date,
        mealType: activeMeal,
        foodId: selectedFood._id,
        preparationState: prepState,
        inputMode,
        quantity: Number(quantity),
        notes,
      });
      toast.success(`Logged ${selectedFood.name}.`);
      setAddModalOpen(false);
      loadDiary();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCreateCustomFood = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/foods', {
        name: customFood.name,
        category: customFood.category,
        state: customFood.state,
        servingSizeGrams: Number(customFood.servingSizeGrams) || 100,
        servingLabel: customFood.servingLabel || '100 g',
        nutritionPer100g: {
          calories: Number(customFood.calories) || 0,
          protein: Number(customFood.protein) || 0,
          carbs: Number(customFood.carbs) || 0,
          fat: Number(customFood.fat) || 0,
          fibre: Number(customFood.fibre) || 0,
        },
      });
      toast.success('Custom food saved to your catalog (tagged as manual estimate).');
      setCustomModalOpen(false);
      setCustomFood({
        name: '',
        category: 'Custom',
        state: 'cooked',
        servingSizeGrams: 100,
        servingLabel: '1 serving (100 g)',
        calories: '',
        protein: '',
        carbs: '',
        fat: '',
        fibre: '0',
      });
      if (addModalOpen) {
        searchFoods();
        handleSelectFood(res.food);
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleUpdateEntry = async (e) => {
    e.preventDefault();
    if (!editingEntry) return;
    try {
      await api.put(`/food-logs/${editingEntry._id}`, {
        mealType: editingEntry.mealType,
        preparationState: editingEntry.preparationState,
        inputMode: editingEntry.inputMode,
        quantity: Number(editingEntry.quantity),
        notes: editingEntry.notes || '',
      });
      toast.success('Entry updated.');
      setEditingEntry(null);
      loadDiary();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteEntry = async (id) => {
    try {
      await api.delete(`/food-logs/${id}`);
      toast.success('Entry removed.');
      loadDiary();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading && !diary) return <LoadingState message="Loading food diary..." />;

  const totals = diary?.totals || { calories: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 };
  const target = diary?.target;

  const previewGrams =
    selectedFood && inputMode === 'servings'
      ? Number(quantity) * (selectedFood.servingSizeGrams || 100)
      : Number(quantity) || 0;
  const previewFactor = previewGrams / 100;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Food Diary"
        subtitle="Track meals in grams or servings using USDA reference entries or your own custom foods."
        action={
          <>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-field py-2 text-xs w-auto" />
            <button onClick={() => setCustomModalOpen(true)} className="btn-secondary text-xs">
              <Plus className="w-3.5 h-3.5" /> Custom Food
            </button>
            <button onClick={() => openLogModal('breakfast')} className="btn-primary text-xs">
              <Plus className="w-3.5 h-3.5" /> Add Entry
            </button>
          </>
        }
      />

      {/* Daily Totals Bar */}
      <div className="card-surface p-5">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          <ProgressBar label="Calories" value={totals.calories} max={target?.dailyCalories || 2000} unit="kcal" color="#5C0702" showNumbers />
          <ProgressBar label="Protein" value={totals.protein} max={target?.proteinGrams || 100} unit="g" color="#FFA175" showNumbers />
          <ProgressBar label="Carbs" value={totals.carbs} max={target?.carbsGrams || 220} unit="g" color="#E07A50" showNumbers />
          <ProgressBar label="Fat" value={totals.fat} max={target?.fatGrams || 65} unit="g" color="#5C0702" showNumbers />
          <ProgressBar label="Fibre" value={totals.fibre} max={target?.fibreGrams || 28} unit="g" color="#FF8B57" showNumbers />
        </div>
        <p className="mt-3 text-[11px] text-[#8F5D57] flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-[#5C0702] shrink-0" />
          Reference catalog items cite USDA FoodData Central (SR Legacy). Custom items are clearly labeled as manual estimates.
        </p>
      </div>

      {/* Meal Sections */}
      <div className="space-y-4">
        {MEALS.map((meal) => {
          const items = diary?.meals?.[meal.id] || [];
          const mealCalories = Math.round(items.reduce((s, i) => s + (i.totals?.calories || 0), 0));
          return (
            <div key={meal.id} className="card-surface overflow-hidden">
              <div className="px-5 py-4 flex items-center justify-between border-b border-[#FADCC9] bg-[#FFF8F3]">
                <div className="flex items-center gap-3">
                  <h2 className="text-base font-semibold text-[#3A0805] font-sans">{meal.label}</h2>
                  <Badge tone="neutral">{mealCalories} kcal</Badge>
                </div>
                <button onClick={() => openLogModal(meal.id)} className="btn-ghost text-xs text-[#5C0702]">
                  <Plus className="w-3.5 h-3.5" /> Add to {meal.label}
                </button>
              </div>

              {items.length === 0 ? (
                <div className="px-5 py-6 text-xs text-[#8F5D57] flex items-center gap-2">
                  <UtensilsCrossed className="w-4 h-4 opacity-50" />
                  Nothing logged for {meal.label.toLowerCase()} yet.
                </div>
              ) : (
                <div className="divide-y divide-[#FADCC9]">
                  {items.map((item) => (
                    <div key={item._id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium text-[#3A0805]">{item.foodName}</span>
                          <Badge tone={item.sourceType === 'reference_catalog' ? 'sage' : 'sand'}>
                            {item.sourceType === 'reference_catalog' ? 'USDA ref' : 'Manual estimate'}
                          </Badge>
                          <Badge tone="neutral">{item.preparationState}</Badge>
                        </div>
                        <div className="text-xs text-[#8F5D57] mt-0.5 tabular-nums">
                          {item.inputMode === 'servings'
                            ? `${item.quantity} serving(s) (${item.gramsConsumed} g)`
                            : `${item.gramsConsumed} g`}
                          {item.notes ? ` • ${item.notes}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <div className="text-right text-xs tabular-nums">
                          <div className="font-semibold text-[#3A0805]">{item.totals.calories} kcal</div>
                          <div className="text-[#8F5D57]">
                            P {item.totals.protein}g • C {item.totals.carbs}g • F {item.totals.fat}g • Fi {item.totals.fibre || 0}g
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setEditingEntry({ ...item })}
                            className="p-1.5 rounded-lg text-[#8F5D57] hover:bg-[#FFE4D6] hover:text-[#3A0805]"
                            aria-label="Edit food entry"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteEntry(item._id)}
                            className="p-1.5 rounded-lg text-[#8F5D57] hover:bg-[#FFE2D6] hover:text-[#5C0702]"
                            aria-label="Delete food entry"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Log Food Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title={`Add Food — ${MEALS.find((m) => m.id === activeMeal)?.label || ''}`}
        subtitle="Search the catalog or pick one of your custom manual entries."
        size="lg"
      >
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8F5D57] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                className="input-field pl-9"
                placeholder="Search foods (e.g., oats, chicken, rice, egg, salmon)..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <select
              className="input-field sm:w-40"
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
            >
              <option value="all">All sources</option>
              <option value="reference">USDA Reference</option>
              <option value="custom">My Custom Foods</option>
            </select>
            <button type="button" onClick={() => setCustomModalOpen(true)} className="btn-secondary text-xs shrink-0">
              <Plus className="w-3.5 h-3.5" /> New Custom
            </button>
          </div>

          {!selectedFood ? (
            <div className="max-h-72 overflow-y-auto divide-y divide-[#FFDCC9] border border-[#F5C2A9] rounded-2xl">
              {foods.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#8F5D57]">
                  No matching foods found. Try another search or add a custom food item.
                </div>
              ) : (
                foods.map((food) => (
                  <button
                    type="button"
                    key={food._id}
                    onClick={() => handleSelectFood(food)}
                    className="w-full text-left px-4 py-3 hover:bg-[#FFE6D8] transition flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium text-[#3A0805]">{food.name}</span>
                        <Badge tone={food.sourceType === 'reference_catalog' ? 'sage' : 'sand'}>
                          {food.sourceType === 'reference_catalog' ? 'USDA ref' : 'Custom'}
                        </Badge>
                        <Badge tone="neutral">{food.state}</Badge>
                      </div>
                      <div className="text-[11px] text-[#8F5D57] mt-0.5">
                        {food.category} • Serving: {food.servingLabel} • {food.dataSource}
                      </div>
                    </div>
                    <div className="text-right text-xs tabular-nums shrink-0">
                      <div className="font-semibold text-[#3A0805]">{food.nutritionPer100g.calories} kcal</div>
                      <div className="text-[11px] text-[#8F5D57]">per 100 g</div>
                    </div>
                  </button>
                ))
              )}
            </div>
          ) : (
            <form onSubmit={handleLogSelectedFood} className="space-y-4">
              <div className="rounded-2xl bg-[#FFD0B8] border border-[#FFA175] p-4 flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold text-[#3A0805]">{selectedFood.name}</div>
                  <div className="text-xs text-[#5C0702] mt-0.5">{selectedFood.dataSource}</div>
                </div>
                <button type="button" onClick={() => setSelectedFood(null)} className="text-xs text-[#5C0702] underline">
                  Change
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#3A0805] mb-1">Meal</label>
                  <select className="input-field" value={activeMeal} onChange={(e) => setActiveMeal(e.target.value)}>
                    {MEALS.map((m) => (
                      <option key={m.id} value={m.id}>{m.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3A0805] mb-1">Preparation state</label>
                  <select className="input-field" value={prepState} onChange={(e) => setPrepState(e.target.value)}>
                    <option value="raw">Raw</option>
                    <option value="cooked">Cooked</option>
                    <option value="prepared">Prepared</option>
                    <option value="packaged">Packaged</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3A0805] mb-1">Input mode</label>
                  <select className="input-field" value={inputMode} onChange={(e) => {
                    const mode = e.target.value;
                    setInputMode(mode);
                    setQuantity(mode === 'servings' ? 1 : selectedFood.servingSizeGrams || 100);
                  }}>
                    <option value="grams">Grams (g)</option>
                    <option value="servings">Servings ({selectedFood.servingLabel})</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3A0805] mb-1">
                    Quantity ({inputMode === 'grams' ? 'g' : 'servings'})
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    required
                    className="input-field"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#3A0805] mb-1">Notes (optional)</label>
                  <input className="input-field" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g., cooked with olive oil spray" />
                </div>
              </div>

              <div className="rounded-xl bg-[#FFE6D8] px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2 tabular-nums">
                <span className="text-[#5C2A25]">Estimated totals for <strong>{Math.round(previewGrams * 10) / 10} g</strong>:</span>
                <span className="font-semibold text-[#3A0805]">
                  {Math.round(selectedFood.nutritionPer100g.calories * previewFactor)} kcal •{' '}
                  P {(selectedFood.nutritionPer100g.protein * previewFactor).toFixed(1)}g •{' '}
                  C {(selectedFood.nutritionPer100g.carbs * previewFactor).toFixed(1)}g •{' '}
                  F {(selectedFood.nutritionPer100g.fat * previewFactor).toFixed(1)}g •{' '}
                  Fi {((selectedFood.nutritionPer100g.fibre || 0) * previewFactor).toFixed(1)}g
                </span>
              </div>

              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setAddModalOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Log Food Entry</button>
              </div>
            </form>
          )}
        </div>
      </Modal>

      {/* Custom Food Modal */}
      <Modal
        open={customModalOpen}
        onClose={() => setCustomModalOpen(false)}
        title="Add Custom Food"
        subtitle="Enter values per 100 g from a package label. Stored clearly as a manual estimate."
      >
        <form onSubmit={handleCreateCustomFood} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Food name</label>
              <input required className="input-field" value={customFood.name} onChange={(e) => setCustomFood({ ...customFood, name: e.target.value })} placeholder="e.g., Homemade dal tadka" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Preparation state</label>
              <select className="input-field" value={customFood.state} onChange={(e) => setCustomFood({ ...customFood, state: e.target.value })}>
                <option value="raw">Raw</option>
                <option value="cooked">Cooked</option>
                <option value="prepared">Prepared</option>
                <option value="packaged">Packaged</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Serving size (g)</label>
              <input type="number" min="1" className="input-field" value={customFood.servingSizeGrams} onChange={(e) => setCustomFood({ ...customFood, servingSizeGrams: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Serving label</label>
              <input className="input-field" value={customFood.servingLabel} onChange={(e) => setCustomFood({ ...customFood, servingLabel: e.target.value })} placeholder="e.g., 1 bowl (200 g)" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Calories / 100 g</label>
              <input type="number" step="0.1" min="0" required className="input-field" value={customFood.calories} onChange={(e) => setCustomFood({ ...customFood, calories: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Protein (g / 100 g)</label>
              <input type="number" step="0.1" min="0" required className="input-field" value={customFood.protein} onChange={(e) => setCustomFood({ ...customFood, protein: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Carbs (g / 100 g)</label>
              <input type="number" step="0.1" min="0" required className="input-field" value={customFood.carbs} onChange={(e) => setCustomFood({ ...customFood, carbs: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Fat (g / 100 g)</label>
              <input type="number" step="0.1" min="0" required className="input-field" value={customFood.fat} onChange={(e) => setCustomFood({ ...customFood, fat: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Fibre (g / 100 g)</label>
              <input type="number" step="0.1" min="0" className="input-field" value={customFood.fibre} onChange={(e) => setCustomFood({ ...customFood, fibre: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCustomModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Custom Food</button>
          </div>
        </form>
      </Modal>

      {/* Edit Food Log Modal */}
      <Modal
        open={Boolean(editingEntry)}
        onClose={() => setEditingEntry(null)}
        title="Edit Food Entry"
        subtitle={editingEntry?.foodName}
        size="sm"
      >
        {editingEntry && (
          <form onSubmit={handleUpdateEntry} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Meal</label>
              <select className="input-field" value={editingEntry.mealType} onChange={(e) => setEditingEntry({ ...editingEntry, mealType: e.target.value })}>
                {MEALS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Preparation state</label>
              <select className="input-field" value={editingEntry.preparationState} onChange={(e) => setEditingEntry({ ...editingEntry, preparationState: e.target.value })}>
                <option value="raw">Raw</option>
                <option value="cooked">Cooked</option>
                <option value="prepared">Prepared</option>
                <option value="packaged">Packaged</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#3A0805] mb-1">Unit</label>
                <select className="input-field" value={editingEntry.inputMode} onChange={(e) => setEditingEntry({ ...editingEntry, inputMode: e.target.value })}>
                  <option value="grams">Grams</option>
                  <option value="servings">Servings</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#3A0805] mb-1">Quantity</label>
                <input type="number" step="0.1" min="0.1" className="input-field" value={editingEntry.quantity} onChange={(e) => setEditingEntry({ ...editingEntry, quantity: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3A0805] mb-1">Notes</label>
              <input className="input-field" value={editingEntry.notes || ''} onChange={(e) => setEditingEntry({ ...editingEntry, notes: e.target.value })} />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingEntry(null)} className="btn-secondary">Cancel</button>
              <button type="submit" className="btn-primary">Update Entry</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
